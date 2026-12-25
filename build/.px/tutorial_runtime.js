// ── PRH TUTORIAL RUNTIME (v5) ────────────────────────────────────────────────
// The "How to Play" guide. It is plain DOM + canvas pixel art, added on top of the app.
// It opens on the first visit, after RESET PROGRESS, and from the HOW TO PLAY button.
// Globals set by the generator before this code: PRH_TUT_TEXT, PRH_TUT_SPRITES.
var PRH_TUT_SEEN_KEY = "pixel_runner_tutorial_seen_v1";
var prhTutState = { open: false, page: 0, source: "menu", lang: "en", overlay: null, lastFocus: null, raf: 0, tick: 0, busy: false };
var PRH_TUT_ART_KINDS = ["welcome", "moves", "hazards", "meters", "shop", "rewards", "boss", "ready"];

function prhTutorialLang() {
  try {
    var l = loadSavedLanguage();
    return PRH_TUT_TEXT[l] ? l : "en";
  } catch (e) {
    return "en";
  }
}
function prhTutorialText(lang) {
  var code = lang || prhTutorialLang();
  return PRH_TUT_TEXT[code] || PRH_TUT_TEXT.en;
}
function prhTutorialLangDir() {
  try {
    var meta = getLanguageMeta(prhTutState.lang);
    return meta && meta.dir === "rtl" ? "rtl" : "ltr";
  } catch (e) {
    return prhTutState.lang === "ar" ? "rtl" : "ltr";
  }
}
function prhTutEl(tag, className, text) {
  var el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined && text !== null) el.textContent = text;
  return el;
}

// ── pixel helpers ──────────────────────────────────────────────────────────
function prhTutRect(ctx, x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
}
function prhTutRnd(n) {
  var v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}
function prhTutDrawSprite(ctx, def, x, y, scale) {
  if (!def || !def.r || !def.p || !def.cols) return;
  var s = scale || 1;
  var rows = def.r;
  var pal = def.p;
  var cols = def.cols;
  for (var ry = 0; ry < rows.length; ry++) {
    var row = rows[ry];
    for (var rx = 0; rx < row.length; rx++) {
      var ch = row.charAt(rx);
      if (!ch || ch === ".") continue;
      var idx = pal.indexOf(ch);
      if (idx < 0 || idx >= cols.length) continue;
      ctx.fillStyle = cols[idx];
      ctx.fillRect(x + rx * s, y + ry * s, s, s);
    }
  }
}
function prhTutDisc(ctx, cx, cy, r, c) {
  for (var dy = -r; dy <= r; dy++) {
    var dx = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)));
    prhTutRect(ctx, cx - dx, cy + dy, dx * 2 + 1, 1, c);
  }
}
function prhTutBands(ctx, bands) {
  for (var i = 0; i < bands.length; i++) prhTutRect(ctx, 0, bands[i][0], 160, bands[i][1], bands[i][2]);
}
function prhTutStars(ctx, count, maxY, seed, color) {
  for (var i = 0; i < count; i++) {
    var x = Math.floor(prhTutRnd(seed + i * 3.1) * 160);
    var y = Math.floor(prhTutRnd(seed + i * 7.7 + 2) * maxY);
    prhTutRect(ctx, x, y, 1, 1, color);
    if (i % 5 === 0) {
      prhTutRect(ctx, x - 1, y, 3, 1, color);
      prhTutRect(ctx, x, y - 1, 1, 3, color);
    }
  }
}
function prhTutCloud(ctx, x, y, color, shade) {
  prhTutRect(ctx, x + 4, y, 14, 3, color);
  prhTutRect(ctx, x, y + 3, 24, 4, color);
  prhTutRect(ctx, x + 8, y - 2, 8, 2, color);
  prhTutRect(ctx, x + 2, y + 7, 20, 1, shade);
}
function prhTutMountain(ctx, cx, baseY, halfW, h, color) {
  for (var i = 0; i < h; i++) {
    var w = Math.round((i / h) * halfW) + 1;
    prhTutRect(ctx, cx - w, baseY - h + i, w * 2, 1, color);
  }
}
function prhTutTree(ctx, x, gy, dark, light) {
  prhTutRect(ctx, x + 5, gy - 24, 4, 24, "#7c2d12");
  prhTutRect(ctx, x, gy - 38, 14, 8, dark);
  prhTutRect(ctx, x + 2, gy - 44, 10, 8, dark);
  prhTutRect(ctx, x + 4, gy - 40, 4, 3, light);
  prhTutRect(ctx, x + 1, gy - 30, 12, 6, dark);
  prhTutRect(ctx, x + 3, gy - 30, 5, 2, light);
}
function prhTutSpikes(ctx, x, gy, count, color, light) {
  for (var i = 0; i < count; i++) {
    var sx = x + i * 6;
    prhTutRect(ctx, sx + 2, gy - 10, 2, 10, color);
    prhTutRect(ctx, sx + 1, gy - 6, 4, 6, color);
    prhTutRect(ctx, sx, gy - 2, 6, 2, color);
    prhTutRect(ctx, sx + 2, gy - 9, 1, 3, light || color);
  }
}
function prhTutDashes(ctx, x1, y1, x2, y2, color) {
  var steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
  if (steps < 1) return;
  for (var i = 0; i < steps; i += 5) {
    var f = i / steps;
    prhTutRect(ctx, Math.round(x1 + (x2 - x1) * f), Math.round(y1 + (y2 - y1) * f), 2, 2, color);
  }
}
function prhTutGround(ctx, gy, theme) {
  var T = {
    grass: { top: "#16a34a", hi: "#4ade80", dirt: "#78350f", dirtHi: "#92400e", edge: "#052e16" },
    desert: { top: "#ca8a04", hi: "#facc15", dirt: "#92400e", dirtHi: "#b45309", edge: "#451a03" },
    war: { top: "#57534e", hi: "#a8a29e", dirt: "#44403c", dirtHi: "#57534e", edge: "#1c1917" },
  }[theme] || { top: "#16a34a", hi: "#4ade80", dirt: "#78350f", dirtHi: "#92400e", edge: "#052e16" };
  prhTutRect(ctx, 0, gy, 160, 112 - gy, T.dirt);
  for (var y = gy + 8; y < 112; y += 8) {
    var off = ((y - gy) / 8) % 2 ? 0 : 8;
    for (var x = off; x < 160; x += 16) prhTutRect(ctx, x, y, 7, 2, T.dirtHi);
  }
  prhTutRect(ctx, 0, gy, 160, 5, T.top);
  for (var gx = 2; gx < 160; gx += 12) prhTutRect(ctx, gx, gy, 6, 2, T.hi);
  prhTutRect(ctx, 0, gy + 5, 160, 2, T.edge);
}
function prhTutHero(ctx, name, x, y, scale) {
  prhTutDrawSprite(ctx, PRH_TUT_SPRITES[name] || PRH_TUT_SPRITES.hero_run1, x, y, scale);
}

