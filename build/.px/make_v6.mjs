// Generates build/v6_patches.mjs from build/.generated/entry.js (208-patch state, after V5).
// Run after: node build/build.mjs (before adding V6 to build/patches.mjs).
// It changes:
//   - Crack the Egg (and Dino Island): the chasing T-Rex speeds up as the game speed ramps up,
//     and its run animation also gets faster with the game speed.
//   - Boss Run: the boss is a giant red angry T-Rex (pixel art at the game's own pixel size),
//     and it spits fire bombs from its mouth instead of dropping black bombs.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SRC = fs.readFileSync(process.env.PRH_V6_SRC || path.join(root, "build/.generated/entry.js"), "utf8");

if (!SRC.includes("prhDrawBoss(ctx) {") || !SRC.includes("tutorial-art/01-first-run.png")) {
  throw new Error("entry.js is not in the 208-patch state (V5 tutorial missing).");
}
if (SRC.includes("spitFlash") || SRC.includes("speedRampBonus")) {
  throw new Error("entry.js is already patched with V6.");
}

const P = [];
function add(name, oldText, newText) {
  if (typeof oldText !== "string" || typeof newText !== "string") throw new Error("bad patch " + name);
  if (newText.includes("$")) throw new Error("dollar sign in " + name);
  if (oldText === newText) throw new Error("no change in " + name);
  if (SRC.split(oldText).length - 1 !== 1) throw new Error("old anchor count != 1 for " + name + " (found " + (SRC.split(oldText).length - 1) + ")");
  P.push({ name, old: oldText, new: newText });
}
function between(startNeedle, endNeedle, label) {
  const a = SRC.indexOf(startNeedle);
  if (a < 0) throw new Error("missing start " + label);
  const b = SRC.indexOf(endNeedle, a);
  if (b < 0) throw new Error("missing end " + label);
  const text = SRC.slice(a, b);
  if (SRC.split(text).length - 1 !== 1) throw new Error("anchor not unique: " + label);
  return text;
}

// ---- 1. Crack the Egg: the T-Rex speeds up as the game speeds up ------------------
add(
  "v6-dino-trex-speed-ramp",
`    const dinoRatio = getDinoChaseSpeedMult(next.crushedEggs);
    const naturalPx = Math.max(140, ctx.basePlayerSpeedPx * naturalScale * 0.72);
    const runnerLead = (playerRatio - dinoRatio) * naturalPx;`,
`    // The T-Rex speeds up as the game speeds up: its chase speed follows the speed ramp, plus the egg-rage bonus.
    const speedRampBonus = Math.max(0, naturalScale - 1) * 0.12;
    const dinoRatio = getDinoChaseSpeedMult(next.crushedEggs) + speedRampBonus;
    const naturalPx = Math.max(140, ctx.basePlayerSpeedPx * naturalScale * 0.72);
    const runnerLead = (playerRatio - dinoRatio) * naturalPx;`
);

// ---- 2. Crack the Egg: the T-Rex run animation also speeds up with the game -------
add(
  "v6-dino-trex-run-animation",
`        drawChasingDinosaur(this.renderer, effRunnerX, this.groundY, this.jumpY, this.dinoChase, visualPhase);`,
`        drawChasingDinosaur(this.renderer, effRunnerX, this.groundY, this.jumpY, this.dinoChase, visualPhase * (1 + Math.max(0, Math.min(1.2, (this.lastSpeedScale || 1) - 1)) * 0.9));`
);

// ---- 3. Boss Run: spit timer ------------------------------------------------------
add(
  "v6-boss-spit-timer",
`      b.bob += dt * 3.2;
      b.hitFlash = Math.max(0, b.hitFlash - dt);`,
`      b.bob += dt * 3.2;
      b.hitFlash = Math.max(0, b.hitFlash - dt);
      b.spitFlash = Math.max(0, (b.spitFlash || 0) - dt);`
);

// ---- 4. Boss Run: fire bombs come out of the T-Rex mouth --------------------------
add(
  "v6-boss-spit-fire-bombs",
`      // bombs: arc toward the runner and land on the ground (jump over them)
      b.bombTimer -= dt;
      if (b.bombTimer <= 0) {
        b.bombTimer = BOSS_BOMB_EVERY / mult;
        b.bombs.push({ x: b.x - 10, y: gy - 150, vy: -210, vx: (rx - b.x) / 1.15, tx: rx });
        this.audio.bossBombThrow();
      }`,
`      // fire bombs: the T-Rex spits a fireball from its mouth; it arcs toward the runner and lands on the ground (jump over it or duck).
      b.bombTimer -= dt;
      if (b.bombTimer <= 0) {
        b.bombTimer = BOSS_BOMB_EVERY / mult;
        // The mouth sits at the front of the T-Rex head (same offset as in prhDrawBoss).
        const mouthX = b.x - 50;
        const mouthY = gy - 140 + Math.sin(b.bob) * 6;
        b.spitFlash = 0.34;
        b.bombs.push({ x: mouthX, y: mouthY, vy: -210, vx: (rx - mouthX) / 1.15, tx: rx });
        this.audio.bossBombThrow();
      }`
);

