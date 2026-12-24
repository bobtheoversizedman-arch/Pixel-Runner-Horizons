// Favicon generator for Pixel Runner Horizons.
// Runs with: node build/.px/make_favicon.mjs
// Writes favicon.svg, favicon.ico (16x16 + 32x32 PNG) and out/favicon-preview.png.

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

// 16x16 pixel grid. "P" = transparent.
const PALETTE = {
  ".": null,
  B: [0x0b, 0x16, 0x30, 0xff], // tile fill
  D: [0x08, 0x10, 0x24, 0xff], // tile shade
  h: [0xf8, 0xfa, 0xfc, 0xff], // helmet / suit
  v: [0x22, 0xd3, 0xee, 0xff], // visor
  V: [0x67, 0xe8, 0xf9, 0xff], // visor shine
  o: [0xfb, 0x92, 0x3c, 0xff], // orange scarf
  y: [0xfa, 0xcc, 0x15, 0xff], // coin
  Y: [0xfe, 0xf0, 0x8a, 0xff], // coin shine
  b: [0x94, 0xa3, 0xb8, 0xff], // boots
};

const GRID = [
  "...BBBBBBBBBB...",
  "..BBBBBBBBBBBB..",
  "BBBBhhhhBBBBBBBB",
  "BBBhhhhhhBBYyyBB",
  "BBBhhhvvvvByYyBB",
  "BBBhhhvvvvByyyBB",
  "BBoooooooBBBBBBB",
  "BBBhhhhhhhhBBBBB",
  "BBBhoohhhhhBBBBB",
  "BBBhhhhhhBBBBBBB",
  "BBBhhBBhhBBBBBBB",
  "BBhhBBBBhhBBBBBB",
  "BbbbBBBBBbbBBBBB",
  "DDBBBBBBBBBBBBDD",
  "..BBBBBBBBBBBB..",
  "...BBBBBBBBBB...",
];

if (GRID.length !== 16 || GRID.some((r) => r.length !== 16)) throw new Error("Grid must be 16x16.");
for (const row of GRID) for (const ch of row) if (!(ch in PALETTE)) throw new Error("Unknown pixel: " + ch);

// ---- PNG encoder (RGBA, 8-bit) -----------------------------------------------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
function encodePng(size) {
  const scale = size / 16;
  const raw = Buffer.alloc(size * (size * 4 + 1));
  let o = 0;
  for (let y = 0; y < size; y++) {
    raw[o++] = 0; // filter: none
    const row = GRID[Math.floor(y / scale)];
    for (let x = 0; x < size; x++) {
      const px = PALETTE[row[Math.floor(x / scale)]];
      if (px) {
        raw[o++] = px[0];
        raw[o++] = px[1];
        raw[o++] = px[2];
        raw[o++] = px[3];
      } else {
        raw[o++] = 0;
        raw[o++] = 0;
        raw[o++] = 0;
        raw[o++] = 0;
      }
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- ICO (PNG-in-ICO, 16x16 + 32x32) ------------------------------------------
function encodeIco(sizes) {
  const pngs = sizes.map((s) => ({ size: s, data: encodePng(s) }));
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // icon
  header.writeUInt16LE(pngs.length, 4);
  const entries = [];
  let offset = 6 + 16 * pngs.length;
  for (const { size, data } of pngs) {
    const e = Buffer.alloc(16);
    e[0] = size >= 256 ? 0 : size;
    e[1] = size >= 256 ? 0 : size;
    e[2] = 0;
    e[3] = 0;
    e.writeUInt16LE(1, 4); // planes
    e.writeUInt16LE(32, 6); // bits per pixel
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    entries.push(e);
  }
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)]);
}

// ---- SVG (crisp pixel rects, merged per row) ----------------------------------
function encodeSvg() {
  const hex = (px) => "#" + px.slice(0, 3).map((v) => v.toString(16).padStart(2, "0")).join("");
  const rects = [];
  for (let y = 0; y < 16; y++) {
    let x = 0;
    while (x < 16) {
      const ch = GRID[y][x];
      let end = x + 1;
      while (end < 16 && GRID[y][end] === ch) end++;
      const px = PALETTE[ch];
      if (px) rects.push(`<rect x="${x}" y="${y}" width="${end - x}" height="1" fill="${hex(px)}"/>`);
      x = end;
    }
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">\n` +
    rects.join("\n") +
    `\n</svg>\n`
  );
}

fs.writeFileSync(path.join(root, "favicon.svg"), encodeSvg());
fs.writeFileSync(path.join(root, "favicon.ico"), encodeIco([16, 32]));
const outDir = path.join(root, "out");
if (fs.existsSync(outDir)) fs.writeFileSync(path.join(outDir, "favicon-preview.png"), encodePng(256));
console.log("favicon.svg and favicon.ico written");