// ── pixel art scenes (160 x 112 logical pixels) ────────────────────────────
function prhTutSceneWelcome(ctx, t) {
  prhTutBands(ctx, [[0, 14, "#0f172a"], [14, 14, "#1e1b4b"], [28, 12, "#4c1d95"], [40, 12, "#9a3412"], [52, 10, "#ea580c"], [62, 10, "#f59e0b"], [72, 16, "#fbbf24"]]);
  prhTutStars(ctx, 26, 34, 3, "#e0e7ff");
  prhTutCloud(ctx, 10, 22, "#312e81", "#1e1b4b");
  prhTutCloud(ctx, 66, 13, "#3730a3", "#1e1b4b");
  prhTutDisc(ctx, 118, 57, 12, "#fde047");
  prhTutDisc(ctx, 118, 57, 8, "#fef9c3");
  prhTutMountain(ctx, 34, 88, 32, 30, "#3b0764");
  prhTutMountain(ctx, 62, 88, 26, 22, "#4c1d95");
  prhTutMountain(ctx, 10, 88, 22, 18, "#4c1d95");
  prhTutMountain(ctx, 150, 88, 24, 26, "#3b0764");
  var gy = 88;
  prhTutGround(ctx, gy, "desert");
  prhTutTree(ctx, 140, gy, "#052e16", "#166534");
  prhTutTree(ctx, 154, gy, "#052e16", "#166534");
  var step = Math.floor(t / 2) % 2;
  prhTutRect(ctx, 34, gy + 1, 28, 3, "rgba(2,6,23,0.45)");
  prhTutHero(ctx, step ? "hero_run2" : "hero_run1", 32, gy - 36 - step, 2);
  for (var i = 0; i < 5; i++) {
    var cx = 74 + i * 13;
    var cy = 66 - Math.round(Math.sin((i / 4) * Math.PI) * 14) + Math.round(Math.sin(t * 0.6 + i));
    prhTutDrawSprite(ctx, PRH_TUT_SPRITES.coin, cx, cy, 1);
  }
  prhTutDrawSprite(ctx, PRH_TUT_SPRITES.heart, 70, 42 + (Math.floor(t / 3) % 2), 1);
  prhTutRect(ctx, 126, gy - 40, 2, 40, "#e2e8f0");
  prhTutRect(ctx, 128, gy - 40, 14, 9, "#ef4444");
  prhTutRect(ctx, 130, gy - 37, 4, 3, "#fde047");
  prhTutRect(ctx, 124, gy - 2, 6, 2, "#f8fafc");
}

function prhTutSceneMoves(ctx, t) {
  for (var p = 0; p < 3; p++) {
    var ox = p * 54;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox, 0, 52, 112);
    ctx.clip();
    prhTutBands(ctx, [[0, 26, "#0f172a"], [26, 30, "#172554"], [56, 20, "#1d4ed8"], [76, 16, "#3b82f6"]]);
    for (var i = 0; i < 8; i++) {
      prhTutRect(ctx, ox + Math.floor(prhTutRnd(p * 9 + i * 3.3) * 52), Math.floor(prhTutRnd(p * 5 + i * 7.1) * 30), 1, 1, "#93c5fd");
    }
    prhTutGround(ctx, 92, p === 2 ? "desert" : "grass");
    if (p === 0) {
      prhTutDrawSprite(ctx, PRH_TUT_SPRITES.ico_jump, ox + 4, 5, 2);
      prhTutDashes(ctx, ox + 24, 80, ox + 24, 64, "#fde68a");
      prhTutRect(ctx, ox + 20, 61, 8, 2, "#fde68a");
      prhTutRect(ctx, ox + 23, 58, 2, 8, "#fde68a");
      prhTutRect(ctx, ox + 32, 82, 16, 10, "#78350f");
      prhTutRect(ctx, ox + 32, 82, 16, 2, "#b45309");
      prhTutRect(ctx, ox + 35, 85, 3, 3, "#facc15");
      prhTutRect(ctx, ox + 42, 85, 3, 3, "#facc15");
      prhTutHero(ctx, "hero_jump", ox + 8, 42, 2);
      prhTutDrawSprite(ctx, PRH_TUT_SPRITES.coin, ox + 30, 40, 1);
    } else if (p === 1) {
      prhTutDrawSprite(ctx, PRH_TUT_SPRITES.duck, ox + 4, 6, 2);
      var fly = Math.round(Math.sin(t * 0.5));
      prhTutDrawSprite(ctx, PRH_TUT_SPRITES.hero_duck, ox + 6, 70, 2);
      prhTutDrawSprite(ctx, PRH_TUT_SPRITES.bomb, ox + 30, 38 + fly, 1);
      prhTutDashes(ctx, ox + 38, 54 + fly, ox + 38, 88, "#fca5a5");
      prhTutRect(ctx, ox + 6, 50, 2, 8, "#7dd3fc");
      prhTutRect(ctx, ox + 10, 44, 2, 12, "#38bdf8");
      prhTutRect(ctx, ox + 14, 52, 2, 6, "#bae6fd");
    } else {
      prhTutDrawSprite(ctx, PRH_TUT_SPRITES.dash, ox + 4, 5, 2);
      prhTutHero(ctx, "hero_dash", ox + 14, 54, 2);
      prhTutRect(ctx, ox + 2, 64, 10, 2, "#7dd3fc");
      prhTutRect(ctx, ox + 4, 72, 9, 2, "#38bdf8");
      prhTutRect(ctx, ox + 1, 80, 11, 2, "#bae6fd");
      prhTutRect(ctx, ox + 42, 78, 3, 14, "#b45309");
      prhTutRect(ctx, ox + 47, 66, 2, 8, "#92400e");
      prhTutRect(ctx, ox + 43, 60, 2, 2, "#fde68a");
      prhTutRect(ctx, ox + 48, 56, 2, 2, "#fde68a");
    }
    ctx.restore();
  }
  prhTutRect(ctx, 52, 0, 2, 112, "#facc15");
  prhTutRect(ctx, 106, 0, 2, 112, "#facc15");
}