// ---- 4b. Boss Run: boss tips and death lines say "fire bombs" (5 languages) --------
{
  // The 208-state entry keeps non-ASCII text as \uXXXX escapes in the source.
  const esc = (str) => Array.from(str).map((ch) => {
    const cp = ch.codePointAt(0);
    return cp > 127 ? "\\u" + cp.toString(16).toUpperCase().padStart(4, "0") : ch;
  }).join("");
  const pairs = [
    ["JUMP OVER BOMBS AND SHOCKWAVES.", "JUMP OVER FIRE BOMBS AND SHOCKWAVES."],
    ["\"Bombs away! The boss wins this round.\", \"You dashed, you dodged, you got flattened.\"", "\"Fire bombs away! The boss wins this round.\", \"You dashed, you dodged, you got flattened.\""],
    ["\"Bombs away! The boss wins this round.\",\n      \"You dashed, you dodged, you got flattened.\"", "\"Fire bombs away! The boss wins this round.\",\n      \"You dashed, you dodged, you got flattened.\""],
    ["跳过炸弹和冲击波。", "跳过火焰炸弹和冲击波。"],
    ["炸弹来袭！这一局首领赢了。", "火焰炸弹来袭！这一局首领赢了。"],
    ["SALTA BOMBAS Y ONDAS.", "SALTA LAS BOMBAS DE FUEGO Y LAS ONDAS."],
    ["¡Bombas fuera! El jefe gana esta ronda.", "¡Bombas de fuego fuera! El jefe gana esta ronda."],
    ["SAUTE LES BOMBES ET LES ONDES.", "SAUTE LES BOMBES DE FEU ET LES ONDES."],
    ["Bombes dehors ! Le boss gagne ce round.", "Bombes de feu dehors ! Le boss gagne ce round."],
    ["اقفز فوق القنابل والموجات.", "اقفز فوق القنابل النارية والموجات."],
    ["القنابل تنهمر! الزعيم يفوز هذه الجولة.", "القنابل النارية تنهمر! الزعيم يفوز هذه الجولة."],
  ];
  pairs.forEach(([a, b], i) => add("v6-boss-text-fire-bombs-" + (i + 1), esc(a), esc(b)));
}

// ---- 4c. Boss Run: no war air-raid bomber during the boss fight --------------------
// The war bomber shell does 5 hearts, so it is an instant kill at 3 hearts while the runner
// must jump onto the core. The fight keeps the boss, its fire bombs, waves and lane obstacles.
add(
  "v6-boss-no-war-bomber",
`        if (!this.warBomber && this.score > 40) {`,
`        if (!this.warBomber && this.score > 40 && this.activeMiniGame !== "bossRun") {`
);

// ---- 4d. Boss Run card text: the boss spits fire bombs, not throws bombs (5 languages) ----
{
  const pairs = [
    ["en-card-twist",
      `threatTier: 5,\n      twist: "The Mega Boss throws bombs and sends shockwaves. Each hit takes 2 hearts!`,
      `threatTier: 5,\n      twist: "The Mega Boss spits fire bombs and sends shockwaves. Each hit takes 2 hearts!`],
    ["en-i18n-twist",
      `        twist: "The Mega Boss throws bombs and sends shockwaves. Each hit takes 2 hearts!`,
      `        twist: "The Mega Boss spits fire bombs and sends shockwaves. Each hit takes 2 hearts!`],
    ["en-card-hazards",
      `Every hit makes it faster.",\n      hazardsSummary: "The Mega Boss itself, its bombs and its shockwaves. Regular lane obstacles still appear, but no holes."`,
      `Every hit makes it faster.",\n      hazardsSummary: "The Mega Boss itself, its fire bombs and its shockwaves. Regular lane obstacles still appear, but no holes."`],
    ["en-i18n-hazards",
      `        hazardsSummary: "The Mega Boss itself, its bombs and its shockwaves. Regular lane obstacles still appear, but no holes."`,
      `        hazardsSummary: "The Mega Boss itself, its fire bombs and its shockwaves. Regular lane obstacles still appear, but no holes."`],
    ["en-ui-twist",
      `      bossTwist: "The boss throws bombs and sends shockwaves.`,
      `      bossTwist: "The boss spits fire bombs and sends shockwaves.`],
    ["zh-card-twist",
      `      twist: "巨型首领投掷炸弹并释放冲击波，每次攻击扣 2 颗心！`,
      `      twist: "巨型首领喷出火焰炸弹并释放冲击波，每次攻击扣 2 颗心！`],
    ["zh-i18n-hazards",
      `\\u5B83\\u7684\\u70B8\\u5F39\\u548C`,
      `\\u5B83\\u7684\\u706B\\u7130\\u70B8\\u5F39\\u548C`],
    ["zh-ui-twist",
      `      bossTwist: "首领投掷炸弹并释放冲击波，`,
      `      bossTwist: "首领喷出火焰炸弹并释放冲击波，`],
    ["es-card-twist",
      `      twist: "El Mega Jefe lanza bombas y ondas de choque.`,
      `      twist: "El Mega Jefe escupe bombas de fuego y ondas de choque.`],
    ["es-i18n-hazards",
      `        hazardsSummary: "El propio Mega Jefe, sus bombas y sus ondas.`,
      `        hazardsSummary: "El propio Mega Jefe, sus bombas de fuego y sus ondas.`],
    ["es-ui-twist",
      `      bossTwist: "El jefe lanza bombas y ondas de choque.`,
      `      bossTwist: "El jefe escupe bombas de fuego y ondas de choque.`],
    ["fr-card-twist",
      `      twist: "Le Méga Boss lance des bombes et des ondes de choc.`,
      `      twist: "Le Méga Boss crache des bombes de feu et des ondes de choc.`],
    ["fr-i18n-hazards",
      `, ses bombes et ses ondes de choc.`,
      `, ses bombes de feu et ses ondes de choc.`],
    ["fr-ui-twist",
      `      bossTwist: "Le boss lance des bombes et des ondes de choc.`,
      `      bossTwist: "Le boss crache des bombes de feu et des ondes de choc.`],
    ["ar-card-twist",
      `      twist: "يرمي الزعيم الضخم القنابل ويطلق الموجات،`,
      `      twist: "ينفث الزعيم الضخم قنابل نارية ويطلق الموجات،`],
    ["ar-i18n-hazards",
      `\\u0648\\u0642\\u0646\\u0627\\u0628\\u0644\\u0647 \\u0648\\u0645\\u0648\\u062C\\u0627\\u062A\\u0647`,
      `\\u0648\\u0642\\u0646\\u0627\\u0628\\u0644\\u0647 \\u0627\\u0644\\u0646\\u0627\\u0631\\u064A\\u0629 \\u0648\\u0645\\u0648\\u062C\\u0627\\u062A\\u0647`],
    ["ar-ui-twist",
      `      bossTwist: "يرمي الزعيم القنابل ويطلق الموجات،`,
      `      bossTwist: "ينفث الزعيم قنابل نارية ويطلق الموجات،`],
  ];
  pairs.forEach(([n, a, b]) => add("v6-boss-fire-bombs-" + n, a, b));
}

