  // ── PRH CUSTOM PIXEL EMOJI ────────────────────────────────────────────────
  // Every emoji in the game interface is drawn from our own pixel art.
  // A, B, C... = palette colour, 0-9 = shade of that colour, . = empty.
  var PRH_PIXEL_EMOJI = __PRH_PIXEL_EMOJI_DATA__;
  var prhPixelCache = new Map();
  var prhPixelRes = (typeof window !== "undefined" && (window.devicePixelRatio || 1)) >= 1.5 ? 2 : 1;
  function prhIsEmojiCp(cp) {
    if (cp === 0x2764 || cp === 0x2665 || cp === 0x2713 || cp === 0x2715) return true;
    return cp >= 0x1F000 && cp <= 0x1FAFF || cp >= 0x2600 && cp <= 0x27BF || cp >= 0x2B00 && cp <= 0x2BFF;
  }
  function prhIsEmojiWs(cp) { return cp === 0xFE0F || cp === 0x200D || cp === 0x20E3; }
  function prhHasEmoji(text) {
    if (typeof text !== "string" || !text) return false;
    for (let i = 0; i < text.length; i++) { const ch = text.charCodeAt(i); if (ch >= 0xD800 && ch <= 0xDBFF) return true; if (ch === 0x2764 || ch === 0x2665 || ch === 0x2713 || ch === 0x2715) return true; }
    return false;
  }
  function prhShade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.round(((n >> 16) & 255) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
    return "rgb(" + Math.min(255, r) + "," + Math.min(255, g) + "," + Math.min(255, b) + ")";
  }
  function prhPixelKey(cp) { return "U+" + cp.toString(16).padStart(4, "0"); }
  function prhPixelDef(cp) { return Object.prototype.hasOwnProperty.call(PRH_PIXEL_EMOJI, prhPixelKey(cp)) ? PRH_PIXEL_EMOJI[prhPixelKey(cp)] : null; }
  // Only an emoji that is a pet (s == 50) uses the big 50x50 face sprite. A pet emoji in a text line too.
  function prhPixelUrl(cp) {
    const def = prhPixelDef(cp);
    if (!def || typeof document === "undefined") return "";
    const hit = prhPixelCache.get(cp);
    if (hit !== undefined) return hit;
    const size = def.s, res = prhPixelRes, cell = res > 1 ? 2 : 1;
    const canvas = document.createElement("canvas");
    canvas.width = size * res; canvas.height = size * res;
    const ctx = canvas.getContext && canvas.getContext("2d");
    let url = "";
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      const rows = def.r;
      for (let y = 0; y < size; y++) {
        const row = rows[y] || "";
        for (let x = 0; x < size; x++) {
          const ch = row.charAt(x);
          if (!ch || ch === ".") continue;
          const code = ch.charCodeAt(0);
          let col;
          if (code >= 48 && code <= 57) {
            const base = parseInt(def.p.charAt(ch), 10);
            if (isNaN(base)) continue;
            col = prhShade(def.c[base], code <= 4 ? 0.78 : 1.22);
          } else {
            // Palette letters are the letters of "p" in order (e.g. "aAbB" or "oOkyw"). "c" holds their colours.
            const idx = def.p ? def.p.indexOf(ch) : -1;
            if (idx < 0 || idx >= def.c.length) continue;
            col = def.c[idx];
          }
          ctx.fillStyle = col;
          ctx.fillRect(x * res, y * res, cell, cell);
        }
      }
      try { url = canvas.toDataURL("image/png"); } catch { url = ""; }
    }
    prhPixelCache.set(cp, url);
    return url;
  }
  function prhPixelImg(cp) {
    const def = prhPixelDef(cp);
    const size = def ? def.s : 16;
    const img = document.createElement("img");
    img.src = prhPixelUrl(cp);
    img.alt = "";
    img.setAttribute("aria-hidden", "true");
    img.draggable = false;
    img.className = "prh-px-emoji" + (size > 16 ? " prh-px-emoji-face" : "");
    if (size > 16) { img.style.width = size + "px"; img.style.height = size + "px"; img.setAttribute("width", String(size)); img.setAttribute("height", String(size)); }
    else { img.style.height = "1.15em"; img.style.width = "auto"; }
    return img;
  }
  // Change emoji characters in one text node into pixel-art images. Returns true if it changed the node.
  function prhPixelizeTextNode(node) {
    const text = node.nodeValue;
    if (!prhHasEmoji(text) || !node.parentNode) return false;
    const doc = node.ownerDocument || document;
    let out = "", changed = false;
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      let cp = code, len = 1;
      if (code >= 0xD800 && code <= 0xDBFF && i + 1 < text.length) {
        const lo = text.charCodeAt(i + 1);
        if (lo >= 0xDC00 && lo <= 0xDFFF) { cp = (code - 0xD800) * 0x400 + (lo - 0xDC00) + 0x10000; len = 2; }
      }
      if (prhPixelDef(cp)) {
        // skip the variation selector or keycap that belongs to this emoji
        let j = i + len;
        while (j < text.length && prhIsEmojiWs(text.charCodeAt(j))) j++;
        if (out) { node.parentNode.insertBefore(doc.createTextNode(out), node); out = ""; }
        node.parentNode.insertBefore(prhPixelImg(cp), node);
        i = j - 1; changed = true;
        continue;
      }
      if (prhIsEmojiCp(cp)) { changed = true; continue; }
      out += text.substr(i, len);
      i += len - 1;
    }
    if (out) node.parentNode.insertBefore(doc.createTextNode(out), node);
    node.parentNode.removeChild(node);
    return changed;
  }
  var prhPixelSkipped = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1, CODE: 1, PRE: 1 };
  function prhPixelizeElement(root) {
    if (!root) return;
    try {
      const doc = root.ownerDocument || document;
      const walker = doc.createTreeWalker(root, 4, null);
      const todo = [];
      let n;
      while ((n = walker.nextNode())) {
        const p = n.parentNode;
        if (!p || p.nodeType !== 1) continue;
        if (prhPixelSkipped[p.nodeName]) continue;
        if (p.classList && p.classList.contains("prh-px-emoji")) continue;
        if (prhHasEmoji(n.nodeValue)) todo.push(n);
      }
      for (let i = 0; i < todo.length; i++) prhPixelizeTextNode(todo[i]);
    } catch { /* never break the game for an emoji */ }
  }
  var prhPixelObs = null;
  var prhPixelQueued = new Set();
  var prhPixelFlushTimer = 0;
  function prhPixelFlush() {
    prhPixelFlushTimer = 0;
    const list = Array.from(prhPixelQueued);
    prhPixelQueued.clear();
    for (let i = 0; i < list.length; i++) {
      const el = list[i];
      if (el && el.nodeType === 1 && el.isConnected && !prhPixelSkipped[el.nodeName]) prhPixelizeElement(el);
    }
  }
  function prhPixelQueue(el) {
    if (!el || el.nodeType !== 1) return;
    if (prhPixelSkipped[el.nodeName]) return;
    if (el.classList && el.classList.contains("prh-px-emoji")) return;
    prhPixelQueued.add(el);
    if (!prhPixelFlushTimer) prhPixelFlushTimer = setTimeout(prhPixelFlush, 0);
  }
  function prhPixelStart() {
    if (typeof document === "undefined" || prhPixelObs || typeof MutationObserver === "undefined") return;
    prhPixelizeElement(document.body);
    prhPixelObs = new MutationObserver((records) => {
      for (let i = 0; i < records.length; i++) {
        const rec = records[i];
        if (rec.type === "characterData") {
          const p = rec.target.parentNode;
          if (p && p.nodeType === 1) prhPixelQueue(p);
        } else {
          for (let j = 0; j < rec.addedNodes.length; j++) {
            const a = rec.addedNodes[j];
            if (a.nodeType === 1) prhPixelQueue(a);
            else if (a.nodeType === 3) prhPixelQueue(a.parentNode);
          }
        }
      }
    });
    prhPixelObs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", prhPixelStart, { once: true });
    else prhPixelStart();
  }
  // guard against an old call of the simulator: the simulator state does not change here.