function prhTutSceneHazards(ctx, t) {
  prhTutBands(ctx, [[0, 16, "#0f172a"], [16, 16, "#1e3a8a"], [32, 14, "#0369a1"], [46, 14, "#f59e0b"], [60, 10, "#fbbf24"], [70, 18, "#fde68a"]]);
  prhTutStars(ctx, 12, 22, 7, "#bfdbfe");
  prhTutCloud(ctx, 54, 24, "#e0f2fe", "#93c5fd");
  prhTutDisc(ctx, 26, 52, 9, "#fde047");
  prhTutMountain(ctx, 130, 88, 34, 24, "#92400e");
  prhTutMountain(ctx, 64, 88, 26, 18, "#b45309");
  var gy = 88;
  prhTutGround(ctx, gy, "desert");
  // mini HUD with 3 hearts
  prhTutRect(ctx, 3, 3, 54, 22, "#0f172a");
  prhTutRect(ctx, 3, 3, 54, 2, "#f43f5e");
  prhTutRect(ctx, 3, 23, 54, 2, "#7f1d1d");
  for (var i = 0; i < 3; i++) prhTutDrawSprite(ctx, PRH_TUT_SPRITES.heart, 7 + i * 16, 6, 1);
  // hero jumping
  prhTutRect(ctx, 26, gy + 1, 30, 3, "rgba(2,6,23,0.35)");
  prhTutHero(ctx, "hero_jump", 24, 34, 2);
  // ground spikes
  prhTutSpikes(ctx, 58, gy, 4, "#64748b", "#cbd5e1");
  prhTutRect(ctx, 61, 72, 3, 7, "#ef4444");
  prhTutRect(ctx, 61, 81, 3, 3, "#ef4444");
  // hole
  prhTutRect(ctx, 86, gy - 2, 30, 5, "#451a03");
  prhTutRect(ctx, 90, gy - 1, 22, 5, "#020617");
  prhTutRect(ctx, 94, gy + 2, 14, 6, "#020617");
  prhTutRect(ctx, 86, gy - 3, 30, 2, "#fbbf24");
  // flying hazard + duck hint
  var fly = Math.round(Math.sin(t * 0.5));
  prhTutDrawSprite(ctx, PRH_TUT_SPRITES.eagle, 112, 30 + fly, 1);
  prhTutRect(ctx, 132, 26, 22, 24, "rgba(2,6,23,0.62)");
  prhTutRect(ctx, 132, 26, 22, 2, "#22d3ee");
  prhTutDrawSprite(ctx, PRH_TUT_SPRITES.hero_duck, 133, 33, 1);
  // falling bomb
  prhTutDrawSprite(ctx, PRH_TUT_SPRITES.bomb, 112, 52, 1);
  prhTutDashes(ctx, 120, 54, 120, gy - 5, "#fca5a5");
  // pickups
  prhTutDrawSprite(ctx, PRH_TUT_SPRITES.shield, 104, 66 + (Math.floor(t / 3) % 2), 1);
  prhTutDrawSprite(ctx, PRH_TUT_SPRITES.ico_magnet, 142, 62 - (Math.floor(t / 3) % 2), 1);
}

function prhTutSceneMeters(ctx, t) {
  prhTutRect(ctx, 0, 0, 160, 112, "#0b1220");
  for (var gy = 0; gy < 112; gy += 8) for (var gx = 0; gx < 160; gx += 8) prhTutRect(ctx, gx, gy, 1, 1, "#1e293b");
  prhTutRect(ctx, 0, 0, 160, 3, "#facc15");
  var rows = [
    { icon: "heart", pct: 1, color: "#fb7185" },
    { icon: "lightning", pct: 0.78, color: "#4ade80" },
    { icon: "ico_drop", pct: 0.62, color: "#38bdf8" },
    { icon: "ico_bubble", pct: 0.46, color: "#22d3ee" },
    { icon: "ico_rad", pct: 0.28, color: "#a3e635" }
  ];
  for (var i = 0; i < rows.length; i++) {
    var y = 10 + i * 19;
    var r = rows[i];
    prhTutRect(ctx, 5, y - 2, 20, 20, "#0f172a");
    prhTutRect(ctx, 5, y - 2, 20, 2, "#334155");
    prhTutDrawSprite(ctx, PRH_TUT_SPRITES[r.icon], 7, y, 1);
    prhTutRect(ctx, 29, y + 1, 76, 14, "#020617");
    prhTutRect(ctx, 31, y + 3, 72, 10, "#1e293b");
    var cells = 12;
    var filled = Math.round(r.pct * cells);
    for (var c = 0; c < cells; c++) {
      var cx = 32 + c * 6;
      var on = c < filled;
      prhTutRect(ctx, cx, y + 4, 5, 8, on ? r.color : "#0f172a");
      if (on) prhTutRect(ctx, cx, y + 4, 5, 2, "#ffffff30");
    }
    prhTutRect(ctx, 108, y + 4, 2, 8, "#334155");
  }
  var pick = ["apple", "ico_drop", "heart", "shield", "ico_magnet", "ico_bubble"];
  for (var k = 0; k < pick.length; k++) {
    var px = 114 + (k % 2) * 22;
    var py = 8 + Math.floor(k / 2) * 23;
    var bob = Math.floor(t / 3 + k) % 2;
    prhTutRect(ctx, px - 3, py - 2, 22, 21, "#0f172a");
    prhTutRect(ctx, px - 3, py + 17, 22, 2, "#334155");
    prhTutDrawSprite(ctx, PRH_TUT_SPRITES[pick[k]], px, py - 7 + bob, 1);
  }
  prhTutHero(ctx, "hero_run1", 140, 94, 1);
}