// ---- 5. Boss Run: giant red angry T-Rex draws over the old boss --------------------
const OLD_DRAW = between("    prhDrawBoss(ctx) {\n", "    renderScene(frameIndex) {\n", "prhDrawBoss");

const NEW_DRAW = `    prhDrawBoss(ctx) {
      const b = this.boss;
      if (!b) return;
      const r = ctx || this.renderer || this.bCtx;
      if (!r) return;
      const gy = this.groundY;
      const bx = b.x;
      const t = b.bob;
      const rx = this.getEffectiveRunnerX();
      const scurrying = b.scurryTimer > 0 && !b.won;
      const open = b.invuln <= 0 && !b.won && !b.losing;
      const flash = b.hitFlash > 0 && Math.floor(b.hitFlash * 30) % 2 === 0;
      const missing = Math.max(0, b.maxHp - b.hp);
      const mad = missing >= 2;
      const pulse = 0.6 + Math.sin(t * 3) * 0.4;
      const inReach = open && !scurrying && Math.abs(bx - rx) <= BOSS_CORE_REACH;
      const sp = (b.spitFlash || 0) > 0;
      const Y = gy + Math.sin(t) * 6;
      const coreY = Y - 60;
      // Palette: a red, angry T-Rex. Hit flash turns it white-yellow; defeated turns it grey.
      const cLine = flash ? "#ffffff" : b.won ? "#1e293b" : "#3b0707";
      const cDeep = flash ? "#fde68a" : b.won ? "#334155" : "#650d0d";
      const cDark = flash ? "#fde68a" : b.won ? "#475569" : "#8f1414";
      const cMain = flash ? "#fef9c3" : b.won ? "#64748b" : "#d11f1f";
      const cBright = flash ? "#ffffff" : b.won ? "#94a3b8" : "#ef2b2b";
      const cHi = flash ? "#ffffff" : b.won ? "#cbd5e1" : "#f77a7a";
      const cHot = flash ? "#ffffff" : b.won ? "#e2e8f0" : "#ffb3b3";
      const cBelly = flash ? "#ffffff" : b.won ? "#94a3b8" : "#fecaca";
      const cBellySh = flash ? "#fde68a" : b.won ? "#64748b" : "#f87171";
      const cSpike = flash ? "#ffffff" : b.won ? "#475569" : "#fb923c";
      const cTooth = flash ? "#ffffff" : "#fff7ed";
      const cClaw = flash ? "#ffffff" : b.won ? "#cbd5e1" : "#fde68a";
      const cEye = flash ? "#ffffff" : b.won ? "#94a3b8" : mad ? "#fb923c" : "#fde047";
      const cPupil = flash ? "#ffffff" : "#1a0606";
      const cSpot = flash ? "#fde68a" : b.won ? "#475569" : "#8f1414";
      const cSpotHi = flash ? "#ffffff" : b.won ? "#64748b" : "#f77a7a";
      const R = (x, y, w, h, c) => {
        r.fillStyle = c;
        r.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
      };
      // Shaded box, same light as the game sprites: bright top and left, base body, dark right and bottom.
      const SBOX = (x, y, w, h, hiC, baseC, shC, dpC) => {
        const ix = Math.round(x), iy = Math.round(y), iw = Math.round(w), ih = Math.round(h);
        if (iw <= 0 || ih <= 0) return;
        R(ix, iy, iw, ih, baseC);
        if (iw < 3 || ih < 3) return;
        const side = iw >= 30 ? 3 : iw >= 14 ? 2 : 1;
        const bot = ih >= 22 ? 3 : 2;
        R(ix + iw - side, iy, side, ih, shC);
        R(ix, iy + ih - bot, iw, bot, shC);
        if (dpC) {
          R(ix + iw - 1, iy + 1, 1, ih - 1, dpC);
          R(ix + 1, iy + ih - 1, iw - 1, 1, dpC);
        }
        R(ix, iy, iw - side, 2, hiC);
        R(ix, iy, 1, ih - bot, hiC);
      };
      // arena glow under the boss with a rotating target ring
      r.save();
      r.globalAlpha = 0.2 + Math.sin(t * 2) * 0.05;
      r.fillStyle = b.won ? "#64748b" : open ? "#f97316" : "#7c3aed";
      r.beginPath();
      r.ellipse(bx, gy - 5, 104, 17, 0, 0, Math.PI * 2);
      r.fill();
      r.globalAlpha = 0.45;
      r.strokeStyle = b.won ? "#94a3b8" : open ? "#fde68a" : "#a78bfa";
      r.lineWidth = 2;
      r.beginPath();
      r.ellipse(bx, gy - 5, 116, 20, 0, 0, Math.PI * 2);
      r.stroke();
      for (let k = 0; k < 8; k++) {
        const ang = t * 0.8 + k * Math.PI / 4;
        r.fillStyle = inReach ? "#fde047" : open ? "#fb923c" : "#8b5cf6";
        r.fillRect(bx + Math.cos(ang) * 116 - 2, gy - 5 + Math.sin(ang) * 20 - 2, 4, 4);
      }
      r.restore();
      // scurry dust puffs
      for (const d of b.dust) {
        r.save();
        r.globalAlpha = Math.max(0, d.life / d.maxLife) * 0.8;
        r.fillStyle = "#fcd34d";
        r.beginPath();
        r.arc(d.x, d.y, 3 + (1 - d.life / d.maxLife) * 6, 0, Math.PI * 2);
        r.fill();
        r.restore();
      }
      // shockwaves (ground rings)
      r.save();
      for (const w of b.waves) {
        const a = Math.max(0, 1 - Math.abs(w.x - bx) / 560);
        r.globalAlpha = 0.35 + a * 0.55;
        r.strokeStyle = "#fb923c";
        r.lineWidth = 5;
        r.beginPath();
        r.ellipse(w.x, gy - 4, 34, 11, 0, 0, Math.PI * 2);
        r.stroke();
        r.strokeStyle = "#fde68a";
        r.lineWidth = 2;
        r.beginPath();
        r.ellipse(w.x, gy - 4, 22, 7, 0, 0, Math.PI * 2);
        r.stroke();
        r.strokeStyle = "#fef3c7";
        r.lineWidth = 1.5;
        r.beginPath();
        r.ellipse(w.x, gy - 8, 14, 5, 0, 0, Math.PI * 2);
        r.stroke();
      }
      r.restore();
      // ground shadow under the T-Rex
      r.save();
      r.globalAlpha = 0.3;
      r.fillStyle = "#000000";
      r.beginPath();
      r.ellipse(bx + 80, gy - 4, 96, 11, 0, 0, Math.PI * 2);
      r.fill();
      r.restore();
      // speed lines while it scurries after a hit
      if (scurrying) {
        const sd = b.x >= rx ? -1 : 1;
        r.save();
        r.globalAlpha = 0.5;
        r.strokeStyle = "#fcd34d";
        r.lineWidth = 3;
        for (let k = 0; k < 4; k++) {
          const ly = Y - 128 + k * 26;
          const off = (t * 80 + k * 19) % 44;
          const sx = sd < 0 ? bx + 150 + off : bx - 84 - off;
          r.beginPath();
          r.moveTo(sx, ly);
          r.lineTo(sx + sd * 16, ly);
          r.stroke();
        }
        r.restore();
      }
      // ── the giant red angry T-Rex (faces left, toward the runner) ─────────────
      // The body is drawn 56 px right of the boss x, so the glowing core sits at the front of the
      // T-Rex chest and the runner stands in front of the chest instead of inside the T-Rex.
      r.save();
      r.globalAlpha = 1;
      r.translate(56, 0);
      const sway = Math.round(Math.sin(t * 0.9) * 3);
      const stride = scurrying ? Math.round(Math.sin(t * 16) * 12) : Math.round(Math.sin(t) * 1.5);
      // tail (behind the body), swaying up and to the right
      SBOX(bx + 46, Y - 112 + sway, 30, 44, cHi, cMain, cDark, cDeep);
      SBOX(bx + 74, Y - 108 + sway, 26, 34, cHi, cBright, cMain, cDeep);
      SBOX(bx + 98, Y - 103 + sway * 2, 24, 25, cHi, cMain, cDark, cDeep);
      SBOX(bx + 120, Y - 99 + sway * 2, 20, 17, cHi, cBright, cMain, cDeep);
      SBOX(bx + 138, Y - 96 + sway * 3, 14, 10, cHot, cBright, cDark, cDeep);
      R(bx + 56, Y - 112 + sway, 4, 32, cDark);
      R(bx + 84, Y - 106 + sway, 4, 26, cDark);
      R(bx + 108, Y - 101 + sway * 2, 4, 18, cDark);
      // raised scale spots and small orange spikes running down the tail
      R(bx + 63, Y - 104 + sway, 4, 3, cSpot);
      R(bx + 64, Y - 105 + sway, 2, 1, cSpotHi);
      R(bx + 91, Y - 99 + sway, 4, 3, cSpot);
      R(bx + 92, Y - 100 + sway, 2, 1, cSpotHi);
      R(bx + 113, Y - 95 + sway * 2, 4, 3, cSpot);
      R(bx + 114, Y - 96 + sway * 2, 2, 1, cSpotHi);
      R(bx + 131, Y - 92 + sway * 2, 3, 3, cSpot);
      R(bx + 132, Y - 93 + sway * 2, 2, 1, cSpotHi);
      for (let k = 0; k < 5; k += 2) {
        const w = Math.max(2, 8 - k);
        R(bx + 84 - Math.round(w / 2), Y - 108 + sway - k, w, 2, k >= 4 ? cHot : cSpike);
      }
      for (let k = 0; k < 5; k += 2) {
        const w = Math.max(2, 7 - k);
        R(bx + 104 - Math.round(w / 2), Y - 103 + sway * 2 - k, w, 2, k >= 2 ? cHot : cSpike);
      }
      for (let k = 0; k < 4; k += 2) {
        const w = Math.max(2, 6 - k);
        R(bx + 122 - Math.round(w / 2), Y - 99 + sway * 2 - k, w, 2, k >= 2 ? cHot : cSpike);
      }
      R(bx + 137, Y - 98 + sway * 3, 5, 2, cSpike);
      R(bx + 139, Y - 100 + sway * 3, 3, 2, cHot);
      // far leg (darker, behind the body)
      SBOX(bx + 38, Y - 84, 28, 42, cDark, cDeep, "#520b0b", "#3b0707");
      SBOX(bx + 44 - stride, Y - 48, 17, 36, cDark, cDeep, "#520b0b", "#3b0707");
      SBOX(bx + 28 - stride, gy - 13, 44, 13, cDark, cDeep, "#520b0b", "#3b0707");
      R(bx + 18 - stride, gy - 10, 11, 4, cClaw);
      R(bx + 16 - stride, gy - 5, 11, 3, cClaw);
      // toe lines and an ankle band on the far foot
      R(bx + 44 - stride, gy - 8, 3, 5, "#520b0b");
      R(bx + 55 - stride, gy - 8, 3, 5, "#520b0b");
      R(bx + 44 - stride, Y - 22, 17, 4, "#520b0b");
      // torso: barrel body, shoulder hump, hip
      SBOX(bx - 40, Y - 142, 96, 92, cHi, cMain, cDark, cDeep);
      SBOX(bx - 30, Y - 152, 70, 22, cHot, cBright, cMain, cDark);
      SBOX(bx + 22, Y - 108, 36, 46, cBright, cMain, cDark, cDeep);
      R(bx - 30, Y - 152, 68, 3, cHot);
      // dark tiger stripes on the back and hip
      R(bx - 20, Y - 150, 6, 26, cDark);
      R(bx - 16, Y - 124, 5, 10, cDark);
      R(bx + 2, Y - 150, 7, 30, cDark);
      R(bx + 6, Y - 120, 5, 12, cDark);
      R(bx + 28, Y - 146, 6, 26, cDark);
      R(bx + 32, Y - 120, 5, 10, cDark);
      R(bx + 46, Y - 116, 5, 24, cDeep);
      // raised scale spots on the back and flank
      const scales = [[-24, -136], [-6, -138], [14, -136], [34, -134], [46, -128], [-26, -128], [-5, -124], [18, -126], [40, -122], [52, -90], [42, -82], [50, -74], [-26, -118], [-10, -116]];
      for (let i = 0; i < scales.length; i++) {
        R(bx + scales[i][0], Y + scales[i][1], 4, 2, cSpot);
        R(bx + scales[i][0] + 1, Y + scales[i][1] - 1, 2, 1, cSpotHi);
      }
      // old claw scars: three pale slashes across the flank
      for (let k = 0; k < 3; k++) {
        for (let j = 0; j < 5; j++) {
          R(bx + 28 + k * 10 - j, Y - 104 + j * 3, 4, 3, cBellySh);
          R(bx + 29 + k * 10 - j, Y - 104 + j * 3, 2, 1, cHot);
        }
      }
      // pale segmented belly plates on the chest and belly
      for (let i = 0; i < 16; i++) {
        const oy = i * 4;
        const half = Math.round(27 * Math.sqrt(Math.max(0.05, 1 - Math.pow((oy - 30) / 34, 2))));
        R(bx - 14 - half, Y - 112 + oy, half * 2, 4, cBelly);
        if (i % 3 === 2) R(bx - 14 - half + 2, Y - 113 + oy, half * 2 - 4, 1, cBellySh);
        R(bx - 14 + half - 4, Y - 112 + oy, 4, 4, cBellySh);
        R(bx - 15, Y - 112 + oy, 2, 4, cBellySh);
      }
      // small back spikes between the big dorsal spikes
      const smallSpikes = [[-34, 6], [-19, 8], [-3, 8], [15, 7], [33, 7], [50, 6]];
      for (let i = 0; i < smallSpikes.length; i++) {
        const sx = bx + smallSpikes[i][0];
        const sh = smallSpikes[i][1];
        for (let k = 0; k < sh; k += 2) {
          const w = Math.max(2, 6 - k);
          R(sx - Math.round(w / 2), Y - 151 - k, w, 2, k >= sh - 2 ? cHot : cSpike);
        }
      }
      // orange dorsal spikes along the back
      const spikes = [[-28, 10], [-12, 14], [6, 14], [24, 12], [42, 10]];
      for (let i = 0; i < spikes.length; i++) {
        const sx = bx + spikes[i][0];
        const sh = spikes[i][1];
        for (let k = 0; k < sh; k += 2) {
          const w = Math.max(2, 10 - k);
          R(sx - Math.round(w / 2), Y - 152 - k, w, 2, k >= sh - 4 ? cHot : cSpike);
        }
      }
      // tiny arms at the chest (raised when spitting)
      const lift = sp ? 6 : 0;
      SBOX(bx - 54, Y - 108 - lift, 22, 10, cHi, cMain, cDark, cDeep);
      SBOX(bx - 66, Y - 116 - lift, 14, 12, cHi, cBright, cMain, cDeep);
      R(bx - 72, Y - 114 - lift, 6, 3, cClaw);
      R(bx - 70, Y - 109 - lift, 6, 3, cClaw);
      // thick neck from the head down to the shoulders
      SBOX(bx - 62, Y - 164, 44, 44, cHi, cMain, cDark, cDeep);
      R(bx - 44, Y - 162, 5, 16, cDark);
      R(bx - 34, Y - 160, 5, 22, cDark);
      // neck folds and scale spots
      R(bx - 56, Y - 144, 10, 3, cDark);
      R(bx - 26, Y - 148, 6, 14, cDark);
      R(bx - 58, Y - 156, 4, 3, cSpot);
      R(bx - 57, Y - 157, 2, 1, cSpotHi);
      R(bx - 30, Y - 134, 4, 3, cSpot);
      R(bx - 29, Y - 135, 2, 1, cSpotHi);
      // ── head ────────────────────────────────────────────────────────────────
      const jaw = sp ? 15 : (Math.floor(t * 2.2) % 2 === 0 ? 4 : 2);
      // crest ridges on top of the skull
      R(bx - 88, Y - 186, 6, 4, cDark);
      R(bx - 78, Y - 188, 6, 5, cDark);
      R(bx - 68, Y - 190, 5, 7, cDark);
      R(bx - 58, Y - 188, 5, 5, cDark);
      R(bx - 86, Y - 187, 3, 1, cHot);
      R(bx - 76, Y - 189, 3, 1, cHot);
      R(bx - 66, Y - 191, 3, 1, cHot);
      R(bx - 56, Y - 189, 3, 1, cHot);
      // anger spark popping over the snout when the T-Rex is hurt or spitting
      if ((mad || sp) && !b.won) {
        const ax = bx - 116 + Math.round(Math.sin(t * 16));
        const ay = Y - 187 + Math.round(Math.sin(t * 11));
        R(ax + 6, ay, 3, 15, cHot);
        R(ax, ay + 6, 15, 3, cHot);
        R(ax + 7, ay + 2, 1, 11, "#fffbeb");
        R(ax + 2, ay + 7, 11, 1, "#fffbeb");
      }
      // skull
      SBOX(bx - 92, Y - 184, 50, 46, cHi, cMain, cDark, cDeep);
      R(bx - 92, Y - 184, 46, 3, cHot);
      // ear hole and scale spots on the skull
      R(bx - 53, Y - 176, 7, 9, cLine);
      R(bx - 51, Y - 174, 3, 5, cDark);
      R(bx - 62, Y - 162, 4, 2, cSpot);
      R(bx - 47, Y - 157, 4, 2, cSpot);
      R(bx - 61, Y - 163, 2, 1, cSpotHi);
      R(bx - 46, Y - 158, 2, 1, cSpotHi);
      // snout (upper jaw)
      SBOX(bx - 118, Y - 167, 34, 26, cHi, cBright, cMain, cDeep);
      R(bx - 118, Y - 167, 26, 2, cHot);
      // snout freckles and ridge
      R(bx - 110, Y - 164, 10, 2, cHi);
      R(bx - 106, Y - 160, 3, 2, cMain);
      R(bx - 100, Y - 155, 3, 2, cMain);
      R(bx - 108, Y - 151, 2, 2, cMain);
      // cheek shading
      R(bx - 52, Y - 150, 10, 12, cDark);
      // nostril
      R(bx - 117, Y - 163, 3, 2, cHi);
      R(bx - 113, Y - 161, 6, 4, cLine);
      R(bx - 112, Y - 160, 2, 2, cDark);
      // mouth interior (dark, opens up when the jaw drops)
      R(bx - 114, Y - 143, 60, 8 + jaw, "#2b0505");
      // tongue and dark red gums inside the mouth
      R(bx - 110, Y - 141 + Math.round(jaw * 0.55), 42, 4 + Math.round(jaw * 0.25), cBellySh);
      R(bx - 105, Y - 140 + Math.round(jaw * 0.55), 30, 2, cHot);
      R(bx - 114, Y - 143, 60, 2, "#7f1d1d");
      // upper teeth
      for (let i = 0; i < 8; i++) {
        const tx = bx - 113 + i * 7;
        R(tx, Y - 143, 4, 6, cTooth);
        R(tx + 1, Y - 138, 2, 2, "#fecaca");
      }
      // big front fang and a back fang
      R(bx - 116, Y - 143, 5, 10, cTooth);
      R(bx - 115, Y - 135, 2, 3, "#fecaca");
      R(bx - 62, Y - 143, 5, 9, cTooth);
      R(bx - 61, Y - 136, 2, 2, "#fecaca");
      // lower jaw (drops when the T-Rex spits)
      SBOX(bx - 112, Y - 134 + jaw, 62, 14, cBright, cMain, cDark, cDeep);
      R(bx - 110, Y - 134 + jaw, 56, 2, cHi);
      // lower teeth (point up)
      for (let i = 0; i < 7; i++) {
        const tx = bx - 106 + i * 7;
        R(tx, Y - 140 + jaw, 4, 6, cTooth);
      }
      // big lower back fang
      R(bx - 68, Y - 146 + jaw, 5, 10, cTooth);
      R(bx - 67, Y - 146 + jaw, 2, 2, "#fecaca");
      // fire glow in the throat while spitting
      if (sp) {
        R(bx - 112, Y - 140, 22, 10, "#fffbeb");
        R(bx - 104, Y - 138, 14, 8, "#fde047");
        R(bx - 96, Y - 136, 10, 6, "#f97316");
      }
      // eye: big yellow eye (orange when hurt), black slit pupil, heavy angry brow (low at the front)
      R(bx - 99, Y - 179, 20, 16, cLine);
      R(bx - 97, Y - 177, 16, 12, cEye);
      R(bx - 90, Y - 176, 3, 10, cPupil);
      R(bx - 89, Y - 171, 1, 2, "#ffffff");
      R(bx - 102, Y - 173, 14, 6, cLine);
      R(bx - 94, Y - 178, 15, 5, cLine);
      R(bx - 84, Y - 183, 17, 5, cLine);
      // lower eyelid, eye glint and a brow highlight
      R(bx - 97, Y - 166, 16, 2, cDark);
      R(bx - 84, Y - 171, 2, 2, "#ffffff");
      R(bx - 98, Y - 181, 10, 2, cHi);
      // red glow under the eye when the boss is hurt
      if (mad && !b.won) R(bx - 78, Y - 162, 9, 2, cSpike);
      // defeated: a clean X eye and a hanging tongue
      if (b.won) {
        R(bx - 99, Y - 179, 20, 16, cMain);
        R(bx - 99, Y - 179, 20, 2, cLine);
        const xEye = [[-97, -176], [-94, -173], [-91, -170], [-88, -167], [-85, -176], [-88, -173], [-91, -170], [-94, -167]];
        for (let k = 0; k < xEye.length; k++) R(bx + xEye[k][0], Y + xEye[k][1], 4, 3, cLine);
        R(bx - 108, Y - 134 + jaw, 8, 16, cBellySh);
        R(bx - 105, Y - 119 + jaw, 6, 8, cBellySh);
        R(bx - 103, Y - 117 + jaw, 3, 6, cHot);
        R(bx - 106, Y - 132 + jaw, 4, 2, cHot);
      }
      // steam puffs from the nostril (more when angry or spitting)
      const puffs = sp ? 4 : mad ? 3 : 2;
      for (let k = 0; k < puffs; k++) {
        const ph = (t * 0.6 + k * 0.37) % 1;
        const px2 = bx - 120 - Math.round(ph * 14) - k * 2;
        const py2 = Y - 166 - Math.round(ph * 16) + (k % 2) * 3;
        R(px2, py2, 3 + Math.round(ph * 2), 3, b.won ? "rgba(203, 213, 225, 0.6)" : "rgba(255, 224, 224, 0.7)");
      }
      // fire breath jet from the open mouth while spitting
      if (sp) {
        const fv = Math.min(1, (b.spitFlash || 0) / 0.34);
        const n = Math.round(5 + fv * 7);
        for (let k = 0; k < n; k++) {
          const fx = bx - 120 - k * 7 + Math.round(Math.sin(t * 30 + k) * 2);
          const fy = Y - 147 - Math.round(k * 1.6) + Math.round(Math.sin(t * 24 + k * 1.3) * 2);
          const sz = Math.max(5, 20 - k);
          R(fx - 9, fy - sz * 0.5, 11, sz, "#dc2626");
          R(fx - 8, fy - sz * 0.42, 11, Math.max(3, sz * 0.84), "#f97316");
          R(fx - 6, fy - sz * 0.26, 9, Math.max(2, sz * 0.52), "#fde047");
          R(fx - 4, fy - sz * 0.14, 6, Math.max(2, sz * 0.28), "#fffbeb");
        }
      }
      // near leg (front)
      SBOX(bx + 8, Y - 92, 38, 50, cHi, cBright, cMain, cDeep);
      R(bx + 14, Y - 86, 5, 14, cDark);
      SBOX(bx + 16 + stride, Y - 48, 19, 36, cHi, cBright, cDark, cDeep);
      SBOX(bx - 4 + stride, gy - 14, 48, 14, cHi, cBright, cMain, cDeep);
      R(bx - 12 + stride, gy - 11, 10, 4, cClaw);
      R(bx - 14 + stride, gy - 6, 12, 4, cClaw);
      R(bx - 8 + stride, gy - 2, 10, 2, cClaw);
      // toe lines, ankle band and a knee scale on the near leg
      R(bx + 12 + stride, gy - 9, 3, 6, cDark);
      R(bx + 26 + stride, gy - 9, 3, 6, cDark);
      R(bx + 16 + stride, Y - 22, 19, 4, cDark);
      R(bx + 17 + stride, Y - 22, 17, 1, cMain);
      R(bx + 22, Y - 66, 4, 3, cSpot);
      R(bx + 23, Y - 67, 2, 1, cSpotHi);
      // small dust puffs kicked up behind the near foot
      if (!b.won) {
        for (let k = 0; k < 3; k++) {
          const ph = (t * 0.45 + k * 0.34) % 1;
          const dx = 58 + Math.round(ph * 24) + k * 3;
          const dy = gy - 3 - Math.round(ph * 8) - (k % 2) * 2;
          R(bx + dx, dy, 4 - k, 2, "rgba(252, 211, 77, 0.5)");
        }
      }
      // fiery damage cracks spread over the body as the boss loses HP
      const crackC = flash ? "#ffffff" : b.won ? "#64748b" : "#ffd166";
      const crackEdge = flash ? "#fde68a" : b.won ? "#334155" : "#7f1d1d";
      const cracks = [
        [8, -146, 0, [[0, 0, 4, 7], [-3, 6, 4, 7], [1, 12, 4, 6], [-2, 17, 3, 5]]],
        [40, -114, 0, [[0, 0, 4, 6], [-3, 5, 4, 6], [0, 10, 4, 6], [-4, 15, 3, 5]]],
        [62, -104, sway, [[0, 0, 4, 6], [3, 5, 4, 6], [0, 10, 4, 5]]],
        [-52, -158, 0, [[0, 0, 4, 6], [-3, 5, 4, 6], [0, 10, 4, 6]]],
        [20, -84, 0, [[0, 0, 4, 6], [4, 5, 4, 6], [1, 10, 4, 6], [4, 15, 3, 5]]]
      ];
      if (!b.won) {
        for (let ci = 0; ci < cracks.length && ci < missing; ci++) {
          const cr = cracks[ci];
          for (let s = 0; s < cr[3].length; s++) {
            const seg = cr[3][s];
            R(bx + cr[0] + seg[0] - 1, Y + cr[1] + cr[2] + seg[1] - 1, seg[2] + 2, seg[3] + 2, crackEdge);
            R(bx + cr[0] + seg[0], Y + cr[1] + cr[2] + seg[1], seg[2], seg[3], crackC);
          }
        }
      }
      r.translate(-56, 0);
      // ── glowing weak core on the belly ──────────────────────────────────────
      r.save();
      r.globalAlpha = 1;
      // metal socket rim around the core
      r.strokeStyle = b.won ? "#64748b" : "#7f1d1d";
      r.lineWidth = 5;
      r.beginPath();
      r.arc(bx, coreY, 20, 0, Math.PI * 2);
      r.stroke();
      r.fillStyle = "#3b0707";
      r.beginPath();
      r.arc(bx, coreY, 17, 0, Math.PI * 2);
      r.fill();
      if (open) {
        // open core: bright, pulsing and marked with an aim ring
        r.globalAlpha = 0.3 + pulse * 0.25;
        r.fillStyle = "#fb923c";
        r.beginPath();
        r.arc(bx, coreY, 26 + pulse * 5, 0, Math.PI * 2);
        r.fill();
        r.globalAlpha = 1;
        r.fillStyle = "#f97316";
        r.beginPath();
        r.arc(bx, coreY, 15 + pulse * 2.5, 0, Math.PI * 2);
        r.fill();
        r.fillStyle = "#fde047";
        r.beginPath();
        r.arc(bx, coreY, 9 + pulse * 1.5, 0, Math.PI * 2);
        r.fill();
        r.fillStyle = "#fffbeb";
        r.beginPath();
        r.arc(bx - 2, coreY - 2, 4, 0, Math.PI * 2);
        r.fill();
        r.strokeStyle = inReach ? "#fffbeb" : "#fde047";
        r.lineWidth = 2;
        r.globalAlpha = 0.75 + pulse * 0.25;
        for (let k = 0; k < 4; k++) {
          const ang = t * 2.2 + k * Math.PI / 2;
          r.beginPath();
          r.arc(bx, coreY, 31, ang, ang + 0.55);
          r.stroke();
        }
      } else if (!b.won) {
        // shielded core: wait for the shield ring to break
        r.globalAlpha = 0.95;
        r.fillStyle = "#7f1d1d";
        r.beginPath();
        r.arc(bx, coreY, 14, 0, Math.PI * 2);
        r.fill();
        r.strokeStyle = "#cbd5e1";
        r.lineWidth = 3;
        r.beginPath();
        r.arc(bx, coreY, 20, 0, Math.PI * 2);
        r.stroke();
        r.strokeStyle = "#f1f5f9";
        r.lineWidth = 2;
        for (let k = 0; k < 4; k++) {
          const ang = t * 2 + k * Math.PI / 2;
          r.beginPath();
          r.arc(bx, coreY, 26, ang, ang + 0.7);
          r.stroke();
        }
      } else {
        // defeated: the core is dark and cold
        r.fillStyle = "#1f2937";
        r.beginPath();
        r.arc(bx, coreY, 13, 0, Math.PI * 2);
        r.fill();
        r.strokeStyle = "#64748b";
        r.lineWidth = 2;
        r.beginPath();
        r.arc(bx, coreY, 19, 0, Math.PI * 2);
        r.stroke();
      }
      if (b.hitFlash > 0) {
        r.globalAlpha = 1;
        r.fillStyle = "#fde047";
        for (let k = 0; k < 5; k++) {
          const ang = k * 1.2566 + b.hitFlash * 9;
          const dist = 30 + (0.35 - b.hitFlash) * 170;
          r.fillRect(bx + Math.cos(ang) * dist - 2, coreY + Math.sin(ang) * dist - 2, 4, 4);
        }
      }
      r.restore();
      // ── fire bombs in flight ────────────────────────────────────────────────
      for (const bm of b.bombs) {
        const tx = typeof bm.tx === "number" ? bm.tx : bm.x;
        const flick = Math.round(Math.sin(t * 20 + bm.x * 0.15) * 2);
        r.save();
        r.globalAlpha = 0.45 + 0.25 * Math.sin(t * 9);
        r.strokeStyle = "#fb923c";
        r.lineWidth = 2;
        r.beginPath();
        r.ellipse(tx, gy - 10, 26, 8, 0, 0, Math.PI * 2);
        r.stroke();
        r.globalAlpha = 0.22;
        r.fillStyle = "#f97316";
        r.beginPath();
        r.ellipse(tx, gy - 10, 12, 4, 0, 0, Math.PI * 2);
        r.fill();
        r.globalAlpha = 0.18;
        r.fillStyle = "#000000";
        r.beginPath();
        r.ellipse(bm.x, gy - 12, 12, 4, 0, 0, Math.PI * 2);
        r.fill();
        r.restore();
        // flame tail (trails behind the fireball, opposite to its flight direction)
        R(bm.x - bm.vx * 0.055 - 5 + flick, bm.y - bm.vy * 0.05 - 4, 15, 10, "#dc2626");
        R(bm.x - bm.vx * 0.038 - 7 - flick, bm.y - bm.vy * 0.034 - 6, 16, 13, "#f97316");
        R(bm.x - bm.vx * 0.02 - 8, bm.y - bm.vy * 0.018 - 8, 17, 17, "#fb923c");
        // fireball body (about the size of the old bomb)
        R(bm.x - 13, bm.y - 10, 22, 22, "#f97316");
        R(bm.x - 10, bm.y - 13, 16, 28, "#f97316");
        R(bm.x - 15, bm.y - 7, 28, 16, "#f97316");
        R(bm.x - 11, bm.y - 11, 20, 22, "#fdba74");
        R(bm.x - 9, bm.y - 9, 18, 18, "#fbbf24");
        R(bm.x - 6, bm.y - 6, 12, 12, "#fde047");
        R(bm.x - 3, bm.y - 3, 7, 7, "#fffbeb");
        // wobbling flame tongues on the sides
        R(bm.x - 18, bm.y - 3 + flick, 5, 7, "#dc2626");
        R(bm.x + 12, bm.y - 6 - flick, 5, 8, "#dc2626");
        R(bm.x - 5, bm.y - 17 - flick, 6, 6, "#f97316");
        // embers
        R(bm.x + 11 + flick, bm.y - 15 - flick, 3, 3, "#fde047");
        R(bm.x - 19 + flick, bm.y + 4, 3, 3, "#fb923c");
        R(bm.x + 5, bm.y + 14 + flick, 3, 3, "#f97316");
        R(bm.x - 8 + flick, bm.y - 18, 2, 2, "#fbbf24");
      }
      r.restore();
      // HP pips above the T-Rex
      const pips = Math.max(1, b.maxHp);
      const pipW = 14;
      const pipGap = 4;
      const totalW = pips * pipW + (pips - 1) * pipGap;
      const px0 = bx - totalW / 2;
      const py0 = Math.max(10, gy - 206);
      r.save();
      r.fillStyle = "rgba(2,6,23,0.85)";
      r.fillRect(px0 - 8, py0 - 6, totalW + 16, 18);
      r.strokeStyle = b.won ? "#64748b" : "#fb923c";
      r.lineWidth = 2;
      r.strokeRect(px0 - 8, py0 - 6, totalW + 16, 18);
      for (let k = 0; k < pips; k++) {
        const full = k < b.hp;
        const x = px0 + k * (pipW + pipGap);
        r.fillStyle = full ? "#fb7185" : "#334155";
        r.fillRect(x, py0, pipW, 6);
        if (full) {
          r.fillStyle = "#fecdd3";
          r.fillRect(x, py0, pipW, 2);
        } else {
          r.fillStyle = "#1e293b";
          r.fillRect(x, py0 + 3, pipW, 3);
        }
      }
      r.restore();
    }
`;
add("v6-boss-trex-draw", OLD_DRAW, NEW_DRAW);

// ---- validate + write ------------------------------------------------------------
for (const p of P) {
  if (p.new.includes("$")) throw new Error("dollar sign in " + p.name);
  if (SRC.split(p.old).length - 1 !== 1) throw new Error("old anchor count != 1 for " + p.name);
  if (p.old === p.new) throw new Error("no change in " + p.name);
}
const out =
  "// v6 patches (generated by build/.px/make_v6.mjs from build/.generated/entry.js).\n" +
  "// Crack the Egg: the T-Rex speeds up with the game speed. Boss Run: giant red angry T-Rex that spits fire bombs.\n" +
  "export const V6_PATCHES = " + JSON.stringify(P, null, 2) + ";\n";
fs.writeFileSync(path.join(root, "build/v6_patches.mjs"), out);
console.log("v6 patches written:", P.length, "patches");
for (const p of P) console.log("  " + p.name + " (" + p.old.length + " -> " + p.new.length + ")");