function prhTutSceneShop(ctx, t) {
  prhTutBands(ctx, [[0, 14, "#1e1b4b"], [14, 18, "#312e81"], [32, 34, "#1e293b"], [66, 46, "#0f172a"]]);
  prhTutStars(ctx, 10, 20, 11, "#c7d2fe");
  for (var ax = 0; ax < 160; ax += 12) {
    var odd = (ax / 12) % 2 === 1;
    prhTutRect(ctx, ax, 4, 12, 12, odd ? "#f8fafc" : "#ef4444");
    prhTutRect(ctx, ax + (odd ? 2 : 0), 16, 10, 3, odd ? "#e2e8f0" : "#b91c1c");
  }
  prhTutRect(ctx, 0, 4, 160, 2, "#facc15");
  prhTutRect(ctx, 0, 19, 160, 2, "#0b1220");
  prhTutRect(ctx, 6, 21, 4, 58, "#78350f");
  prhTutRect(ctx, 150, 21, 4, 58, "#78350f");
  var items = [{ s: "coin", x: 14 }, { s: "heart", x: 50 }, { s: "lightning", x: 86 }, { s: "lock", x: 122 }];
  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    var bob = Math.floor(t / 3 + i) % 2;
    prhTutRect(ctx, it.x - 4, 70, 38, 5, "#334155");
    prhTutRect(ctx, it.x - 4, 70, 38, 2, "#64748b");
    prhTutDrawSprite(ctx, PRH_TUT_SPRITES[it.s], it.x, 36 - bob, 2);
    prhTutRect(ctx, it.x + 27, 46, 9, 7, "#facc15");
    prhTutRect(ctx, it.x + 29, 48, 2, 2, "#78350f");
    prhTutRect(ctx, it.x + 32, 48, 2, 2, "#78350f");
  }
  prhTutRect(ctx, 0, 75, 160, 8, "#b45309");
  prhTutRect(ctx, 0, 83, 160, 3, "#78350f");
  prhTutRect(ctx, 0, 86, 160, 26, "#0f172a");
  var pets = ["pet_lumi", "pet_sparki", "pet_ripple", "pet_bruno", "pet_nova"];
  for (var p = 0; p < pets.length; p++) {
    var px = 10 + p * 29;
    var pb = Math.floor(t / 4 + p) % 2;
    prhTutRect(ctx, px - 2, 101, 20, 5, "#1e293b");
    prhTutRect(ctx, px - 2, 101, 20, 2, "#475569");
    prhTutDrawSprite(ctx, PRH_TUT_SPRITES[pets[p]], px, 85 - pb, 1);
  }
}

function prhTutSceneRewards(ctx, t) {
  prhTutBands(ctx, [[0, 18, "#1e1b4b"], [18, 20, "#4c1d95"], [38, 28, "#6d28d9"], [66, 46, "#312e81"]]);
  prhTutStars(ctx, 22, 40, 17, "#ddd6fe");
  var conf = ["#facc15", "#f472b6", "#4ade80", "#38bdf8", "#fb923c"];
  for (var i = 0; i < 18; i++) {
    var cx = Math.floor(prhTutRnd(i * 5.3 + 1) * 160);
    var cy = (Math.floor(prhTutRnd(i * 9.1 + 4) * 112) + Math.floor(t * (1 + (i % 2)))) % 112;
    prhTutRect(ctx, cx, cy, 2, 3, conf[i % conf.length]);
  }
  prhTutDrawSprite(ctx, PRH_TUT_SPRITES.clipboard, 6, 12, 2);
  for (var c = 0; c < 3; c++) prhTutDrawSprite(ctx, PRH_TUT_SPRITES.check, 14, 48 + c * 15, 1);
  // spinner wheel that turns in 90 degree pixel steps
  prhTutRect(ctx, 90, 68, 12, 18, "#475569");
  prhTutRect(ctx, 78, 84, 36, 6, "#64748b");
  prhTutRect(ctx, 78, 84, 36, 2, "#94a3b8");
  ctx.save();
  ctx.translate(96, 36);
  ctx.rotate(Math.floor(t / 5) % 4 * Math.PI / 2);
  prhTutDrawSprite(ctx, PRH_TUT_SPRITES.ico_wheel, -32, -32, 4);
  ctx.restore();
  prhTutRect(ctx, 93, 0, 6, 3, "#facc15");
  prhTutRect(ctx, 94, 3, 4, 3, "#facc15");
  prhTutRect(ctx, 95, 6, 2, 2, "#facc15");
  prhTutDisc(ctx, 96, 36, 4, "#1e1b4b");
  prhTutDisc(ctx, 96, 36, 2, "#fde047");
  // trophy + stars
  prhTutRect(ctx, 126, 78, 32, 8, "#475569");
  prhTutRect(ctx, 126, 78, 32, 2, "#94a3b8");
  prhTutRect(ctx, 131, 86, 22, 6, "#334155");
  prhTutDrawSprite(ctx, PRH_TUT_SPRITES.trophy, 126, 44, 2);
  var sb = Math.floor(t / 3) % 2;
  prhTutDrawSprite(ctx, PRH_TUT_SPRITES.star, 136, 22 - sb, 1);
  prhTutDrawSprite(ctx, PRH_TUT_SPRITES.star, 146, 30 + sb, 1);
  prhTutDrawSprite(ctx, PRH_TUT_SPRITES.coin, 4, 88, 1);
  prhTutDrawSprite(ctx, PRH_TUT_SPRITES.coin, 20, 92, 1);
}

function prhTutSceneBoss(ctx, t) {
  prhTutBands(ctx, [[0, 14, "#1c1917"], [14, 16, "#7c2d12"], [30, 16, "#c2410c"], [46, 14, "#f59e0b"], [60, 12, "#fbbf24"], [72, 16, "#fde68a"]]);
  prhTutCloud(ctx, 16, 14, "#431407", "#290d05");
  prhTutCloud(ctx, 118, 10, "#431407", "#290d05");
  prhTutDisc(ctx, 46, 66, 13, "#fef08a");
  var gy = 90;
  prhTutGround(ctx, gy, "war");
  var hp = 6 - (Math.floor(t / 8) % 7);
  prhTutRect(ctx, 86, 4, 56, 11, "#0f172a");
  prhTutRect(ctx, 86, 4, 56, 2, "#fb923c");
  for (var h = 0; h < 6; h++) prhTutRect(ctx, 89 + h * 8, 8, 6, 5, h < hp ? "#fb923c" : "#334155");
  prhTutHero(ctx, "hero_jump", 20, 46, 2);
  var bob = Math.round(Math.sin(t * 0.7) * 2);
  prhTutDrawSprite(ctx, PRH_TUT_SPRITES.boss, 92, 30 + bob, 3);
  var pulse = Math.floor(t / 2) % 2;
  var coreX = 116, coreY = 64 + bob;
  prhTutDisc(ctx, coreX, coreY, 8 + pulse, "#fdba74");
  prhTutDisc(ctx, coreX, coreY, 5, "#fde047");
  prhTutDisc(ctx, coreX, coreY, 2, "#fffbeb");
  prhTutDrawSprite(ctx, PRH_TUT_SPRITES.bomb, 48, 22, 1);
  prhTutDashes(ctx, 56, 28, 56, 82, "#fca5a5");
  prhTutDrawSprite(ctx, PRH_TUT_SPRITES.bomb, 138, 12, 1);
  prhTutDashes(ctx, 130, 22, 130, 82, "#fca5a5");
  var sx = 90 - (Math.floor(t * 3) % 46);
  prhTutRect(ctx, sx, gy - 6, 3, 6, "#facc15");
  prhTutRect(ctx, sx + 4, gy - 4, 3, 4, "#fde047");
  prhTutRect(ctx, sx + 8, gy - 2, 3, 2, "#fef9c3");
  prhTutRect(ctx, 86, gy + 2, 4, 2, "#d6d3d1");
}

function prhTutSceneReady(ctx, t) {
  prhTutBands(ctx, [[0, 14, "#172554"], [14, 14, "#1d4ed8"], [28, 14, "#7c3aed"], [42, 12, "#f97316"], [54, 12, "#fbbf24"], [66, 22, "#fde68a"]]);
  prhTutStars(ctx, 14, 24, 23, "#e0e7ff");
  prhTutDisc(ctx, 34, 58, 13, "#fde047");
  prhTutDisc(ctx, 34, 58, 9, "#fef9c3");
  prhTutCloud(ctx, 92, 20, "#fef3c7", "#fcd34d");
  prhTutMountain(ctx, 130, 88, 34, 22, "#9a3412");
  var gy = 88;
  prhTutGround(ctx, gy, "grass");
  prhTutRect(ctx, 22, 78, 52, 10, "#334155");
  prhTutRect(ctx, 22, 78, 52, 2, "#64748b");
  prhTutRect(ctx, 32, 66, 32, 12, "#475569");
  prhTutRect(ctx, 32, 66, 32, 2, "#94a3b8");
  prhTutRect(ctx, 40, 56, 16, 10, "#64748b");
  prhTutRect(ctx, 40, 56, 16, 2, "#cbd5e1");
  var bob = Math.floor(t / 2) % 2;
  prhTutDrawSprite(ctx, PRH_TUT_SPRITES.trophy, 32, 24 + bob, 2);
  var conf = ["#facc15", "#f472b6", "#4ade80", "#38bdf8", "#fb923c", "#ffffff"];
  for (var i = 0; i < 24; i++) {
    var cx = Math.floor(prhTutRnd(i * 4.7 + 3) * 160);
    var cy = (Math.floor(prhTutRnd(i * 8.3 + 9) * 112) + Math.floor(t * (1 + (i % 2)))) % 112;
    prhTutRect(ctx, cx, cy, 2, 2, conf[i % conf.length]);
  }
  prhTutRect(ctx, 92, gy + 1, 28, 3, "rgba(2,6,23,0.4)");
  prhTutHero(ctx, bob ? "hero_run2" : "hero_run1", 94, gy - 36 - bob, 2);
  prhTutRect(ctx, 142, gy - 44, 2, 44, "#f8fafc");
  prhTutRect(ctx, 144, gy - 44, 14, 10, "#ef4444");
  prhTutRect(ctx, 146, gy - 41, 4, 4, "#fde047");
  prhTutRect(ctx, 140, gy - 2, 8, 2, "#f8fafc");
  for (var c = 0; c < 3; c++) prhTutDrawSprite(ctx, PRH_TUT_SPRITES.coin, 74 + c * 8, 34 - c * 6 + (Math.floor(t / 3) % 2), 1);
  for (var k = 0; k < 3; k++) prhTutDrawSprite(ctx, PRH_TUT_SPRITES.check, 6, 12 + k * 18, 1);
}

var PRH_TUT_SCENES = {
  welcome: prhTutSceneWelcome,
  moves: prhTutSceneMoves,
  hazards: prhTutSceneHazards,
  meters: prhTutSceneMeters,
  shop: prhTutSceneShop,
  rewards: prhTutSceneRewards,
  boss: prhTutSceneBoss,
  ready: prhTutSceneReady
};

// ── overlay DOM ────────────────────────────────────────────────────────────
function prhTutPaintArt() {
  var overlay = prhTutState.overlay;
  if (!overlay) return;
  var art = overlay.querySelector("#prh-tut-art");
  if (!art) return;
  var ctx = art.getContext && art.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  prhTutRect(ctx, 0, 0, 160, 112, "#020617");
  var kind = PRH_TUT_ART_KINDS[prhTutState.page] || "welcome";
  try {
    PRH_TUT_SCENES[kind](ctx, prhTutState.tick);
  } catch (e) {
  }
}
function prhTutDrawIcon(canvas, iconName) {
  var def = PRH_TUT_SPRITES["ico_" + iconName] || PRH_TUT_SPRITES[iconName];
  if (!def) {
    // fall back to the icon map names (sprites are stored as ico_<name>)
    def = PRH_TUT_SPRITES[iconName];
  }
  if (!def) return;
  var ctx = canvas.getContext && canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 16, 16);
  prhTutDrawSprite(ctx, def, 0, 0, 1);
}
function prhTutSplitLead(text) {
  var at = text.indexOf(": ");
  if (at > 0 && at < 42) {
    return { lead: text.slice(0, at + 1), rest: text.slice(at + 1) };
  }
  var spaced = text.indexOf(" : ");
  if (spaced > 0 && spaced < 40) {
    return { lead: text.slice(0, spaced + 2), rest: text.slice(spaced + 2) };
  }
  var wide = text.indexOf("\uFF1A");
  if (wide > 0 && wide < 24) {
    return { lead: text.slice(0, wide + 1), rest: text.slice(wide + 1) };
  }
  return { lead: "", rest: text };
}

function prhTutBuildOverlay() {
  var T = prhTutorialText(prhTutState.lang);
  var dir = prhTutorialLangDir();
  var overlay = prhTutEl("div", "prh-tut-overlay");
  overlay.id = "prh-tutorial-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", "prh-tut-title");
  overlay.setAttribute("aria-describedby", "prh-tut-intro");
  overlay.setAttribute("data-source", prhTutState.source);
  overlay.setAttribute("data-lang", prhTutState.lang);

  var card = prhTutEl("div", "prh-tut-card");
  card.id = "prh-tut-card";
  card.setAttribute("dir", dir);
  card.setAttribute("data-lang", prhTutState.lang);
  card.setAttribute("data-source", prhTutState.source);

  // top bar
  var top = prhTutEl("div", "prh-tut-topbar");
  var brand = prhTutEl("div", "prh-tut-brand");
  var logo = document.createElement("canvas");
  logo.width = 18;
  logo.height = 18;
  logo.className = "prh-tut-logo";
  logo.setAttribute("aria-hidden", "true");
  var lctx = logo.getContext && logo.getContext("2d");
  if (lctx) {
    lctx.imageSmoothingEnabled = false;
    prhTutDrawSprite(lctx, PRH_TUT_SPRITES.hero_run1, 1, 0, 1);
  }
  brand.appendChild(logo);
  var btxt = prhTutEl("div", "prh-tut-brandtext");
  btxt.appendChild(prhTutEl("div", "prh-tut-brandline", "PIXEL RUNNER HORIZONS"));
  var titleEl = prhTutEl("h2", "prh-tut-title", T.openBtn);
  titleEl.id = "prh-tut-title";
  btxt.appendChild(titleEl);
  brand.appendChild(btxt);
  top.appendChild(brand);

  var topRight = prhTutEl("div", "prh-tut-topright");
  var badge = prhTutEl("span", "prh-tut-badge", T.badgeFirst);
  badge.id = "prh-tut-badge";
  topRight.appendChild(badge);
  var skip = prhTutEl("button", "prh-tut-skip", T.skip + " \u00D7");
  skip.id = "prh-tut-skip";
  skip.type = "button";
  skip.title = T.closeTitle;
  skip.setAttribute("data-prh-tut", "skip");
  topRight.appendChild(skip);
  top.appendChild(topRight);
  card.appendChild(top);

  // body
  var body = prhTutEl("div", "prh-tut-body");
  body.id = "prh-tut-body";
  var artwrap = prhTutEl("div", "prh-tut-artwrap");
  var art = document.createElement("canvas");
  art.id = "prh-tut-art";
  art.className = "prh-tut-art";
  art.width = 160;
  art.height = 112;
  art.setAttribute("aria-hidden", "true");
  artwrap.appendChild(art);
  var cap = prhTutEl("div", "prh-tut-artcaption", "");
  cap.id = "prh-tut-artcaption";
  artwrap.appendChild(cap);
  body.appendChild(artwrap);

  var content = prhTutEl("div", "prh-tut-content");
  content.id = "prh-tut-content";
  var kicker = prhTutEl("div", "prh-tut-kicker", "");
  kicker.id = "prh-tut-kicker";
  content.appendChild(kicker);
  var heading = prhTutEl("h3", "prh-tut-heading", "");
  heading.id = "prh-tut-heading";
  content.appendChild(heading);
  var intro = prhTutEl("p", "prh-tut-intro", "");
  intro.id = "prh-tut-intro";
  content.appendChild(intro);
  var list = prhTutEl("ul", "prh-tut-list", "");
  list.id = "prh-tut-list";
  content.appendChild(list);
  var tip = prhTutEl("div", "prh-tut-tip", "");
  tip.id = "prh-tut-tip";
  content.appendChild(tip);
  body.appendChild(content);
  var bodyWrap = prhTutEl("div", "prh-tut-bodywrap");
  bodyWrap.id = "prh-tut-bodywrap";
  bodyWrap.appendChild(body);
  var cue = prhTutEl("div", "prh-tut-scrollcue", "");
  cue.id = "prh-tut-scrollcue";
  cue.setAttribute("aria-hidden", "true");
  bodyWrap.appendChild(cue);
  card.appendChild(bodyWrap);

  // footer
  var foot = prhTutEl("div", "prh-tut-footer");
  var dots = prhTutEl("div", "prh-tut-dots", "");
  dots.id = "prh-tut-dots";
  dots.setAttribute("role", "tablist");
  dots.setAttribute("aria-label", T.dotsLabel);
  foot.appendChild(dots);
  var count = prhTutEl("span", "prh-tut-count", "");
  count.id = "prh-tut-count";
  foot.appendChild(count);
  var actions = prhTutEl("div", "prh-tut-actions");
  var back = prhTutEl("button", "prh-tut-btn prh-tut-back", "");
  back.id = "prh-tut-back";
  back.type = "button";
  back.setAttribute("data-prh-tut", "back");
  actions.appendChild(back);
  var next = prhTutEl("button", "prh-tut-btn prh-tut-next", "");
  next.id = "prh-tut-next";
  next.type = "button";
  next.setAttribute("data-prh-tut", "next");
  actions.appendChild(next);
  foot.appendChild(actions);
  var hint = prhTutEl("div", "prh-tut-keyhint", T.keyHint);
  hint.id = "prh-tut-keyhint";
  foot.appendChild(hint);
  card.appendChild(foot);

  var live = prhTutEl("div", "prh-tut-sr", "");
  live.id = "prh-tut-live";
  live.setAttribute("aria-live", "polite");
  card.appendChild(live);

  overlay.appendChild(card);

  // events
  skip.addEventListener("click", function () {
    prhTutorialClose();
  });
  back.addEventListener("click", function () {
    prhTutGo(-1);
  });
  next.addEventListener("click", function () {
    prhTutGo(1);
  });
  dots.addEventListener("click", function (e) {
    var t = e.target;
    while (t && t !== dots && !(t.getAttribute && t.getAttribute("data-page") !== null)) t = t.parentNode;
    if (t && t !== dots && t.getAttribute) {
      var idx = Number(t.getAttribute("data-page"));
      if (idx >= 0 && idx < T.pages.length) {
        prhTutState.page = idx;
        prhTutRender();
      }
    }
  });
  body.addEventListener("scroll", prhTutUpdateScrollCue, { passive: true });
  return overlay;
}

function prhTutUpdateScrollCue() {
  var overlay = prhTutState.overlay;
  if (!overlay) return;
  var body = overlay.querySelector("#prh-tut-body");
  var wrap = overlay.querySelector("#prh-tut-bodywrap");
  var cue = overlay.querySelector("#prh-tut-scrollcue");
  if (!body || !wrap) return;
  var T = prhTutorialText(prhTutState.lang);
  var remaining = body.scrollHeight - body.clientHeight - body.scrollTop;
  if (remaining > 8) wrap.classList.add("has-more");
  else wrap.classList.remove("has-more");
  if (cue) cue.textContent = "\u25BC " + T.scrollCue + " \u25BC";
}

function prhTutOnResize() {
  if (prhTutState.open) prhTutUpdateScrollCue();
}

function prhTutRender() {
  var overlay = prhTutState.overlay;
  if (!overlay) return;
  var T = prhTutorialText(prhTutState.lang);
  var total = T.pages.length;
  var page = Math.max(0, Math.min(total - 1, prhTutState.page));
  prhTutState.page = page;
  var data = T.pages[page];
  var dir = prhTutorialLangDir();
  var rtl = dir === "rtl";
  var card = overlay.querySelector("#prh-tut-card");
  if (card) card.setAttribute("data-page", String(page));

  var badge = overlay.querySelector("#prh-tut-badge");
  if (badge) {
    var src = prhTutState.source;
    badge.textContent = src === "first" ? T.badgeFirst : src === "reset" ? T.badgeReset : T.badgeMenu;
    badge.className = "prh-tut-badge is-" + (src === "first" ? "first" : src === "reset" ? "reset" : "menu");
  }
  var kicker = overlay.querySelector("#prh-tut-kicker");
  if (kicker) kicker.textContent = T.stepLabel.replace("{n}", String(page + 1)).replace("{total}", String(total)) + " \u00B7 " + data.kicker;
  var heading = overlay.querySelector("#prh-tut-heading");
  if (heading) heading.textContent = data.title;
  var intro = overlay.querySelector("#prh-tut-intro");
  if (intro) intro.textContent = data.intro;
  var cap = overlay.querySelector("#prh-tut-artcaption");
  if (cap) cap.textContent = T.artCaptions[page] || "";

  var list = overlay.querySelector("#prh-tut-list");
  if (list) {
    while (list.firstChild) list.removeChild(list.firstChild);
    var tones = ["sky", "pink", "green", "amber", "violet"];
    for (var i = 0; i < data.bullets.length; i++) {
      var b = data.bullets[i];
      var li = prhTutEl("li", "prh-tut-item tone-" + tones[i % tones.length]);
      var ic = document.createElement("canvas");
      ic.width = 16;
      ic.height = 16;
      ic.className = "prh-tut-icon";
      ic.setAttribute("aria-hidden", "true");
      if (b.icon) prhTutDrawIcon(ic, b.icon);
      li.appendChild(ic);
      var txt = prhTutEl("div", "prh-tut-itemtext", "");
      if (b.keys && b.keys.length) {
        var keys = prhTutEl("span", "prh-tut-keys", "");
        for (var k = 0; k < b.keys.length; k++) keys.appendChild(prhTutEl("kbd", "prh-tut-kbd", b.keys[k]));
        txt.appendChild(keys);
      }
      var parts = prhTutSplitLead(b.text);
      if (parts.lead) txt.appendChild(prhTutEl("strong", "prh-tut-lead", parts.lead));
      txt.appendChild(document.createTextNode(parts.rest));
      li.appendChild(txt);
      list.appendChild(li);
    }
  }

  var tip = overlay.querySelector("#prh-tut-tip");
  if (tip) {
    while (tip.firstChild) tip.removeChild(tip.firstChild);
    tip.appendChild(prhTutEl("span", "prh-tut-tiptag", T.tipLabel));
    tip.appendChild(prhTutEl("span", "prh-tut-tiptext", data.tip || ""));
  }

  var dots = overlay.querySelector("#prh-tut-dots");
  if (dots) {
    while (dots.firstChild) dots.removeChild(dots.firstChild);
    for (var d = 0; d < total; d++) {
      var dot = prhTutEl("button", "prh-tut-dot" + (d === page ? " is-active" : d < page ? " is-done" : ""), "");
      dot.type = "button";
      dot.setAttribute("role", "tab");
      dot.setAttribute("data-page", String(d));
      dot.setAttribute("aria-selected", d === page ? "true" : "false");
      dot.setAttribute("aria-label", T.pageLabel.replace("{n}", String(d + 1)));
      dot.title = T.pageLabel.replace("{n}", String(d + 1));
      dots.appendChild(dot);
    }
  }
  var count = overlay.querySelector("#prh-tut-count");
  if (count) count.textContent = (page + 1) + " / " + total;

  var back = overlay.querySelector("#prh-tut-back");
  if (back) {
    back.textContent = rtl ? T.back + " \u25B6" : "\u25C0 " + T.back;
    back.disabled = page === 0;
  }
  var next = overlay.querySelector("#prh-tut-next");
  if (next) {
    var last = page === total - 1;
    if (last) {
      next.textContent = rtl ? "\u25C0 " + T.start : T.start + " \u25B6";
      next.className = "prh-tut-btn prh-tut-next is-start";
    } else {
      next.textContent = rtl ? "\u25C0 " + T.next : T.next + " \u25B6";
      next.className = "prh-tut-btn prh-tut-next";
    }
  }
  var keyhint = overlay.querySelector("#prh-tut-keyhint");
  if (keyhint) keyhint.textContent = T.keyHint;
  var body = overlay.querySelector("#prh-tut-body");
  if (body) body.scrollTop = 0;
  prhTutUpdateScrollCue();
  window.setTimeout(prhTutUpdateScrollCue, 0);
  window.setTimeout(prhTutUpdateScrollCue, 180);
  var live = overlay.querySelector("#prh-tut-live");
  if (live) live.textContent = (page + 1) + " / " + total + " " + data.title;
  prhTutPaintArt();
}

function prhTutGo(delta) {
  if (!prhTutState.open) return;
  var T = prhTutorialText(prhTutState.lang);
  var total = T.pages.length;
  var next = prhTutState.page + delta;
  if (next >= total) {
    prhTutorialClose();
    return;
  }
  if (next < 0) next = 0;
  if (next === prhTutState.page) return;
  prhTutState.page = next;
  prhTutRender();
}

function prhTutStartAnim() {
  if (prhTutState.raf) return;
  var reduced = false;
  try {
    reduced = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  } catch (e) {
  }
  if (reduced) return;
  var last = 0;
  var step = function (ts) {
    if (!prhTutState.open) {
      prhTutState.raf = 0;
      return;
    }
    if (!last || ts - last >= 110) {
      last = ts;
      prhTutState.tick += 1;
      prhTutPaintArt();
    }
    prhTutState.raf = window.requestAnimationFrame(step);
  };
  prhTutState.raf = window.requestAnimationFrame(step);
}

function prhTutFocusables() {
  var overlay = prhTutState.overlay;
  if (!overlay) return [];
  var all = overlay.querySelectorAll("button:not([disabled]), [href], [tabindex]:not([tabindex='-1'])");
  var out = [];
  for (var i = 0; i < all.length; i++) {
    if (all[i].offsetParent !== null) out.push(all[i]);
  }
  return out;
}

function prhTutOnKeyDown(e) {
  if (!prhTutState.open) return;
  e.stopPropagation();
  var key = e.key;
  var rtl = prhTutorialLangDir() === "rtl";
  if (key === "Escape" || key === "Esc") {
    if (e.preventDefault) e.preventDefault();
    prhTutorialClose();
    return;
  }
  if (key === "ArrowRight" || key === "ArrowLeft") {
    if (e.preventDefault) e.preventDefault();
    var forward = rtl ? key === "ArrowLeft" : key === "ArrowRight";
    prhTutGo(forward ? 1 : -1);
    return;
  }
  if (key === "Tab") {
    var items = prhTutFocusables();
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    var active = document.activeElement;
    var inside = prhTutState.overlay && prhTutState.overlay.contains(active);
    if (e.shiftKey && (active === first || !inside)) {
      if (e.preventDefault) e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (active === last || !inside)) {
      if (e.preventDefault) e.preventDefault();
      first.focus();
    }
    return;
  }
  if (key === "Enter" || key === " ") {
    var ae = document.activeElement;
    var isBtn = ae && (ae.tagName === "BUTTON" || ae.tagName === "A");
    if (!isBtn) {
      if (e.preventDefault) e.preventDefault();
      if (key === " ") {
        var items2 = prhTutFocusables();
        var nextBtn = prhTutState.overlay && prhTutState.overlay.querySelector("#prh-tut-next");
        if (nextBtn) nextBtn.click();
        else if (items2.length) items2[0].click();
      } else {
        prhTutGo(1);
      }
    }
  }
}
function prhTutOnKeyUp(e) {
  if (prhTutState.open) e.stopPropagation();
}

function prhTutRemoveOverlay(restoreFocus) {
  if (prhTutState.raf) {
    try {
      window.cancelAnimationFrame(prhTutState.raf);
    } catch (e) {
    }
    prhTutState.raf = 0;
  }
  window.removeEventListener("keydown", prhTutOnKeyDown, true);
  window.removeEventListener("keyup", prhTutOnKeyUp, true);
  window.removeEventListener("keypress", prhTutOnKeyUp, true);
  window.removeEventListener("resize", prhTutOnResize);
  var overlay = prhTutState.overlay;
  if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
  prhTutState.overlay = null;
  prhTutState.open = false;
  prhTutState.busy = false;
  if (restoreFocus !== false) {
    try {
      var target = prhTutState.lastFocus;
      if (target && target.focus && document.contains(target)) target.focus({ preventScroll: true });
      else {
        var btn = document.getElementById("btn-open-tutorial");
        if (btn && btn.focus) btn.focus({ preventScroll: true });
      }
    } catch (e) {
    }
  }
  prhTutState.lastFocus = null;
}

function prhTutorialClose() {
  if (!prhTutState.open) return;
  try {
    safeStorageSet(PRH_TUT_SEEN_KEY, "1");
  } catch (e) {
  }
  prhTutRemoveOverlay(true);
}

function prhTutorialOpen(source) {
  try {
    if (prhTutState.busy || prhTutState.open) return;
    if (typeof document === "undefined" || !document.body) return;
    prhTutState.busy = true;
    var lang = prhTutorialLang();
    prhTutState.lang = lang;
    prhTutState.source = source === "first" || source === "first-visit" ? "first" : source === "reset" || source === "reset-progress" ? "reset" : "menu";
    prhTutState.page = 0;
    prhTutState.tick = 0;
    prhTutState.lastFocus = document.activeElement;
    var overlay = prhTutBuildOverlay();
    document.body.appendChild(overlay);
    prhTutState.overlay = overlay;
    prhTutState.open = true;
    prhTutState.busy = false;
    window.addEventListener("keydown", prhTutOnKeyDown, true);
    window.addEventListener("keyup", prhTutOnKeyUp, true);
    window.addEventListener("keypress", prhTutOnKeyUp, true);
    window.addEventListener("resize", prhTutOnResize);
    prhTutRender();
    prhTutStartAnim();
    try {
      var nextBtn = overlay.querySelector("#prh-tut-next");
      if (nextBtn && nextBtn.focus) nextBtn.focus({ preventScroll: true });
    } catch (e) {
    }
  } catch (e) {
    prhTutState.busy = false;
  }
}

function prhTutorialBoot() {
  try {
    if (safeStorageGet(PRH_TUT_SEEN_KEY)) return;
    var tries = 0;
    var iv = window.setInterval(function () {
      tries += 1;
      var loading = document.getElementById("loading-screen");
      var menu = document.getElementById("main-menu-overlay");
      if ((!loading && menu) || tries > 200) {
        window.clearInterval(iv);
        if (!menu) return;
        window.setTimeout(function () {
          try {
            if (!safeStorageGet(PRH_TUT_SEEN_KEY) && !prhTutState.open) prhTutorialOpen("first-visit");
          } catch (e) {
          }
        }, 380);
      }
    }, 150);
  } catch (e) {
  }
}

if (typeof window !== "undefined") {
  window.__prhTutorial = {
    open: function (src) {
      prhTutorialOpen(src || "menu");
    },
    close: function () {
      prhTutorialClose();
    },
    isOpen: function () {
      return prhTutState.open;
    },
    page: function () {
      return prhTutState.page;
    }
  };
  window.setTimeout(prhTutorialBoot, 300);
}
