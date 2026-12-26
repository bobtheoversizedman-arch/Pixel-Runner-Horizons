// Generates build/v6_patches.mjs from build/.generated/entry.js (208-patch state, after V5).
// Run after: node build/build.mjs (before adding V6 to build/patches.mjs).
// It changes:
//   - Crack the Egg (and Dino Island): the chasing T-Rex speeds up as the game speed ramps up,
//     and its run animation also gets faster with the game speed.
//   - Bee Hive: the chasing queen bee speeds up as the game speed ramps up too (chase speed,
//     HUD speed % and wing animation), the same way the chasing T-Rex does.
//   - Dino Island chase: a bigger, detailed T-Rex that always stays on screen behind the runner
//     (grounded, green -> red by crushed eggs), shown in the world cards too; the chase starts
//     sooner, closer, re-triggers sooner, runs faster with the game speed, and dashing gives a
//     bigger escape burst. The HUD speed % shows the real T-Rex speed.
//   - Boss Run: the boss is a giant red angry T-Rex (pixel art at the game's own pixel size),
//     and it spits fire bombs from its mouth instead of dropping black bombs.
//   - Boss Run fire bomb: the T-Rex rears back, charges fire in its throat, then spits a fireball
//     that arcs onto the runner (curved flame tail, landing reticle, impact blast).
//   - Boss Run reward: the first boss kill pays 5000 coins, every kill after that pays 500.
//   - Dash: a held (auto-repeating) dash key does not dash again and again: one press = one dash.
//     A pending dash buffer is also cleared when the window loses focus or is hidden.
//   - Phone controls: JUMP is on the left and DASH above DUCK on the right by default, so the
//     chasing T-Rex at the bottom left is not hidden behind the DASH button. The button position
//     is chosen in Settings > Controls with four options: JUMP left + DUCK/DASH right (default),
//     DUCK/DASH left + JUMP right, all buttons right, all buttons left. Saved phone options from
//     the old default move to the new default once; a saved choice is kept.
//   - Runner position: the runner stands at one third of the screen width, clear of the bottom
//     corner touch buttons. Virtual Reality (Backwards) mirrors the screen, so there the runner
//     stands one third from the right edge (it also keeps two thirds of the screen to react).
//   - Virtual Reality (Backwards): the day/night cycle runs at the same speed as a normal run,
//     only backwards (before, it was about 34 times faster). Every day (Day 2, Day 1, Day 0, ...)
//     lasts the same 4 units = 2 min 58 s as in every other world (before, Day 2 lasted 44 s).
//   - 2 new Magic Pets: Mochi the Lucky Cat (restores stamina every 8 s) and Blaze the Baby Dragon
//     (invincible for 2.5 s every 25 s), with new 50x50 faces and names in all 5 languages.
//   - The equipped pet is a full-body animal (not a face) that runs behind the runner in every run,
//     drawn on the game pixel grid: 1 sprite pixel = 1 game pixel, the same pixel size as the runner.
//     It stays behind the runner on screen in Virtual Reality (Backwards) too. Pet cards show it too.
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
// Uppercase \uXXXX escape for every non-ASCII char (the base stores some strings in this form).
const escU = (str) => Array.from(str).map((ch) => {
  const cp = ch.codePointAt(0);
  return cp > 127 ? "\\u" + cp.toString(16).toUpperCase().padStart(4, "0") : ch;
}).join("");
// Replace a part of one full source line (the indent must match exactly, e.g. 6 or 8 spaces).
function patchLine(tag, indent, prefix, oldPart, newPart) {
  const ind = " ".repeat(indent);
  const hits = SRC.split("\n").filter((l) => l.startsWith(ind) && !l.startsWith(ind + " ") && l.slice(indent).startsWith(prefix) && l.includes(oldPart));
  if (hits.length !== 1) throw new Error("line anchor != 1 for " + tag + " (" + hits.length + ") prefix: " + prefix);
  const oldLine = hits[0];
  const newLine = oldLine.replace(oldPart, newPart);
  if (oldLine === newLine) throw new Error("no change in " + tag);
  // The leading newline keeps a 6-space line from matching inside a deeper-indented copy.
  add(tag, "\n" + oldLine, "\n" + newLine);
}

// ---- 1. Crack the Egg: the T-Rex speeds up as the game speeds up ------------------
add(
  "v6-dino-trex-speed-ramp",
`    const dinoRatio = getDinoChaseSpeedMult(next.crushedEggs);
    const naturalPx = Math.max(140, ctx.basePlayerSpeedPx * naturalScale * 0.72);
    const runnerLead = (playerRatio - dinoRatio) * naturalPx;`,
`    // The T-Rex speeds up as the game speeds up: its chase speed follows the speed ramp, plus the egg-rage bonus.
    const speedRampBonus = Math.max(0, naturalScale - 1) * 0.24;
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
      b.spitFlash = Math.max(0, (b.spitFlash || 0) - dt);
      if (b.bursts && b.bursts.length > 0) {
        for (let bi = b.bursts.length - 1; bi >= 0; bi--) {
          b.bursts[bi].t += dt;
          if (b.bursts[bi].t >= b.bursts[bi].max) b.bursts.splice(bi, 1);
        }
      }`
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
      }
      for (let i = b.bombs.length - 1; i >= 0; i--) {
        const bm = b.bombs[i];
        bm.vy += 520 * dt;
        bm.x += bm.vx * dt;
        bm.y += bm.vy * dt;
        const floorY = gy - 20;
        if (bm.y >= floorY) {
          bm.y = floorY;
          b.bombs.splice(i, 1);
          this.audio.explosion();
          this.floatingPopups.push({ x: bm.x, y: gy - 30, text: this.prhBossText().boom, life: 0.6, color: "#f97316" });
          if (Math.abs(bm.x - rx) < 28 && this.jumpY < 34 && !this.isDucking && this.invulnTimer <= 0) {
            this.prhBossHurt();
            return;
          }
        } else if (bm.x < -30) {
          b.bombs.splice(i, 1);
        }
      }`,
`      // fire bombs: the T-Rex rears back, charges fire in its throat, then spits one fireball that arcs onto the runner (jump over it or duck).
      if (b.spitWindup > 0) {
        b.spitWindup -= dt;
        if (b.spitWindup <= 0) {
          b.spitWindup = 0;
          // Launch from the front of the mouth (same place the flame jet is drawn).
          const mouthX = b.x - 68;
          const mouthY = gy + Math.sin(b.bob) * 6 - 141;
          const flight = 0.82;
          const grav = 1050;
          const drop = (gy - 16) - mouthY;
          b.spitFlash = 0.3;
          b.bombs.push({ x: mouthX, y: mouthY, vx: (rx - mouthX) / flight, vy: (drop - 0.5 * grav * flight * flight) / flight, g: grav, t: 0, tx: rx });
          this.audio.bossBombThrow();
        }
      } else {
        b.bombTimer -= dt;
        // Only spit on the way out, when the head is clear of the runner: the T-Rex rears back to charge.
        if (b.bombTimer <= 0 && Math.sin(b.hoverPhase) < -0.05 && Math.cos(b.hoverPhase) > 0.2) {
          b.bombTimer = BOSS_BOMB_EVERY / mult;
          b.spitWindup = 0.28;
        }
      }
      for (let i = b.bombs.length - 1; i >= 0; i--) {
        const bm = b.bombs[i];
        const grav = bm.g || 1050;
        bm.vy += grav * dt;
        bm.x += bm.vx * dt;
        bm.y += bm.vy * dt;
        bm.t = (bm.t || 0) + dt;
        const floorY = gy - 16;
        if (bm.y >= floorY) {
          bm.y = floorY;
          b.bombs.splice(i, 1);
          this.audio.explosion();
          b.bursts.push({ x: bm.x, y: floorY, t: 0, max: 0.5 });
          this.floatingPopups.push({ x: bm.x, y: gy - 30, text: this.prhBossText().boom, life: 0.6, color: "#f97316" });
          if (Math.abs(bm.x - rx) < 28 && this.jumpY < 34 && !this.isDucking && this.invulnTimer <= 0) {
            this.prhBossHurt();
            return;
          }
        } else if (bm.x < -30) {
          b.bombs.splice(i, 1);
        }
      }`
);

// ---- 4a. Boss Run: boss state holds the fire bursts and the spit windup ------------
add(
  "v6-boss-state-bursts",
`hoverPhase: 0.4, hitCount: 0, dust: [] };`,
`hoverPhase: 0.4, hitCount: 0, dust: [], bursts: [], spitWindup: 0 };`
);

// ---- 4a2. Boss Run: a core hit stops a spit that is still charging ------------------
add(
  "v6-boss-hit-cancel-windup",
`      b.invuln = 0.85;
      b.hitFlash = 0.35;
      this.invulnTimer = Math.max(this.invulnTimer, 0.9);`,
`      b.invuln = 0.85;
      b.hitFlash = 0.35;
      b.spitWindup = 0;
      this.invulnTimer = Math.max(this.invulnTimer, 0.9);`
);

// ---- 4a3. Boss Run reward: first kill +5000 coins, every kill after +500 ------------
add(
  "v6-boss-kills-storage",
`  var UNLOCKED_MINIGAMES_STORAGE_KEY = "pixel_runner_unlocked_minigames_v1";`,
`  var BOSS_KILLS_STORAGE_KEY = "pixel_runner_boss_kills_v1";
  // How many bosses the player has defeated in Boss Run: the first kill pays 5000 coins, every kill after that pays 500.
  function loadBossKills() {
    try {
      const n = Math.floor(Number(safeStorageGet(BOSS_KILLS_STORAGE_KEY)) || 0);
      return n > 0 ? n : 0;
    } catch {
      return 0;
    }
  }
  function saveBossKills(n) {
    try {
      safeStorageSet(BOSS_KILLS_STORAGE_KEY, String(Math.max(0, Math.floor(n))));
    } catch {
    }
  }
  var UNLOCKED_MINIGAMES_STORAGE_KEY = "pixel_runner_unlocked_minigames_v1";`
);
add(
  "v6-boss-reward-first-kill",
`        b.won = true;
        b.scurryTimer = 0;
        b.bombs.length = 0;
        b.waves.length = 0;
        this.coins += 5000;
        saveCoins(this.coins);
        this.audio.bossDefeated();
        this.audio.stopMusicImmediately();
        this.floatingPopups.push({ x: rx + 60, y: gy - 150, text: this.prhBossText().defeated, life: 3.2, color: "#facc15" });
        // Victory: end the run and show the victory screen (+5000 coins, play again or menu).`,
`        b.won = true;
        b.scurryTimer = 0;
        b.bombs.length = 0;
        b.waves.length = 0;
        b.bursts.length = 0;
        b.spitWindup = 0;
        // First boss kill pays 5000 coins; every kill after that pays 500.
        const bossKillsBefore = loadBossKills();
        const bossReward = bossKillsBefore > 0 ? 500 : 5000;
        saveBossKills(bossKillsBefore + 1);
        this.coins += bossReward;
        saveCoins(this.coins);
        this.audio.bossDefeated();
        this.audio.stopMusicImmediately();
        this.floatingPopups.push({ x: rx + 60, y: gy - 150, text: this.prhBossText().defeated.replace("5000", String(bossReward)), life: 3.2, color: "#facc15" });
        // Victory: end the run and show the victory screen (first kill +5000 coins, every kill after +500, play again or menu).`
);
add(
  "v6-boss-reward-summary",
`          coinsEarned: 5000
        };`,
`          coinsEarned: bossReward
        };`
);
add(
  "v6-boss-reward-summary-message",
`          message: this.prhBossText().defeated,
          tip: this.prhBossText().tip,`,
`          message: this.prhBossText().defeated.replace("5000", String(bossReward)),
          tip: this.prhBossText().tip,`
);

// ---- 4a4. Boss Run: draw the fireball impact blast in front of the runner -----------
add(
  "v6-boss-blast-overlay",
`        this.renderer.drawDisc(ex, ey, Math.round(rad * 0.36), "#fef08a");
      }`,
`        this.renderer.drawDisc(ex, ey, Math.round(rad * 0.36), "#fef08a");
      }
      if (this.boss && this.boss.bursts && this.boss.bursts.length > 0) this.prhDrawBossBlast(this.bCtx);`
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

// ---- 4e. Boss Run reward texts: first kill +5000 coins, every kill after +500 coins ----
{
  // Card descriptions: the card definition (6 spaces) and the i18n copy (8 spaces).
  const desc = [
    ["en", "description: \"Run, dodge and fight the Mega Boss! Jump onto", "win +5000 coins!", "win +5000 coins the first time and +500 coins after that!"],
    ["zh", "description: \"奔跑、闪避，迎战巨型首领！跳起并踩中", "即可获胜并赢得 +5000 金币！", "即可获胜：首次赢得 +5000 金币，之后每次 +500 金币！"],
    ["es", "description: \"¡Corre, esquiva y lucha contra el Mega Jefe! ¡Salta sobre", "para ganar +5000 monedas!", "para ganar +5000 monedas la primera vez y +500 monedas después!"],
    ["fr", "description: \"Cours, esquive et affronte le Méga Boss ! Saute 6 fois sur", "pour gagner +5000 pièces !", "pour gagner +5000 pièces la première fois, puis +500 pièces à chaque victoire !"],
    ["ar", "description: \"اركض وراوغ وحارب الزعيم الضخم! اقفز على قلبه", "لتفوز بـ +5000 عملة!", "لتفوز بـ +5000 عملة في المرة الأولى و+500 عملة في كل مرة بعدها!"],
  ];
  for (const [lang, prefix, a, b] of desc) {
    if (lang === "en") patchLine("v6-boss-reward-desc-card-" + lang, 6, prefix, a, b);
    patchLine("v6-boss-reward-desc-i18n-" + lang, 8, prefix, a, b);
  }
  // Short boss descriptions (bossDesc).
  const bdesc = [
    ["en", "bossDesc: \"Run, dodge and fight the Mega Boss. Jump onto", "win +5000 coins!", "win +5000 coins the first time and +500 coins after that!"],
    ["zh", "bossDesc: \"奔跑、闪避，迎战巨型首领。跳起并踩中", "即可获胜并赢得 +5000 金币！", "即可获胜：首次赢得 +5000 金币，之后每次 +500 金币！"],
    ["es", "bossDesc: \"¡Corre, esquiva y lucha contra el Mega Jefe! ¡Salta sobre", "para ganar +5000 monedas!", "para ganar +5000 monedas la primera vez y +500 monedas después!"],
    ["fr", "bossDesc: \"Cours, esquive et affronte le Méga Boss. Saute 6 fois sur", "pour gagner +5000 pièces !", "pour gagner +5000 pièces la première fois, puis +500 pièces à chaque victoire !"],
    ["ar", "bossDesc: \"اركض وراوغ وحارب الزعيم الضخم. اقفز على قلبه", "لتفوز بـ +5000 عملة!", "لتفوز بـ +5000 عملة في المرة الأولى و+500 عملة في كل مرة بعدها!"],
  ];
  for (const [lang, prefix, a, b] of bdesc) patchLine("v6-boss-reward-bossDesc-" + lang, 6, prefix, a, b);
  // Weather summaries (the base stores these with \uXXXX escapes).
  const weather = [
    ["en", "War-torn sky · Win bonus: +5000 coins, victory music and fireworks. No badges, no daily missions.",
      "War-torn sky · Win bonus: +5000 coins the first win and +500 coins after, plus victory music and fireworks. No badges, no daily missions."],
    ["zh", "战火天空 · 胜利奖励：+5000 金币、胜利音乐和烟花。没有徽章，没有每日任务。",
      "战火天空 · 胜利奖励：首次 +5000 金币，之后 +500 金币，还有胜利音乐和烟花。没有徽章，没有每日任务。"],
    ["es", "Cielo de guerra · Recompensa: +5000 monedas, música de victoria y fuegos artificiales. Sin insignias ni misiones diarias.",
      "Cielo de guerra · Recompensa: +5000 monedas la primera vez y +500 después, música de victoria y fuegos artificiales. Sin insignias ni misiones diarias."],
    ["fr", "Ciel de guerre · Bonus de victoire : +5000 pièces, musique de victoire et feux d’artifice. Sans badges ni missions quotidiennes.",
      "Ciel de guerre · Bonus de victoire : +5000 pièces la première fois, +500 pièces ensuite, musique de victoire et feux d’artifice. Sans badges ni missions quotidiennes."],
    ["ar", "سماء الحرب · مكافأة الفوز: +5000 عملة وموسيقى نصر وألعاب نارية. بلا شارات وبلا مهام يومية.",
      "سماء الحرب · مكافأة الفوز: +5000 عملة في المرة الأولى و+500 عملة بعدها، وموسيقى نصر وألعاب نارية. بلا شارات وبلا مهام يومية."],
  ];
  for (const [lang, a, b] of weather) {
    if (lang === "en") patchLine("v6-boss-reward-weather-card-" + lang, 6, "weatherSummary: \"", escU(a), escU(b));
    patchLine("v6-boss-reward-weather-i18n-" + lang, 8, "weatherSummary: \"", escU(a), escU(b));
  }
  // Tutorial page 7 tip (one JSON line, plain substrings).
  const tips = [
    ["en", "WIN REWARD: +5,000 COINS.", "WIN REWARD: +5,000 COINS THE FIRST TIME, +500 COINS AFTER THAT."],
    ["zh", "胜利奖励：+5,000 金币。", "胜利奖励：首次 +5,000 金币，之后每次 +500 金币。"],
    ["es", "PREMIO: +5,000 MONEDAS.", "PREMIO: +5,000 MONEDAS LA PRIMERA VEZ, +500 DESPUÉS."],
    ["fr", "RÉCOMPENSE : +5 000 PIÈCES.", "RÉCOMPENSE : +5 000 PIÈCES LA PREMIÈRE FOIS, +500 PIÈCES ENSUITE."],
    ["ar", "جائزة الفوز: +5,000 عملة.", "جائزة الفوز: +5,000 عملة في المرة الأولى، و+500 عملة في كل مرة بعدها."],
  ];
  for (const [lang, a, b] of tips) add("v6-boss-reward-tip-" + lang, a, b);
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
      const charge = (b.spitWindup || 0) > 0;
      const maw = sp || charge;
      const heat = charge ? Math.max(0, Math.min(1, 1 - (b.spitWindup || 0) / 0.28)) : 0;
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
      const lift = maw ? 6 : 0;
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
      const jaw = sp ? 16 : charge ? 6 + Math.round(heat * 8) : (Math.floor(t * 2.2) % 2 === 0 ? 4 : 2);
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
      // fire glow in the throat: grows while the boss charges, bursts out while spitting
      if (sp) {
        R(bx - 112, Y - 140, 24, 11, "#fffbeb");
        R(bx - 104, Y - 138, 16, 9, "#fde047");
        R(bx - 96, Y - 136, 12, 7, "#f97316");
      } else if (charge) {
        const th = 3 + Math.round(heat * 8) + Math.floor(t * 24) % 2;
        r.save();
        r.globalAlpha = 0.3 + heat * 0.4;
        r.fillStyle = "#fb923c";
        r.beginPath();
        r.arc(bx - 100, Y - 136, th + 6, 0, Math.PI * 2);
        r.fill();
        r.globalAlpha = 1;
        r.fillStyle = "#f97316";
        r.beginPath();
        r.arc(bx - 100, Y - 136, th + 1, 0, Math.PI * 2);
        r.fill();
        r.fillStyle = "#fde047";
        r.beginPath();
        r.arc(bx - 100, Y - 136, Math.max(1.5, th * 0.66), 0, Math.PI * 2);
        r.fill();
        r.fillStyle = "#fffbeb";
        r.beginPath();
        r.arc(bx - 101, Y - 137, Math.max(1, th * 0.3), 0, Math.PI * 2);
        r.fill();
        r.restore();
        // sparks pulled into the mouth while the boss charges
        for (let k = 0; k < 7; k++) {
          const ph = (t * 1.9 + k / 7) % 1;
          const ang = k * 0.9 + t * 4;
          const rad = (1 - ph) * 34 + 6;
          const sx = bx - 100 + Math.cos(ang) * rad;
          const sy = Y - 136 + Math.sin(ang) * rad * 0.72;
          const ss = ph > 0.7 ? 3 : 2;
          R(sx - ss / 2, sy - ss / 2, ss, ss, ph > 0.55 ? "#fde047" : ph > 0.25 ? "#fb923c" : "#f97316");
        }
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
      const puffs = sp ? 4 : charge ? 3 : mad ? 3 : 2;
      for (let k = 0; k < puffs; k++) {
        const ph = (t * 0.6 + k * 0.37) % 1;
        const px2 = bx - 120 - Math.round(ph * 14) - k * 2;
        const py2 = Y - 166 - Math.round(ph * 16) + (k % 2) * 3;
        R(px2, py2, 3 + Math.round(ph * 2), 3, b.won ? "rgba(203, 213, 225, 0.6)" : "rgba(255, 224, 224, 0.7)");
      }
      // fire breath jet from the open mouth while spitting
      if (sp) {
        const fv = Math.min(1, (b.spitFlash || 0) / 0.3);
        const jetLen = Math.round(3 + fv * 10);
        // white-hot muzzle flash right at the mouth
        if (fv > 0.55) {
          const mr = 6 + Math.round((fv - 0.55) * 34);
          r.save();
          r.globalAlpha = 0.9;
          r.fillStyle = "#f97316";
          r.beginPath();
          r.arc(bx - 122, Y - 140, mr, 0, Math.PI * 2);
          r.fill();
          r.fillStyle = "#fde047";
          r.beginPath();
          r.arc(bx - 122, Y - 140, Math.round(mr * 0.62), 0, Math.PI * 2);
          r.fill();
          r.fillStyle = "#fffbeb";
          r.beginPath();
          r.arc(bx - 122, Y - 140, Math.round(mr * 0.3), 0, Math.PI * 2);
          r.fill();
          r.restore();
        }
        for (let k = 0; k < jetLen; k++) {
          const wob = Math.round(Math.sin(t * 34 + k * 1.7) * (1 + k * 0.25));
          const fx = bx - 122 - k * 6;
          const fy = Y - 140 - Math.round(k * 0.9) + wob;
          const hh = Math.max(5, 20 - k * 1.2);
          R(fx - 6, fy - hh * 0.5, 8, hh, "#dc2626");
          R(fx - 6, fy - hh * 0.4, 8, Math.max(3, hh * 0.8), "#f97316");
          R(fx - 4, fy - hh * 0.24, 6, Math.max(2, hh * 0.5), "#fde047");
          R(fx - 2, fy - hh * 0.1, 4, Math.max(2, hh * 0.26), "#fffbeb");
        }
        // flying embers in front of the jet
        for (let k = 0; k < 5; k++) {
          const ph = (t * 7 + k * 0.21) % 1;
          const ex = bx - 126 - jetLen * 6 - ph * 26;
          const ey = Y - 140 - Math.round(ph * 12) + Math.sin(t * 20 + k * 2.1) * 5;
          R(ex, ey, 2, 2, k % 2 ? "#fde047" : "#fb923c");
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
      // ── fire bombs in flight: a burning comet with a curved flame tail ──────
      for (const bm of b.bombs) {
        const tx = typeof bm.tx === "number" ? bm.tx : bm.x;
        const age = bm.t || 0;
        const grav = bm.g || 1050;
        const flick = Math.round(Math.sin(t * 26 + bm.x * 0.11) * 2);
        // landing reticle on the ground: a pulsing ring that tightens as the hit comes
        const near = Math.max(0, Math.min(1, 1 - (gy - 16 - bm.y) / 150));
        r.save();
        const rr = 34 - near * 10 + Math.round(Math.sin(t * 12) * 2);
        r.globalAlpha = 0.35 + near * 0.5;
        r.strokeStyle = "#fb923c";
        r.lineWidth = 2;
        r.beginPath();
        r.ellipse(tx, gy - 8, rr, Math.round(rr * 0.34), 0, 0, Math.PI * 2);
        r.stroke();
        r.globalAlpha = 0.2 + near * 0.3;
        r.fillStyle = "#f97316";
        r.beginPath();
        r.ellipse(tx, gy - 8, Math.round(rr * 0.5), Math.round(rr * 0.17), 0, 0, Math.PI * 2);
        r.fill();
        r.globalAlpha = 0.55 + near * 0.3;
        r.fillStyle = "#fde047";
        for (let k = 0; k < 4; k++) {
          const ang = t * 2.6 + k * Math.PI / 2;
          r.fillRect(Math.round(tx + Math.cos(ang) * rr - 1), Math.round(gy - 8 + Math.sin(ang) * rr * 0.34 - 1), 2, 2);
        }
        r.restore();
        // ground shadow under the fireball (grows as it comes down)
        r.save();
        r.globalAlpha = 0.12 + near * 0.2;
        r.fillStyle = "#000000";
        r.beginPath();
        r.ellipse(bm.x, gy - 6, 8 + near * 6, 3 + near * 2, 0, 0, Math.PI * 2);
        r.fill();
        r.restore();
        // curved flame tail: ghost puffs along the path the fireball just flew
        for (let j = 9; j >= 1; j--) {
          const tau = j * 0.036;
          if (age < tau) continue;
          const px = bm.x - bm.vx * tau;
          const py = bm.y - bm.vy * tau + 0.5 * grav * tau * tau;
          const wob = (j + Math.floor(t * 22)) % 2 ? 1 : -1;
          const s = Math.max(3, 15 - j * 1.4);
          const hx = Math.round(px - s / 2 + wob);
          const hy = Math.round(py - s / 2);
          R(hx, hy, s, s, j >= 8 ? "#991b1b" : j >= 5 ? "#dc2626" : j >= 3 ? "#f97316" : "#fbbf24");
          if (j <= 6) R(hx + 2, hy + 2, Math.max(2, s - 5), Math.max(2, s - 5), j <= 3 ? "#fde047" : "#fbbf24");
          if (j <= 2) R(hx + 3, hy + 3, Math.max(1, s - 7), Math.max(1, s - 7), "#fffbeb");
        }
        // floating embers left behind the fireball
        for (let k = 0; k < 4; k++) {
          const ph = (age * 1.4 + k * 0.27) % 1;
          const ex = bm.x - bm.vx * ph * 0.3 + Math.sin(age * 9 + k * 2.3) * (4 + ph * 10);
          const ey = bm.y - bm.vy * ph * 0.22 + ph * 18 + k * 2;
          R(ex + 6, ey, 2, 2, k % 2 ? "#fde047" : "#fb923c");
        }
        // fireball body: dark red rim, orange, amber, yellow and a white-hot centre
        const oct = (cx, cy, hw, hh, col) => {
          R(cx - hw + 2, cy - hh, hw * 2 - 4, hh * 2, col);
          R(cx - hw, cy - hh + 2, hw * 2, hh * 2 - 4, col);
        };
        const bx2 = Math.round(bm.x), by2 = Math.round(bm.y);
        r.save();
        r.globalAlpha = 0.22 + 0.08 * Math.sin(t * 20);
        r.fillStyle = "#fb923c";
        r.beginPath();
        r.arc(bx2, by2, 19 + Math.round(Math.sin(t * 18)), 0, Math.PI * 2);
        r.fill();
        r.restore();
        oct(bx2, by2, 14, 13, "#b91c1c");
        oct(bx2, by2, 12, 11, "#ea580c");
        oct(bx2, by2, 10, 9, "#f97316");
        oct(bx2, by2, 8, 7, "#fbbf24");
        oct(bx2, by2, 5, 4, "#fde047");
        R(bx2 - 2, by2 - 2, 4, 3, "#fffbeb");
        // white-hot fleck that swirls inside the ball (gives it a rolling look)
        const sw = t * 10;
        R(bx2 + Math.cos(sw) * 5 - 1, by2 + Math.sin(sw) * 4 - 1, 3, 3, "#fffbeb");
        // flame tongues whipping off the sides and the top
        R(bx2 - 20, by2 - 2 + flick, 6, 5, "#dc2626");
        R(bx2 + 14, by2 - 3 - flick, 6, 5, "#dc2626");
        R(bx2 - 5 + flick, by2 - 19, 7, 6, "#ea580c");
        R(bx2 - 3 + flick, by2 - 21, 4, 4, "#fbbf24");
        R(bx2 - 15 + flick, by2 + 12, 5, 5, "#f97316");
        R(bx2 + 10 - flick, by2 + 11, 5, 5, "#f97316");
        // bright sparks
        R(bx2 + 13 + flick, by2 - 15 - flick, 3, 3, "#fde047");
        R(bx2 - 21 + flick, by2 + 5, 3, 3, "#fb923c");
        R(bx2 + 3, by2 + 17 + flick, 3, 3, "#f97316");
        R(bx2 - 9 + flick, by2 - 18, 2, 2, "#fbbf24");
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
    prhDrawBossBlast(ctx) {
      // Impact blast of a landed fire bomb: drawn after the runner so the flash covers the runner.
      const b = this.boss;
      if (!b || !b.bursts || b.bursts.length === 0) return;
      const r = ctx || this.bCtx;
      if (!r) return;
      const gy = this.groundY;
      const R = (x, y, w, h, c) => {
        r.fillStyle = c;
        r.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
      };
      r.save();
      for (const bu of b.bursts) {
        const k = Math.max(0, Math.min(1, bu.t / bu.max));
        const x = Math.round(bu.x);
        const baseY = gy - 14;
        const tau = bu.t;
        // scorch mark on the ground, fading out
        r.save();
        r.globalAlpha = 0.5 * (1 - k);
        r.fillStyle = "#1c1917";
        r.beginPath();
        r.ellipse(x, gy - 3, 22 + k * 18, 5 + k * 2, 0, 0, Math.PI * 2);
        r.fill();
        r.restore();
        // ground shock ring racing out
        if (k < 0.8) {
          const gr = k / 0.8;
          r.save();
          r.globalAlpha = (1 - gr) * 0.9;
          r.strokeStyle = "#fbbf24";
          r.lineWidth = 3;
          r.beginPath();
          r.ellipse(x, gy - 5, 18 + gr * 46, 5 + gr * 10, 0, 0, Math.PI * 2);
          r.stroke();
          r.restore();
        }
        // fireball flash and fire burst
        if (k < 0.56) {
          const f = k / 0.56;
          const rad = 15 + f * 27;
          const fy = baseY - 6 - f * 12;
          r.save();
          r.globalAlpha = (1 - f) * 0.95;
          r.fillStyle = "#dc2626";
          r.beginPath();
          r.arc(x, fy, rad + 7, 0, Math.PI * 2);
          r.fill();
          r.fillStyle = "#f97316";
          r.beginPath();
          r.arc(x, fy, rad, 0, Math.PI * 2);
          r.fill();
          r.fillStyle = "#fde047";
          r.beginPath();
          r.arc(x, fy, rad * 0.64, 0, Math.PI * 2);
          r.fill();
          r.fillStyle = "#fffbeb";
          r.beginPath();
          r.arc(x, fy - 1, rad * 0.34, 0, Math.PI * 2);
          r.fill();
          r.restore();
        }
        // white-hot starburst at the first instant of the hit
        if (k < 0.2) {
          const sb = 1 - k / 0.2;
          const len = Math.round(20 + sb * 34);
          r.save();
          r.globalAlpha = sb;
          R(x - 3, baseY - 8 - len, 6, len * 2, "#fde047");
          R(x - len, baseY - 12, len * 2, 6, "#fde047");
          R(x - 2, baseY - 8 - len + 8, 4, len * 2 - 16, "#fffbeb");
          R(x - len + 10, baseY - 11, len * 2 - 20, 4, "#fffbeb");
          r.restore();
        }
        // flame tongues thrown out in a fan, then turning into grey smoke
        for (let i = 0; i < 11; i++) {
          if (k >= 0.86) continue;
          const fk = 1 - Math.pow(1 - Math.min(1, k * 1.3), 2);
          const ang = Math.PI + (i + 0.5) * (Math.PI / 11);
          const spd = 96 + (i % 3) * 34;
          const px = x + Math.cos(ang) * spd * fk;
          const py = Math.min(gy - 3, baseY - 4 + Math.sin(ang) * spd * fk + 90 * fk * fk);
          const sz = Math.max(3, Math.round(11 - fk * 6));
          r.save();
          r.globalAlpha = k < 0.66 ? 1 : Math.max(0, (0.86 - k) / 0.2) * 0.8;
          const col = k < 0.16 ? "#fef08a" : k < 0.32 ? "#fde047" : k < 0.48 ? "#fb923c" : k < 0.62 ? "#ea580c" : k < 0.74 ? "#b91c1c" : "#64748b";
          R(px - sz / 2, py - sz / 2, sz, sz, col);
          if (k < 0.32) R(px - sz / 2 + 1, py - sz / 2 + 1, Math.max(1, sz - 3), Math.max(1, sz - 3), "#fffbeb");
          r.restore();
        }
        // sparks that shoot out and fall back down
        if (k < 0.92) {
          for (let i = 0; i < 10; i++) {
            const dir = i % 2 === 0 ? 1 : -1;
            const vx = dir * (48 + i * 13);
            const vy = -(110 + (i % 4) * 30);
            const px = x + vx * tau;
            const py = baseY - 6 + vy * tau + 300 * tau * tau;
            r.save();
            r.globalAlpha = Math.max(0, 1 - k * 1.05);
            R(px, py, 3, 3, i % 3 === 0 ? "#fffbeb" : i % 3 === 1 ? "#fde047" : "#fb923c");
            r.restore();
          }
        }
      }
      r.restore();
    }
`;
add("v6-boss-trex-draw", OLD_DRAW, NEW_DRAW);

// ---- Dino Island chase: visible, grounded, detailed T-Rex ---------------------------
const OLD_CHASER = between(
  "  function drawChasingDinosaur(r, runnerX, groundY, jumpY, chaseState, phase) {\n",
  "\n  // src/game/biomes/farm.ts\n",
  "drawChasingDinosaur"
);
const NEW_CHASER = `  function drawChasingDinosaur(r, runnerX, groundY, jumpY, chaseState, phase) {
    if (!chaseState || !chaseState.active) return;
    const gy = groundY;
    const eggs = Math.max(0, chaseState.crushedEggs || 0);
    const dist = Math.max(0, chaseState.distancePx || 0);
    const frac = Math.max(0, Math.min(1, dist / DINO_CHASE_ESCAPE_DIST_PX));
    const gap = 8 + Math.round(frac * 48);
    const sx = Math.round(runnerX - gap);
    const enraged = eggs > 0;
    const close = frac < 0.2;
    const stride = Math.sin(phase * 6);
    const liftA = stride > 0 ? 0 : 6;
    const liftB = stride > 0 ? 6 : 0;
    const bounce = Math.abs(Math.round(stride * 2));
    const by = gy - bounce;
    const tb = Math.round(Math.sin(phase * 2.6) * 2);
    const look = Math.max(0, Math.min(1, (jumpY || 0) / 56));
    const hy = by - Math.round(look * 6);
    const chomp = Math.floor(phase * 2.2) % 2;
    const jaw = close ? 5 + chomp * 7 : 1 + chomp * 2;
    const cDeep = eggs === 0 ? "#14532d" : eggs === 1 ? "#365314" : eggs === 2 ? "#7c2d12" : "#7f1d1d";
    const cDark = eggs === 0 ? "#166534" : eggs === 1 ? "#3f6212" : eggs === 2 ? "#9a3412" : "#991b1b";
    const cMain = eggs === 0 ? "#15803d" : eggs === 1 ? "#4d7c0f" : eggs === 2 ? "#c2410c" : "#b91c1c";
    const cHi = eggs === 0 ? "#22c55e" : eggs === 1 ? "#65a30d" : eggs === 2 ? "#ea580c" : "#dc2626";
    const cBelly = eggs === 0 ? "#bef264" : eggs === 1 ? "#ecfccb" : eggs === 2 ? "#fed7aa" : "#fecaca";
    const cBellySh = eggs === 0 ? "#4d7c0f" : eggs === 1 ? "#4d7c0f" : eggs === 2 ? "#c2410c" : "#b91c1c";
    const cSpike = eggs === 0 ? "#4ade80" : eggs === 1 ? "#a3e635" : eggs === 2 ? "#fdba74" : "#facc15";
    const cEye = eggs === 0 ? "#fde047" : eggs === 1 ? "#fde047" : eggs === 2 ? "#fb923c" : "#f87171";
    const cPupil = "#0f172a";
    const cTooth = "#fff7ed";
    const cMouth = "#450a0a";
    const cClaw = "#f8fafc";
    // dust kicked up behind the running feet
    for (let i = 0; i < 3; i++) {
      const dk = (phase * 1.3 + i * 0.33) % 1;
      const dxp = sx - 72 - Math.round(dk * 24);
      const dyp = gy - 4 - Math.round(dk * 8);
      r.drawDisc(dxp, dyp, 2 + dk * 2, "rgba(214, 197, 160, " + (0.5 * (1 - dk)).toFixed(2) + ")");
    }
    r.drawContactShadow(sx - 36, gy, 48, 0, null, 0.4);
    // tail: three segments that rise and sway to the left
    r.fillShadedBox(sx - 102 + tb, by - 54 + tb, 15, 8, cHi, cMain, cDark, cDeep);
    r.fillShadedBox(sx - 92 + tb, by - 50 + Math.round(tb * 0.5), 16, 11, cHi, cMain, cDark, cDeep);
    r.fillShadedBox(sx - 80, by - 46, 17, 14, cHi, cMain, cDark, cDeep);
    // far leg (darker, behind the body)
    r.fillShadedBox(sx - 58, by - 38, 15, 18, cMain, cDark, cDeep);
    r.fillShadedBox(sx - 53, by - 22, 8, gy - 6 - liftB - (by - 22), cMain, cDark, cDeep);
    r.fillShadedBox(sx - 59, gy - 6 - liftB, 17, 6, cMain, cDark, cDeep);
    r.rect(sx - 44, gy - 5 - liftB, 3, 2, cClaw);
    r.rect(sx - 46, gy - 2 - liftB, 3, 2, cClaw);
    // torso + shoulder hump
    r.fillShadedBox(sx - 66, by - 60, 42, 32, cHi, cMain, cDark, cDeep);
    r.fillShadedBox(sx - 52, by - 68, 28, 10, cHi, cMain, cDark, cDeep);
    // dorsal spines along the hump
    for (let i = 0; i < 5; i++) {
      r.rect(sx - 50 + i * 5, by - 71, 3, 3, cSpike);
      r.rect(sx - 49 + i * 5, by - 73, 1, 2, cSpike);
    }
    // dark stripes on the back
    r.rect(sx - 60, by - 58, 4, 12, cDark);
    r.rect(sx - 49, by - 66, 4, 10, cDark);
    r.rect(sx - 39, by - 66, 4, 9, cDark);
    // belly plates
    r.rect(sx - 42, by - 56, 16, 18, cBelly);
    r.hline(sx - 40, sx - 28, by - 51, cBellySh);
    r.hline(sx - 40, sx - 28, by - 45, cBellySh);
    // near leg (in front of the body)
    r.fillShadedBox(sx - 42, by - 40, 15, 20, cHi, cMain, cDark, cDeep);
    r.fillShadedBox(sx - 37, by - 22, 9, gy - 6 - liftA - (by - 22), cHi, cMain, cDark, cDeep);
    r.fillShadedBox(sx - 44, gy - 6 - liftA, 19, 6, cHi, cMain, cDark, cDeep);
    r.rect(sx - 26, gy - 5 - liftA, 3, 2, cClaw);
    r.rect(sx - 29, gy - 2 - liftA, 3, 2, cClaw);
    // tiny arm
    r.rect(sx - 34, by - 56, 4, 9, cMain);
    r.rect(sx - 34, by - 50, 9, 4, cMain);
    r.rect(sx - 34, by - 56, 4, 1, cHi);
    r.rect(sx - 25, by - 50, 2, 1, cClaw);
    r.rect(sx - 26, by - 47, 2, 1, cClaw);
    // neck
    r.fillShadedBox(sx - 40, hy - 88, 18, 34, cHi, cMain, cDark, cDeep);
    // skull
    r.fillShadedBox(sx - 32, hy - 94, 32, 22, cHi, cMain, cDark, cDeep);
    // crest ridges on top of the skull
    r.rect(sx - 28, hy - 97, 4, 3, cSpike);
    r.rect(sx - 20, hy - 96, 4, 2, cSpike);
    // angry brow (low at the front)
    r.rect(sx - 29, hy - 91, 8, 3, cDeep);
    r.rect(sx - 22, hy - 90, 6, 3, cDeep);
    r.rect(sx - 17, hy - 88, 5, 2, cDeep);
    // eye socket, eye, slit pupil, glint, lower lid
    r.rect(sx - 26, hy - 89, 9, 8, cDeep);
    r.rect(sx - 25, hy - 87, 7, 5, cEye);
    r.rect(sx - 22, hy - 87, 2, 5, cPupil);
    r.px(sx - 24, hy - 87, "#ffffff");
    r.hline(sx - 25, sx - 19, hy - 82, cDark);
    // nostril and snout scales
    r.rect(sx - 5, hy - 85, 2, 2, cDeep);
    r.px(sx - 9, hy - 88, cMain);
    r.px(sx - 12, hy - 79, cMain);
    // mouth interior, tongue
    r.rect(sx - 24, hy - 72, 24, 3 + jaw, cMouth);
    if (jaw >= 4) r.rect(sx - 18, hy - 70 + Math.round(jaw * 0.6), 11, 3, "#f87171");
    // upper teeth (hang down) and front fang
    for (let i = 0; i < 4; i++) r.rect(sx - 23 + i * 5, hy - 73, 3, 4, cTooth);
    r.rect(sx - 4, hy - 73, 3, 6, cTooth);
    // lower jaw and lower teeth (point up)
    r.fillShadedBox(sx - 26, hy - 70 + jaw, 24, 7, cHi, cMain, cDark, cDeep);
    for (let i = 0; i < 3; i++) r.rect(sx - 21 + i * 6, hy - 74 + jaw, 3, 4, cTooth);
    r.rect(sx - 29, hy - 74, 5, 4, cDeep);
    // steam puffs from the nostril once the T-Rex is enraged
    if (enraged) {
      for (let i = 0; i < 2; i++) {
        const sk = (phase * 1.5 + i * 0.5) % 1;
        r.drawDisc(sx - 6 - Math.round(sk * 7), hy - 90 - Math.round(sk * 12), 2 + sk * 2, "rgba(226, 232, 240, " + (0.55 * (1 - sk)).toFixed(2) + ")");
      }
    }
    // anger mark over the eye when two or more eggs are crushed
    if (eggs >= 2) {
      const av = eggs >= 3 ? "#ef4444" : "#fb923c";
      r.px(sx - 15, hy - 98, av);
      r.px(sx - 12, hy - 97, av);
      r.px(sx - 17, hy - 96, av);
    }
  }
`;
add("v6-dino-chaser-draw", OLD_CHASER, NEW_CHASER);

// ---- Dino Island chase: harder, closer, sooner, and dashing really helps ------------
add(
  "v6-dino-chase-trigger",
`      if (next.cooldownSec <= 0 && ctx.score >= 8 || ctx.forceActive) {
        next.active = true;
        next.distancePx = ctx.forceActive ? 160 : 148;
        next.roarFlashTimer = 0.85;`,
`      if (next.cooldownSec <= 0 && (ctx.forceActive || ctx.score >= 8)) {
        next.active = true;
        next.distancePx = ctx.forceActive ? 150 : 126;
        next.roarFlashTimer = 0.85;`
);
add(
  "v6-dino-chase-dash-escape",
`    const playerRatio = ctx.isDashing ? 1.55 : Math.max(0.5, effectivePlayerScale / naturalScale);`,
`    const playerRatio = ctx.isDashing ? 1.75 : Math.max(0.5, effectivePlayerScale / naturalScale);`
);
add(
  "v6-dino-chase-retrigger",
`      next.active = false;
      next.cooldownSec = 14;
      next.distancePx = 150;`,
`      next.active = false;
      next.cooldownSec = ctx.forceActive ? 4 : 8;
      next.distancePx = 150;`
);
add(
  "v6-dino-chase-first-cooldown-a",
`      this.mountainRockfallSeq = 1;
      this.dinoChase = createInitialDinoChaseState(4.5);`,
`      this.mountainRockfallSeq = 1;
      this.dinoChase = createInitialDinoChaseState(3);`
);
add(
  "v6-dino-chase-first-cooldown-b",
`      this.mountainRockfallTimer = 4.2 + Math.random() * 3;
      this.dinoChase = createInitialDinoChaseState(4.5);`,
`      this.mountainRockfallTimer = 4.2 + Math.random() * 3;
      this.dinoChase = createInitialDinoChaseState(3);`
);
add(
  "v6-dino-chase-first-cooldown-c",
`      this.iceCavernIcicleCooldown = nextBiome === "iceCavern" ? 7.5 + Math.random() * 4 : 9;
      this.dinoChase = createInitialDinoChaseState(4.5);`,
`      this.iceCavernIcicleCooldown = nextBiome === "iceCavern" ? 7.5 + Math.random() * 4 : 9;
      this.dinoChase = createInitialDinoChaseState(3);`
);
add(
  "v6-dino-chase-hud-speed",
`      const dinoChaseSpeedPct = Math.round(getDinoChaseSpeedMult(this.dinoChase.crushedEggs) * 100);`,
`      const dinoHudDiff = computeBiomeDifficultyConfig(effBiome, this.score);
      const dinoHudNatural = this.speed * dinoHudDiff.baseSpeedMult * (1 + Math.min(this.score / dinoHudDiff.scoreRampDivisor, dinoHudDiff.maxScoreSpeedBonus));
      const dinoChaseSpeedPct = Math.round((getDinoChaseSpeedMult(this.dinoChase.crushedEggs) + Math.max(0, dinoHudNatural - 1) * 0.24) * 100);`
);

// ---- Dino Island world card + Crack the Egg card: the chase is shown there too ------
add(
  "v6-dino-world-card-chase",
`      case "dinoIsland": {
        drawDinoIslandBackground(r, gY, cycle, totalCycle, scroll, animT, clearW);
        drawDinoEgg(r, makeObs("dinoEgg", 176, 24, 26, 0), gY, animT);
        drawDinoEgg(r, makeObs("dinoEgg", 468, 26, 28, 1), gY, animT);
        break;
      }`,
`      case "dinoIsland": {
        drawDinoIslandBackground(r, gY, cycle, totalCycle, scroll, animT, clearW);
        drawDinoEgg(r, makeObs("dinoEgg", 176, 24, 26, 0), gY, animT);
        drawDinoEgg(r, makeObs("dinoEgg", 468, 26, 28, 1), gY, animT);
        drawChasingDinosaur(r, 330, gY, 0, { ...createInitialDinoChaseState(0), active: true, distancePx: 112, crushedEggs: 1 }, animT * 2);
        drawWorldStyleRunner(r, 330, 0, 3, { shirtIdx: 2 });
        break;
      }`
);
add(
  "v6-crack-egg-card-stand",
`      drawChasingDinosaur(
        r,
        268,
        gY,
        0,
        {
          ...createInitialDinoChaseState(0),
          active: true,
          distancePx: 98,
          crushedEggs: 2
        },
        phase
      );
      drawWorldStyleRunner(r, 278, 22, 3, { isAirborne: true, shirtIdx: 2 });`,
`      drawChasingDinosaur(
        r,
        276,
        gY,
        0,
        {
          ...createInitialDinoChaseState(0),
          active: true,
          distancePx: 112,
          crushedEggs: 2
        },
        phase
      );
      drawWorldStyleRunner(r, 276, 0, 3, { shirtIdx: 2 });`
);

// ---- Card runners: normal stride (9 was 20x the game value and drew a long leg line) --
add(
  "v6-card-runner-stride",
`      frameIdx,
      strideWidth: 9,
      shieldActive: false,`,
`      frameIdx,
      strideWidth: 0.42,
      shieldActive: false,`
);

// ---- Dash timer must tick down again: the old engine-frame-methods patch dropped this line, so one dash lasted forever --
add(
  "v6-dash-timer-decrement",
`    updateGame(dt) {
      if (this.mainMenuOpen || this.paused || this.gameOver) return;
      this.prhTickPetsAndBoss(dt);
      if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);`,
`    updateGame(dt) {
      if (this.mainMenuOpen || this.paused || this.gameOver) return;
      if (this.dashTimer > 0) this.dashTimer = Math.max(0, this.dashTimer - dt);
      this.prhTickPetsAndBoss(dt);
      if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);`
);

// ---- Bee Hive: the chasing queen bee speeds up as the game speed ramps up ---------
add(
  "v6-bee-chase-speed-ramp",
`    const naturalScale = Math.max(0.25, ctx.naturalSpeedScale ?? ctx.baseSpeedMult);
    const speedRatio = Math.max(0.5, ctx.currentSpeedScale / naturalScale);
    const beeRatio = getBeeChaseSpeedMult(next.hits);`,
`    const naturalScale = Math.max(0.25, ctx.naturalSpeedScale ?? ctx.baseSpeedMult);
    const speedRatio = Math.max(0.5, ctx.currentSpeedScale / naturalScale);
    // The chasing bee speeds up as the game speed ramp goes up (the same ramp the chasing T-Rex uses).
    const speedRampBonus = Math.max(0, naturalScale / Math.max(0.25, ctx.baseSpeedMult) - 1) * 0.24;
    const beeRatio = getBeeChaseSpeedMult(next.hits) + speedRampBonus;`
);
add(
  "v6-bee-chase-hud-speed",
`      const beeChaseSpeedPct = Math.round(getBeeChaseSpeedMult(this.beeChase.hits) * 100);`,
`      const beeHudRampBonus = Math.max(0, dinoHudNatural / Math.max(0.25, dinoHudDiff.baseSpeedMult) - 1) * 0.24;
      const beeChaseSpeedPct = Math.round((getBeeChaseSpeedMult(this.beeChase.hits) + beeHudRampBonus) * 100);`
);
add(
  "v6-bee-chase-run-animation",
`      if (this.beeChase.active && this.beeChase.hits > 0) {
        drawChasingSwarmBee(this.renderer, effRunnerX, this.groundY, this.jumpY, this.beeChase, visualPhase);
      }`,
`      if (this.beeChase.active && this.beeChase.hits > 0) {
        drawChasingSwarmBee(this.renderer, effRunnerX, this.groundY, this.jumpY, this.beeChase, visualPhase * (1 + Math.max(0, Math.min(1.2, (this.lastSpeedScale || 1) - 1)) * 0.9));
      }`
);

// ---- Dash: one press = one dash; holding the key (browser key repeat) must not dash again --
add(
  "v6-dash-key-repeat",
`        } else if (boundAction === "dash") {
          e.preventDefault();
          engine.triggerDash();`,
`        } else if (boundAction === "dash") {
          e.preventDefault();
          // One press = one dash. A held key makes the browser send repeated keydown events
          // (e.repeat); those must not start or buffer another dash.
          if (!e.repeat) {
            engine.triggerDash();
          }`
);
add(
  "v6-dash-buffer-clear-on-blur",
`    clearHeldInputs() {
      this.jumpHeld = false;
      if (this.isDucking) {`,
`    clearHeldInputs() {
      this.jumpHeld = false;
      this.dashBufferTimer = 0;
      if (this.isDucking) {`
);

// ---- Phone controls: 4 button positions (Settings > Controls) --------------------------------
// "jump-left": JUMP bottom-left, DASH above DUCK bottom-right (default; the chasing T-Rex is at
// the bottom left). "dash-left": DASH above DUCK bottom-left, JUMP bottom-right. "all-right":
// DASH/DUCK column and JUMP together on the right. "all-left": the same on the left.
add(
  "v6-phone-hands-default",
`  var DEFAULT_MOBILE_CONTROL_PREFS = {
    deviceMode: "auto",
    touchMode: "both",
    buttonSize: "medium",
    swapHands: false
  };`,
`  var DEFAULT_MOBILE_CONTROL_PREFS = {
    deviceMode: "auto",
    touchMode: "both",
    buttonSize: "medium",
    // Touch button positions on a phone: "jump-left" (JUMP bottom-left, DASH above DUCK bottom-right),
    // "dash-left" (DASH above DUCK bottom-left, JUMP bottom-right), "all-right" (every button on the
    // right side), "all-left" (every button on the left side). swapHands stays true for "jump-left".
    buttonLayout: "jump-left",
    swapHands: true
  };`
);
add(
  "v6-phone-hands-migrate",
`      const parsed = JSON.parse(raw);
      return {
        deviceMode: parsed.deviceMode === "auto" || parsed.deviceMode === "phone" || parsed.deviceMode === "pc" ? parsed.deviceMode : "auto",
        touchMode: parsed.touchMode === "buttons" || parsed.touchMode === "swipes" || parsed.touchMode === "both" ? parsed.touchMode : "both",
        buttonSize: parsed.buttonSize === "compact" || parsed.buttonSize === "large" || parsed.buttonSize === "medium" ? parsed.buttonSize : "medium",
        swapHands: Boolean(parsed.swapHands)
      };
    } catch {
      return { ...DEFAULT_MOBILE_CONTROL_PREFS };
    }
  }
  function saveMobileControlPrefs(prefs) {
    safeStorageSet(MOBILE_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  }`,
`      const parsed = JSON.parse(raw);
      // Touch button positions: jump-left (default), dash-left, all-right, all-left.
      // Old saves only have swapHands. A saved "dash-left" choice (swapHands false, saved after the
      // prhHands2 marker) stays; anything older moves to the new default (jump-left) once.
      const layout = parsed.buttonLayout === "jump-left" || parsed.buttonLayout === "dash-left" || parsed.buttonLayout === "all-right" || parsed.buttonLayout === "all-left" ? parsed.buttonLayout : parsed.prhHands2 === true && parsed.swapHands === false ? "dash-left" : "jump-left";
      return {
        deviceMode: parsed.deviceMode === "auto" || parsed.deviceMode === "phone" || parsed.deviceMode === "pc" ? parsed.deviceMode : "auto",
        touchMode: parsed.touchMode === "buttons" || parsed.touchMode === "swipes" || parsed.touchMode === "both" ? parsed.touchMode : "both",
        buttonSize: parsed.buttonSize === "compact" || parsed.buttonSize === "large" || parsed.buttonSize === "medium" ? parsed.buttonSize : "medium",
        buttonLayout: layout,
        // Kept for anything that still reads it: true = JUMP on the left ("jump-left").
        swapHands: layout === "jump-left"
      };
    } catch {
      return { ...DEFAULT_MOBILE_CONTROL_PREFS };
    }
  }
  function saveMobileControlPrefs(prefs) {
    // prhHands2 marks a save made after the JUMP-left default: an older build that reads this save
    // keeps swapHands as the player's own choice instead of moving it to the default again.
    safeStorageSet(MOBILE_PREFS_STORAGE_KEY, JSON.stringify({ ...prefs, prhHands2: true }));
  }`
);
add(
  "v6-phone-layout-attr",
`                    "data-swap-hands": mobilePrefs.swapHands ? "true" : "false",
                    "data-button-size": mobilePrefs.buttonSize,`,
`                    "data-swap-hands": mobilePrefs.swapHands ? "true" : "false",
                    "data-button-layout": mobilePrefs.buttonLayout,
                    "data-button-size": mobilePrefs.buttonSize,`
);
add(
  "v6-phone-layout-options",
`                                              { swap: false, id: "standard", label: ui.phoneHandsStandard },
                                              { swap: true, id: "swapped", label: ui.phoneHandsSwapped }
                                            ].map((opt) => {
                                              const active = mobilePrefs.swapHands === opt.swap;`,
`                                              { id: "jump-left", label: ui.phoneHandsSwapped },
                                              { id: "dash-left", label: ui.phoneHandsStandard },
                                              { id: "all-right", label: ui.phoneHandsAllRight },
                                              { id: "all-left", label: ui.phoneHandsAllLeft }
                                            ].map((opt) => {
                                              const active = mobilePrefs.buttonLayout === opt.id;`
);
add(
  "v6-phone-layout-option-click",
`                                                      const next = { ...prev, swapHands: opt.swap };`,
`                                                      const next = { ...prev, buttonLayout: opt.id, swapHands: opt.id === "jump-left" };`
);
// Labels for the button position card: title "BUTTON POSITION" plus two more options, in all languages.
// Old label text and the existing Standard/Swapped lines are taken from the base source so they stay exact.
let handsLangIdx = 0;
for (const [oldLabel, label, allRight, allLeft] of [
  ["HAND SIDE", "BUTTON POSITION", "ALL BUTTONS RIGHT", "ALL BUTTONS LEFT"],
  ["\\u5DE6\\u53F3\\u624B\\u5E03\\u5C40", "\u6309\u94AE\u4F4D\u7F6E", "\u5168\u90E8\u6309\u94AE\u5728\u53F3", "\u5168\u90E8\u6309\u94AE\u5728\u5DE6"],
  ["LADO DE MANOS", "POSICI\u00D3N DE BOTONES", "TODOS LOS BOTONES A LA DERECHA", "TODOS LOS BOTONES A LA IZQUIERDA"],
  ["C\\xD4T\\xC9 DES MAINS", "POSITION DES BOUTONS", "TOUS LES BOUTONS \u00C0 DROITE", "TOUS LES BOUTONS \u00C0 GAUCHE"],
  ["\\u062A\\u0648\\u0632\\u064A\\u0639 \\u0627\\u0644\\u064A\\u062F\\u064A\\u0646", "\u0645\u0648\u0636\u0639 \u0627\u0644\u0623\u0632\u0631\u0627\u0631", "\u0643\u0644 \u0627\u0644\u0623\u0632\u0631\u0627\u0631 \u0639\u0644\u0649 \u0627\u0644\u064A\u0645\u064A\u0646", "\u0643\u0644 \u0627\u0644\u0623\u0632\u0631\u0627\u0631 \u0639\u0644\u0649 \u0627\u0644\u064A\u0633\u0627\u0631"],
]) {
  const start = '      phoneSwapHandsLabel: "' + oldLabel + '",';
  if (SRC.split(start).length - 1 !== 1) throw new Error("i18n phone label anchor != 1: " + oldLabel);
  const at = SRC.indexOf(start);
  const endAt = SRC.indexOf("\n      phoneButtonSizeLabel:", at);
  const oldBlock = SRC.slice(at, endAt);
  const lines = oldBlock.split("\n");
  if (lines.length !== 3 || !lines[1].includes("phoneHandsStandard:") || !lines[2].includes("phoneHandsSwapped:")) throw new Error("i18n phone block shape: " + oldLabel);
  const newBlock = [
    '      phoneSwapHandsLabel: "' + escU(label) + '",',
    lines[1],
    lines[2],
    '      phoneHandsAllRight: "' + escU(allRight) + '",',
    '      phoneHandsAllLeft: "' + escU(allLeft) + '",',
  ].join("\n");
  add("v6-phone-layout-i18n-" + (++handsLangIdx), "\n" + oldBlock, "\n" + newBlock);
}

// ---- Runner at one third of the screen width ------------------------------------------------
add(
  "v6-runner-one-third",
`    const runnerX = Math.max(76, Math.min(148, Math.round(gridW * 0.16)));`,
`    // The runner stands one third of the way across the screen, clear of the bottom corner touch buttons.
    // Virtual Reality (Backwards) mirrors the screen, so there the runner appears one third from the right.
    const runnerX = Math.round(gridW / 3);`
);

// ---- Virtual Reality (Backwards): same day/night cycle speed as a normal run ------------------
add(
  "v6-vr-backwards-day-speed",
`  function getDayUnitsPerSecond(mode) {
    const base = mode === "vrBackwards" ? 0.095 * DAY_UNITS_PER_DAY : 0.045 / DAY_UNITS_PER_DAY;
    return base * DAY_SPEED_MULT * (mode === "vrBackwards" ? -1 : 1);
  }`,
`  function getDayUnitsPerSecond(mode) {
    // Virtual Reality (Backwards) runs the day/night clock at the same speed as a normal run, only backwards.
    const base = 0.045 / DAY_UNITS_PER_DAY;
    return base * DAY_SPEED_MULT * (mode === "vrBackwards" ? -1 : 1);
  }`
);

// ---- Virtual Reality (Backwards): every day lasts as long as in every other world ------------------
// The clock speed is the same as a normal run (see above). Before, the day number dropped after 1 unit
// (Day 2 lasted only 44 s), because the clock starts at Day 2 DUSK. Now the day number drops when the
// reversed light cycle wraps back to DAY (DAY -> MORNING -> NIGHT -> DUSK in reverse), so Day 2, Day 1,
// Day 0 and every later day each last 4 units = 2 min 58 s, the same as in every other world.
add(
  "v6-vr-backwards-day-length",
`  function computeDayCycleState(totalCycleProgress) {
    const raw = Number(totalCycleProgress);
    const safeTotal = Math.max(-DAY_UNITS_SAFE_LIMIT, Math.min(DAY_UNITS_SAFE_LIMIT, Number.isFinite(raw) ? raw : 0));
    const cycleProgress = (safeTotal % DAY_PHASE_COUNT + DAY_PHASE_COUNT) % DAY_PHASE_COUNT;
    const phaseIndex = Math.floor(cycleProgress) % DAY_PHASE_COUNT;
    const names = ["DAY", "DUSK", "NIGHT", "MORNING"];
    const dayNumber = Math.floor(safeTotal / DAY_UNITS_PER_DAY) + 1;`,
`  function computeDayCycleState(totalCycleProgress, mode = "normal") {
    const raw = Number(totalCycleProgress);
    const safeTotal = Math.max(-DAY_UNITS_SAFE_LIMIT, Math.min(DAY_UNITS_SAFE_LIMIT, Number.isFinite(raw) ? raw : 0));
    const cycleProgress = (safeTotal % DAY_PHASE_COUNT + DAY_PHASE_COUNT) % DAY_PHASE_COUNT;
    const phaseIndex = Math.floor(cycleProgress) % DAY_PHASE_COUNT;
    const names = ["DAY", "DUSK", "NIGHT", "MORNING"];
    // Virtual Reality (Backwards): count down from the start of Day 2 and drop the day number when
    // the light cycle wraps back to DAY. Every day then lasts 4 units (2 min 58 s), like every
    // other world. Before, Day 2 lasted only 1 unit (44 s).
    const dayNumber = mode === "vrBackwards"
      ? VR_BACKWARDS_START_DAY - Math.floor((getDayClockStartUnits(mode) - safeTotal) / DAY_UNITS_PER_DAY)
      : Math.floor(safeTotal / DAY_UNITS_PER_DAY) + 1;`
);
add(
  "v6-vr-backwards-day-length-init",
`      const dayState = computeDayCycleState(this.elapsedDayUnits);
      this.dayNumber = dayState.dayNumber;`,
`      const dayState = computeDayCycleState(this.elapsedDayUnits, mode);
      this.dayNumber = dayState.dayNumber;`
);
add(
  "v6-vr-backwards-day-length-advance",
`      return computeDayCycleState(nextUnits);
    }
    getActiveTrailId() {`,
`      return computeDayCycleState(nextUnits, mode);
    }
    getActiveTrailId() {`
);

// ---- 2 new Magic Pets: Mochi the Lucky Cat (stamina) and Blaze the Baby Dragon (dragon-fire guard) ---
const NEW_PET_FACES = {
  mochi: {
    name: "pet_mochi",
    cols: ["#9d174d", "#f9a8d4", "#111827", "#fde047", "#ffffff"],
    art: `
.........................
....oo.............oo....
...oOOo...........oOOo...
...oOOOo.........oOOOo...
..oOOyOOo.......oOOyOOo..
..oOOyyOOoooooooOOyyOOo..
..oOOOOOOOOOOOOOOOOOOOo..
.oOOOOOOOOOOOOOOOOOOOOOo.
.oOOOOOOOOOOOOOOOOOOOOOo.
.oOOOkyykOOOOOOOkyykOOOo.
.oOOOkyykOOOOOOOkyykOOOo.
.oOOOkkkkOOOOOOOkkkkOOOo.
.oOOOkkkkOOOOOOOkkkkOOOo.
.oOOOOOOOOOOOOOOOOOOOOOo.
.oOOOOOOwwwwwwwwwOOOOOOo.
.oOOOOOwwwwwwwwwwwOOOOOo.
.oOOOOOwwwwkkkwwwwOOOOOo.
.oOOOOOwwkwwwwwkwwOOOOOo.
.oOOOOOwwwkkwkkwwwOOOOOo.
.oOOOOOOwwwwwwwwwOOOOOOo.
..ooOOOOOwwwwwwwOOOOOoo..
...ooooOOOOOOOOOOOoooo...
......oooOOOOOOOooo......
..........oyyyo..........
...........ooo...........
`
  },
  blaze: {
    name: "pet_blaze",
    cols: ["#7f1d1d", "#ef4444", "#111827", "#fbbf24", "#fef3c7"],
    art: `
.........................
....yy.............yy....
...oyyo...........oyyo...
..ooyyyo.........oyyyoo..
..oOOOOOoo.....ooOOOOOo..
..oOOOOOOoooooooOOOOOOo..
..oOOOOOOOOOOOOOOOOOOOo..
.oOOOOOOOOOOOOOOOOOOOOOo.
.oOOOOOOOOOOOOOOOOOOOOOo.
.oOOOkyykOOOOOOOkyykOOOo.
.oOOOkyykOOOOOOOkyykOOOo.
.oOOOkkkkOOOOOOOkkkkOOOo.
.oOOOkkkkOOOOOOOkkkkOOOo.
.oOOOOOOOOOOOOOOOOOOOOOo.
.oOOOOOOwwwwwwwwwOOOOOOo.
.oOOOOOwwwwwwwwwwwOOOOOo.
.oOOOOOwwwkkwkkwwwOOOOOo.
.oOOOOOwwwwwwwwwwwOOOOOo.
.oOOOOOwwwkwkwkwwwOOOOOo.
.oOOOOOOwwwwwwwwwOOOOOOo.
..ooOOOOOwwwwwwwOOOOOoo..
...ooooOOOOOOOOOOOoooo...
.....oooOOOOOOOOOooo.....
.......oooOOOOOooo.......
.........ooooooo.........
`
  }
};
function petFace50(face) {
  const rows = face.art.trim().split("\n").map((r) => r.trim());
  if (rows.length !== 25 || rows.some((r) => r.length !== 25)) throw new Error("pet face is not 25x25: " + face.name);
  const out = [];
  for (const r of rows) {
    const wide = Array.from(r).map((ch) => ch + ch).join("");
    out.push(wide, wide);
  }
  return out;
}
const mochiFaceJson = JSON.stringify({ n: NEW_PET_FACES.mochi.name, s: 50, p: "oOkyw", c: NEW_PET_FACES.mochi.cols, r: petFace50(NEW_PET_FACES.mochi) });
const blazeFaceJson = JSON.stringify({ n: NEW_PET_FACES.blaze.name, s: 50, p: "oOkyw", c: NEW_PET_FACES.blaze.cols, r: petFace50(NEW_PET_FACES.blaze) });
add(
  "v6-pet-new-faces",
`  var prhPixelCache = new Map();`,
`  // New Magic Pets: 50x50 faces for Mochi the Lucky Cat and Blaze the Baby Dragon.
  PRH_PIXEL_EMOJI["U+1f431"] = ${mochiFaceJson};
  PRH_PIXEL_EMOJI["U+1f409"] = ${blazeFaceJson};
  var prhPixelCache = new Map();`
);
add(
  "v6-pet-new-data",
`    { id: "nova", nameKey: "petNova", descKey: "petNovaDesc", longDescKey: "petNovaLong", rank: "S", rankKey: "petRankS", cost: 20000, accent: "#c084fc", icon: "\\u{1F54E}", face: 0x1F54E, kind: "nova", interval: 24, color: "#e879f9" }
  ];`,
`    { id: "nova", nameKey: "petNova", descKey: "petNovaDesc", longDescKey: "petNovaLong", rank: "S", rankKey: "petRankS", cost: 20000, accent: "#c084fc", icon: "\\u{1F54E}", face: 0x1F54E, kind: "nova", interval: 24, color: "#e879f9" },
    { id: "mochi", nameKey: "petMochi", descKey: "petMochiDesc", longDescKey: "petMochiLong", rank: "B", rankKey: "petRankB", cost: 7500, accent: "#f9a8d4", icon: "\\u{1F431}", face: 0x1F431, kind: "stamina", interval: 8, power: 20, color: "#4ade80" },
    { id: "blaze", nameKey: "petBlaze", descKey: "petBlazeDesc", longDescKey: "petBlazeLong", rank: "S", rankKey: "petRankS", cost: 18000, accent: "#fb7185", icon: "\\u{1F409}", face: 0x1F409, kind: "guard", interval: 25, power: 2.5, color: "#fb7185" }
  ];`
);
add(
  "v6-pet-new-timers-constructor",
`      this.prhPetTimers = { coin: 3, magnet: 6, water: 5, nova: 10, shield: 16 };
      this.prhEventNow = getWeeklyEvent();`,
`      this.prhPetTimers = { coin: 3, magnet: 6, water: 5, nova: 10, shield: 16, stamina: 4, guard: 8 };
      this.prhEventNow = getWeeklyEvent();`
);
add(
  "v6-pet-new-timers-reset",
`
      this.prhPetTimers = { coin: 3, magnet: 5, water: 4, nova: 8, shield: 14 };
      this.prhEventNow = getWeeklyEvent();`,
`
      this.prhPetTimers = { coin: 3, magnet: 5, water: 4, nova: 8, shield: 14, stamina: 4, guard: 8 };
      this.prhEventNow = getWeeklyEvent();`
);
add(
  "v6-pet-new-timers-tick",
`      this.prhPetTimers = this.prhPetTimers || { coin: 3, magnet: 5, water: 4, nova: 8, shield: 14 };`,
`      this.prhPetTimers = this.prhPetTimers || { coin: 3, magnet: 5, water: 4, nova: 8, shield: 14, stamina: 4, guard: 8 };`
);
add(
  "v6-pet-new-powers",
`            this.floatingPopups.push({ x: rx + 90, y: this.groundY - 70, text: "+FILLED!", life: 0.9, color: "#fb923c" });
          }
        }
      }
      // Boss Run`,
`            this.floatingPopups.push({ x: rx + 90, y: this.groundY - 70, text: "+FILLED!", life: 0.9, color: "#fb923c" });
          }
        }
      } else if (petOn && pet.kind === "stamina") {
        // Mochi the Lucky Cat: tops up stamina every few seconds.
        this.prhPetTimers.stamina -= dt;
        if (this.prhPetTimers.stamina <= 0) {
          this.prhPetTimers.stamina = pet.interval;
          const gainSt = pet.power || 20;
          const beforeSt = this.stamina;
          this.stamina = Math.min(this.maxStamina, this.stamina + gainSt);
          const gotSt = Math.round(this.stamina - beforeSt);
          this.floatingPopups.push({
            x: this.getEffectiveRunnerX(),
            y: this.groundY - Math.round(this.jumpY) - 52,
            text: gotSt > 0 ? "+" + gotSt + " STAMINA" : "STAMINA FULL",
            life: gotSt > 0 ? 1.1 : 0.8,
            color: "#4ade80"
          });
        }
      } else if (petOn && pet.kind === "guard") {
        // Blaze the Baby Dragon: dragon fire makes you invincible for a moment.
        this.prhPetTimers.guard -= dt;
        if (this.prhPetTimers.guard <= 0) {
          this.prhPetTimers.guard = pet.interval;
          this.invulnTimer = Math.max(this.invulnTimer, pet.power || 2.5);
          this.floatingPopups.push({
            x: this.getEffectiveRunnerX(),
            y: this.groundY - Math.round(this.jumpY) - 52,
            text: "INVINCIBLE!",
            life: 1.2,
            color: "#fb7185"
          });
        }
      }
      // Boss Run`
);

// Names, short descriptions and full descriptions for the 2 new pets in all 5 languages.
function addAfterLine(tag, linePrefix, mustInclude, extraLines) {
  const hits = SRC.split("\n").filter((l) => l.startsWith(linePrefix) && l.includes(mustInclude));
  if (hits.length !== 1) throw new Error("line anchor != 1 for " + tag + " (" + hits.length + ") mustInclude: " + mustInclude);
  const oldLine = hits[0];
  add(tag, "\n" + oldLine + "\n", "\n" + oldLine + "\n" + extraLines.map((l) => l + "\n").join(""));
}
const NEW_PET_I18N = [
  {
    tag: "en",
    descAnchor: 'petNovaDesc: "SPAWNS A HEART EVERY 30',
    longAnchor: 'petNovaLong: "Every 30 seconds it drops a heart',
    name: ["MOCHI THE LUCKY CAT", "BLAZE THE BABY DRAGON"],
    desc: ["RESTORES +20 STAMINA EVERY 8 SECONDS", "INVINCIBLE FOR 2.5 SECONDS EVERY 25 SECONDS"],
    long: [
      "Every 8 seconds it tops up your stamina by +20, so you can jump and dash more.",
      "Every 25 seconds it wraps you in dragon fire for 2.5 seconds. You cannot lose hearts while it burns."
    ]
  },
  {
    tag: "zh",
    descAnchor: 'petNovaDesc: "\\u6bcf 30 \\u79d2\\u751f\\u6210',
    longAnchor: 'petNovaLong: "\\u6bcf30\\u79d2',
    name: ["幸运猫 MOCHI", "幼龙 BLAZE"],
    desc: ["每 8 秒恢复 20 点体力", "每 25 秒无敌 2.5 秒"],
    long: ["每8秒恢复20点体力，让你能多跳、多冲刺。", "每25秒用龙火包裹你2.5秒。龙火燃烧时你不会失去爱心。"]
  },
  {
    tag: "es",
    descAnchor: 'petNovaDesc: "GENERA 1 CORAZ',
    longAnchor: 'petNovaLong: "Cada 30 segundos suelta un coraz',
    name: ["MOCHI EL GATO DE LA SUERTE", "BLAZE EL BEBÉ DRAGÓN"],
    desc: ["RECUPERA +20 DE AGUANTE CADA 8 SEGUNDOS", "INVENCIBLE 2.5 S CADA 25 S"],
    long: ["Cada 8 segundos te recarga +20 de aguante para saltar y embestir más.", "Cada 25 segundos te envuelve en fuego de dragón durante 2.5 segundos. Mientras arde, no pierdes corazones."]
  },
  {
    tag: "fr",
    descAnchor: 'petNovaDesc: "FAIT APPARA',
    longAnchor: 'petNovaLong: "Toutes les 30 secondes, il d',
    name: ["MOCHI LE CHAT PORTE-BONHEUR", "BLAZE LE BÉBÉ DRAGON"],
    desc: ["REND +20 D’ENDURANCE TOUTES LES 8 SECONDES", "INVINCIBLE 2.5 S TOUTES LES 25 S"],
    long: ["Toutes les 8 secondes, il te rend +20 d’endurance pour sauter et foncer davantage.", "Toutes les 25 secondes, il t’enveloppe de feu de dragon pendant 2.5 secondes. Tant qu’il brûle, tu ne perds pas de cœurs."]
  },
  {
    tag: "ar",
    descAnchor: 'petNovaDesc: "\\u062a\\u0646\\u062a\\u062c',
    longAnchor: 'petNovaLong: "\\u0643\\u0644 30',
    name: ["موتشي القط المحظوظ", "بليز التنين الصغير"],
    desc: ["يستعيد 20 من التحمّل كل 8 ثوانٍ", "لا تُقهر لمدة 2.5 ثانية كل 25 ثانية"],
    long: ["كل 8 ثوانٍ يزيد تحمّلك بمقدار 20، لتقفز وتندفع أكثر.", "كل 25 ثانية يحيطك بنار التنين لمدة 2.5 ثوانٍ. أثناء اشتعالها لا تفقد أي قلب."]
  }
];
for (const lang of NEW_PET_I18N) {
  addAfterLine("v6-pet-new-i18n-" + lang.tag + "-short", "      petNovaDesc: ", lang.descAnchor, [
    '      petMochi: "' + escU(lang.name[0]) + '",',
    '      petBlaze: "' + escU(lang.name[1]) + '",',
    '      petMochiDesc: "' + escU(lang.desc[0]) + '",',
    '      petBlazeDesc: "' + escU(lang.desc[1]) + '",'
  ]);
  addAfterLine("v6-pet-new-i18n-" + lang.tag + "-long", "      petNovaLong: ", lang.longAnchor, [
    '      petMochiLong: "' + escU(lang.long[0]) + '",',
    '      petBlazeLong: "' + escU(lang.long[1]) + '",'
  ]);
}

// ---- The equipped pet is a full-body animal that runs behind the runner, at the runner's pixel size ---
// Each pet is a detailed side-view animal sprite (head, body, legs, tail, wings) drawn on the game's own
// pixel grid: one sprite pixel = one game pixel, the same pixel size as the runner. Four run frames make a
// full cycle (stretch, gather, stretch on the other side, gather again). No dark outline: the shapes get
// depth from soft shading colours only (light top, dark underside, dark far legs). The pet always runs behind the runner (left of the runner in the
// buffer). Virtual Reality (Backwards) draws the buffer mirrored on screen, so there the pet appears on
// the right of the runner, still behind it. The pet cards show the same full-body sprite.
const PET_SPRITES_JSON = '{"lumi":{"p":"kdbslwen","c":["#3b1305","#b45309","#f59e0b","#78350f","#fbbf24","#fff7ed","#111827","#1f2937"],"f":[["..................................","........................s.....bs..","....wbbbbb..............bdbbbbdb..","...wwwlbbbb.............lllllbbd..","...wwwllbbbb..........lllllllllbb.","..blwlllllbbb.........blllllllbbb.","..bllllllllbb.........bbbbbbwebbb.","..bblllblllbbllllll...bbbbbbeebbb.","..bbbbbbdlllllllllllllbbbbbbbwwwnn","..bbbbbdddlbllllllllbbbbbbbwwwwwnk","..bbddddddbbbbbbbbbbbbbbbbwwwwwww.","..bddddddbbbbbbbbbbbbbwwwbbwwlkkk.","...bdddddbbbbbbbbbbbbbwwww........","....bdddbbbbbbwwwwwwblwwww........","..........ddddddddwwwbwww.........","..........dddddddddwwwlbd.........",".........bd..dddwwwwws..bd........","........bd...ds.....ds..bd........",".......bd....ds.....ds...bd.......","......bd.....ds.....ds...bd.......",".....bd......ds.....ds....bd......","....ssd.....sss....sss...ssd......"],["..................................","........................s.....bs..","........................bdbbbbdb..",".....wbbbbb.............lllllbbd..","....wwwlbbbb..........lllllllllbb.","....wwwllbbbb.........blllllllbbb.","...blwlllllbbb........bbbbbbwebbb.","...bllllllllbllllll...bbbbbbeebbb.","...bblllblllllllllllllbbbbbbbwwwnn","...bbbbbbdlbllllllllbbbbbbbwwwwwnk","...bbbbbddbbbbbbbbbbbbbbbbwwwwwww.","...bbddddbbbbbbbbbbbbbwwwbbwwlkkk.","...bdddddbbbbbbbbbbbbbwwww........","....bddddbbbbbwwwwwwblwwww........",".....bdddbddddddddwwwbwww.........","..........dddddddddwwwlb..........","...........bddddwwwww.bd..........","............bdds......bds.........","............bd.ds.....bdds........",".............bdds....bd.ds........",".............bd.ds...bd..ds.......","............ssdsss..ssd.sss......."],["..................................","........................s.....bs..",".....wbbbbb.............bdbbbbdb..","....wwwlbbbb............lllllbbd..","....wwwllbbbb.........lllllllllbb.","...blwlllllbbb........blllllllbbb.","...bllllllllbb........bbbbbbwebbb.","...bblllblllbllllll...bbbbbbeebbb.","...bbbbbbdllllllllllllbbbbbbbwwwnn","...bbbbbdddbllllllllbbbbbbbwwwwwnk","...bbdddddbbbbbbbbbbbbbbbbwwwwwww.","...bdddddbbbbbbbbbbbbbwwwbbwwlkkk.","....bddddbbbbbbbbbbbbbwwww........",".....bdddbbbbbwwwwwwblwwww........","..........ddddddddwwwbwww.........","..........dddddddddwwwlb..........","............bdddwwwww.bds.........","............dbd......bd.ds........","............dsbd.....bd..ds.......","...........ds.bd....bd....ds......","...........ds..bd...bd.....ds.....","..........sss.ssd..ssd....sss....."],["..................................","........................s.....bs..","....wbbbbb..............bdbbbbdb..","...wwwlbbbb.............lllllbbd..","...wwwllbbbb..........lllllllllbb.","..blwlllllbbb.........blllllllbbb.","..bllllllllbb.........bbbbbbwebbb.","..bblllblllbbllllll...bbbbbbeebbb.","..bbbbbbdlllllllllllllbbbbbbbwwwnn","..bbbbbdddlbllllllllbbbbbbbwwwwwnk","..bbddddddbbbbbbbbbbbbbbbbwwwwwww.","..bddddddbbbbbbbbbbbbbwwwbbwwlkkk.","...bdddddbbbbbbbbbbbbbwwww........","....bdddbbbbbbwwwwwwblwwww........","..........ddddddddwwwbwww.........","..........dddddddddwwwlbd.........","..........bd.dddwwwwwdsbd.........","........dsbd.........ds.bd........",".......ds.bd.........ds.bd........",".....ds..bd..........ds..bd.......","....ds...bd..........ds..bd.......","...sss..ssd.........sss.ssd......."]]},"sparki":{"p":"kdbwlyoe","c":["#0c4a6e","#0369a1","#38bdf8","#ffffff","#bae6fd","#fde047","#f59e0b","#0f172a"],"f":[["......................","...ld....wl...........","...ddd....ll.bbb......","....dld...llllllbb....","..d.dbb....llllweb....","..dddbbb...bbbbeeb....",".dddddbbdllbbbbbbbyy..",".dlddbbllllbbbbbbboo..","..ddddbbbbbbbbbbb.....",".....dbbbbbbbbbb......","..blbbbbbbwwwwwb......","...b..bddddwwwwb......","......ddddddwww.......",".......ddddwww........","..........yo..........",".........y..o.........","........y....o........",".......ooo..ooo......."],["......................",".........wl...........","..........ll.bbb......","..........llllllbb....","...........llllweb....","...........bbbbeeb....","..dddd...llbbbbbbbyy..","..ldblbllllbbbbbbboo..",".ddddbbbbbbbbbbbb.....","..dddbbbbbbbbbbb......","..ddddbbbbwwwwwb......","....b.bddddwwwwb......","......ddddddwww.......",".......ddddwww........","..........o.y.........","..........o.y.........",".........o..y.........","........oooooo........"],["......................",".........wl...........","..........ll.bbb......","..........llllllbb....","...........llllweb....","...........bbbbeeb....","..dd.....llbbbbbbbyy..","..dldd.llllbbbbbbboo..","...dddbbbbbbbbbbb.....",".....dbbbbbbbbbb......","...blbbbbbwwwwwb......","....b.bddddwwwwb......","....ddddddddwww.......","..l..ddddddwww........","...ddd....o.y.........",".........o...y........","........o.....y.......",".......ooo...ooo......"],["......................",".........wl...........","..........ll.bbb......","..........llllllbb....","...........llllweb....","...........bbbbeeb....",".dd......llbbbbbbbyy..",".dldd..llllbbbbbbboo..","..ddddbbbbbbbbbbb.....","...ddbbbbbbbbbbb......","..bldlbbbbwwwwwb......","..dd..bddddwwwwb......","......ddddddwww.......",".......ddddwww........","...........y..........","...........yo.........","..........y..o........",".........oooooo......."]]},"ripple":{"p":"kdsblwen","c":["#083344","#0e7490","#0891b2","#22d3ee","#a5f3fc","#ecfeff","#0f172a","#164e63"],"f":[["......................b.....","................bbb.bbbb....","................bdsssssb....",".................bssssweb...","............bbbbbbbbbbeebb..","........bbsssssssbbbbbbwwnn.",".......bbbbbbbbbbbbbbbwwwww.","......bbbbbbbbbbbbwwbbwwwk..","......bbbbbbbbbbbwwwwbb.k.k.","....ddbbbbbwwwwwwwwwwb.sss..","..bbdddddddddddwwwwww.......",".bsbbbdddddddddwwwwwbd......",".bbbb..bd.dd.....dd.bd......","......bd..dd.....dd..bd.....","....bd....dd....dd...bd.....","...ddd...ddd...ddd..ddd....."],["......................b.....","................bbb.bbbb....","................bdsssssb....",".................bssssweb...","............bbbbbbbbbbeebb..","........bbsssssssbbbbbbwwnn.",".......bbbbbbbbbbbbbbbwwwww.","......bbbbbbbbbbbbwwbbwwwk..","......bbbbbbbbbbbwwwwbb.k.k.",".....dbbbbbwwwwwwwwwwb.sss..","...bbddddddddddwwwwww.......","..bsbbbddddddddwwwwwbd......","..bbbb...bddd.....dbd.......","..........bddd....bdd.......","..........bd.dd..bd.dd......",".........dddddd.dddddd......"],["......................b.....","................bbb.bbbb....","................bdsssssb....",".................bssssweb...","............bbbbbbbbbbeebb..","........bbsssssssbbbbbbwwnn.",".......bbbbbbbbbbbbbbbwwwww.","......bbbbbbbbbbbbwwbbwwwk..","......bbbbbbbbbbbwwwwbb.k.k.","......bbbbbwwwwwwwwwwb.sss..",".....ddddddddddwwwwww.......","...bbddddddddddwwwwwbd......","..bsbbb...bd......bdd.......","..bbbb....dbd....bd..dd.....",".........dd.bd..bd....dd....","........dddddd.ddd...ddd...."],["......................b.....","................bbb.bbbb....","................bdsssssb....",".................bssssweb...","............bbbbbbbbbbeebb..","........bbsssssssbbbbbbwwnn.",".......bbbbbbbbbbbbbbbwwwww.","......bbbbbbbbbbbbwwbbwwwk..","......bbbbbbbbbbbwwwwbb.k.k.","....ddbbbbbwwwwwwwwwwb.sss..","..bbdddddddddddwwwwww.......",".bsbbbdddddddddwwwwwbd......",".bbbb...bd.......dd.bd......",".....dd.bd.......dd.bd......","..dd...bd........dd.bd......",".ddd..ddd.......dddddd......"]]},"bruno":{"p":"kdsblwen","c":["#431407","#9a3412","#c2410c","#fb923c","#fdba74","#fef3c7","#111827","#1f2937"],"f":[["..............................","..............................",".........................bb...","..................bbbb..bbbb..","..................bddb..bddb..","..................bdbbbbbbbb..",".........bbbbbbbbbbbsssssbbb..",".......bssssssssbbbbbbbbbweb..",".....bbbbsssssbbbbbbbbbbbeebb.","..bbbbbbbbbbbbbbbbbbbbbbbwwwnn",".bbbbbbbbbbbbbbbbbbbbbbbwwwwnn",".ddbbbbbbbbbbbbbbbbbbbbbwwwwww",".ddbbbbbbbbbbbbbbbbbbbbbwwwkkk","...bbbbbbbbbbbbbbbbwbbbbbbk...","....bbbbbbbbbbbbbbbwwwb.......",".....bbbddddddddddbwww........","......bdddddddddddddbbd.......","........dddddddddddds.bd......",".......bd..ds......ds.bd......",".......bd..ds......ds..bd.....","......bd...ds......ds...bd....",".....bd....ds......ds...bd....","....bd.....ds......ds....bd...","...ddd....dds.....dds...ddd..."],["..............................","..............................",".........................bb...","..................bbbb..bbbb..","..................bddb..bddb..","..................bdbbbbbbbb..",".........bbbbbbbbbbbsssssbbb..",".......bssssssssbbbbbbbbbweb..",".....bbbbsssssbbbbbbbbbbbeebb.","..bbbbbbbbbbbbbbbbbbbbbbbwwwnn",".bbbbbbbbbbbbbbbbbbbbbbbwwwwnn",".ddbbbbbbbbbbbbbbbbbbbbbwwwwww",".ddbbbbbbbbbbbbbbbbbbbbbwwwkkk","...bbbbbbbbbbbbbbbbwbbbbbbk...","....bbbbbbbbbbbbbbbwwwb.......",".....bbbddddddddddbwww........","......bdddddddddddddbbd.......","........ddddddddddd.dbd.......","..........bdds.......bd.......","..........bd.ds......bds......","..........bd..ds....bdds......","...........bd.ds....bd.ds.....","...........bd..ds...bd..ds....","..........ddd.dds..ddd.dds...."],["..............................","..............................",".........................bb...","..................bbbb..bbbb..","..................bddb..bddb..","..................bdbbbbbbbb..",".........bbbbbbbbbbbsssssbbb..",".......bssssssssbbbbbbbbbweb..",".....bbbbsssssbbbbbbbbbbbeebb.","..bbbbbbbbbbbbbbbbbbbbbbbwwwnn",".bbbbbbbbbbbbbbbbbbbbbbbwwwwnn",".ddbbbbbbbbbbbbbbbbbbbbbwwwwww",".ddbbbbbbbbbbbbbbbbbbbbbwwwkkk","...bbbbbbbbbbbbbbbbwbbbbbbk...","....bbbbbbbbbbbbbbbwwwb.......",".....bbbddddddddddbwww........","......bdddddddddddddbbd.......","........ddddddddddd.dbd.......","..........bds.......bds.......","...........bd.......bd.ds.....","..........dsbd......bd..ds....","..........dsbd.....bd....ds...","..........ds.bd....bd.....ds..",".........ddsddd...ddd....dds.."],["..............................","..............................",".........................bb...","..................bbbb..bbbb..","..................bddb..bddb..","..................bdbbbbbbbb..",".........bbbbbbbbbbbsssssbbb..",".......bssssssssbbbbbbbbbweb..",".....bbbbsssssbbbbbbbbbbbeebb.","..bbbbbbbbbbbbbbbbbbbbbbbwwwnn",".bbbbbbbbbbbbbbbbbbbbbbbwwwwnn",".ddbbbbbbbbbbbbbbbbbbbbbwwwwww",".ddbbbbbbbbbbbbbbbbbbbbbwwwkkk","...bbbbbbbbbbbbbbbbwbbbbbbk...","....bbbbbbbbbbbbbbbwwwb.......",".....bbbddddddddddbwww........","......bdddddddddddddbbd.......","........dddddddddddds.bd......","........bd.........ds.bd......",".......dbd..........ds.bd.....","......dsbd..........ds.bd.....","....ds.bd...........ds..bd....","...ds..bd...........ds..bd....","..dds.ddd..........dds.ddd...."]]},"nova":{"p":"kdblwyoe","c":["#3b0764","#6b21a8","#c084fc","#e9d5ff","#ffffff","#fde68a","#f59e0b","#1e1b4b"],"f":[[".............yy...............","...dy.........yyyy............","....dd.........yyyyy..........","....ddd......yoooyyyylb.......",".d..ddlb.......yooooyllbb.....","..dddddbb.........bobwebbb....","..dddddbbd........bbbeebyy....","...dddddbb........bbbbbboooo..",".ddddddbbbb.......bbbbbboo....","...dddddbbbb......bbbbbbb.....",".....ddddbbb.llllbbbbbb.......","........dddlllllbbbb..........","...........bbbbbbblll.........","..........bbbbbbbblllb........","..........bbbbbbbblllb........","..........bbbbbbbblllb........",".yybbbbb.ddddddddblllb........",".yybbbbbbdddddddddllb.........","........bbdddddddbbb..........","...........dddbbbby...........",".....ddddddddd.o..y...........",".yydddddddd.bb.o...y..........",".yydd.....bbbb.o....y.........","........bbbb..o......y........",".....yybbb....o.......y.......",".....yyb.....ooo.....ooo......"],[".............yy...............","..............yyyy............","...............yyyyy..........",".............yoooyyyylb.......","...............yooooyllbb.....","..................bobwebbb....","..................bbbeebyy....","..................bbbbbboooo..","...d..............bbbbbboo....","..ydddld..........bbbbbbb.....","....dbbbbd...llllbbbbbb.......","..dddddbbbblllllbbbb..........","..ddddbbbbbbbbbbbblll.........","...dddddddbbbbbbbblllb........","..d.......bbbbbbbblllb........","..........bbbbbbbblllb........","..yybbbb.ddddddddblllb........","..yybbbbbdddddddddllb.........","........bbdddddddbbb..........","...........dddbbbby...........","......dddddddd..o.y...........","..yyddddddd..b...oy...........","..yydd.....bbb...oy...........",".........bbbb.....y...........","......yybbb.......y...........","......yyb........ooo.........."],[".............yy...............","..............yyyy............","...............yyyyy..........",".............yoooyyyylb.......","...............yooooyllbb.....","..................bobwebbb....","..................bbbeebyy....","..................bbbbbboooo..","..................bbbbbboo....","..................bbbbbbb.....",".............llllbbbbbb.......","...........lllllbbbb..........","...........bbbbbbblll.........","..........bbbbbbbblllb........",".........dbbbbbbbblllb........",".....dddbbbbbbbbbblllb........","......dlbddddddddblllb........","..yyddddddddddddddllb.........","..yydddbbbdddddddbbb..........","............ddbbbby...........",".........ddddd...y............",".....ddddddd.b..y.o...........","..yyddddd..bbb.y...o..........","..yyd.....bbb..y.....o........","........bbb...y.......o.......","......yybb...ooo.....ooo......"],[".............yy...............","..............yyyy............","...............yyyyy..........",".............yoooyyyylb.......","...............yooooyllbb.....","..................bobwebbb....","..................bbbeebyy....","..................bbbbbboooo..","..................bbbbbboo....","..................bbbbbbb.....",".............llllbbbbbb.......","...........lllllbbbb..........","....dddddbbbbbbbbblll.........","....ddlbbbbbbbbbbblllb........","....dddbd.bbbbbbbblllb........","..y.......bbbbbbbblllb........",".yybbbbb.ddddddddblllb........",".yybbbbbbdddddddddllb.........","........bbdddddddbbb..........","...........dddbbbby...........",".....ddddddddd..o.y...........",".yydddddddd.bb...oy...........",".yydd.....bbbb...oy...........","........bbbb......y...........",".....yybbb........y...........",".....yyb.........ooo.........."]]},"mochi":{"p":"kdblwyeon","c":["#3b0a20","#be185d","#f9a8d4","#fbcfe8","#ffffff","#fde047","#1f2937","#f59e0b","#f472b6"],"f":[["..........................","................bb....bb..",".....lll........bnbbbbnb..",".....lll........blllllbb..","......l.........blllllbb..",".....b..........bbbbbweb..",".....d.lllllllllbbbbbeew..","....bb.bbbddbddbwbbbbwwwnn","....d.bbbbbbbbbwwwbbbbwwnw","....dbbbbbbbbbbwwwbbbbbk..",".....bbbbwwwwwwdwdd.....kl",".....bdddddddwwwwy........","......bddddddwwwyo........","......bd..dd...ddbd.......",".....bd...dd...dd..bd.....","....bd....dd....dd..bd....","..wwl.....dd....dd..wwl...","..wwl....wwd...wwd..wwl..."],["..........................","................bb....bb..","......lll.......bnbbbbnb..","......lll.......blllllbb..",".......l........blllllbb..","......b.........bbbbbweb..","......dlllllllllbbbbbeew..",".....bbbbbddbddbwbbbbwwwnn",".....dbbbbbbbbbwwwbbbbwwnw",".....bbbbbbbbbbwwwbbbbbk..",".....bbbbwwwwwwdwdd.....kl",".....bdddddddwwwwy........","......bddddddwwwyo........","........bddd....bd........","........bd.dd....bd.......",".........bd.dd...bddd.....","........wwl..dd.wwl.dd....","........wwl.wwd.wwlwwd...."],["..........................","................bb....bb..","................bnbbbbnb..","......lll.......blllllbb..","......lll.......blllllbb..",".......l........bbbbbweb..","......blllllllllbbbbbeew..","......dbbbddbddbwbbbbwwwnn",".....bbbbbbbbbbwwwbbbbwwnw",".....bbbbbbbbbbwwwbbbbbk..",".....bbbbwwwwwwdwdd.....kl",".....bdddddddwwwwy........","......bddddddwwwyo........","........bdd.....bd........",".........bd.....bddd......",".........dbd....bd..dd....",".........dwwl..wwl....dd..","........wwwwl..wwl...wwd.."],["..........................","................bb....bb..",".....lll........bnbbbbnb..",".....lll........blllllbb..","......l.........blllllbb..",".....b..........bbbbbweb..",".....d.lllllllllbbbbbeew..","....bb.bbbddbddbwbbbbwwwnn","....d.bbbbbbbbbwwwbbbbwwnw","....dbbbbbbbbbbwwwbbbbbk..",".....bbbbwwwwwwdwdd.....kl",".....bdddddddwwwwy........","......bddddddwwwyo........",".......bdd.....ddbd.......","......dbd.......ddbd......","....ddbd........dd.bd.....","..dd.wwl.........ddwwl....",".wwd.wwl........wwdwwl...."]]},"blaze":{"p":"kdblwyoen","c":["#450a0a","#991b1b","#ef4444","#fecaca","#fef3c7","#fbbf24","#f97316","#1f2937","#7f1d1d"],"f":[[".....d............................","....dydd..............y...........",".....ddd...............y...o......",".....dddoo..............yy..o.....","..d...ddyo..............yllbb.....","...ddddddoo............llllllb....","...ddddoddoo...........bllllbbb...","....dddooodo...o......bbbbbbwebb..","..ddddddooodo..o...y..bbbbbbeellb.","dd..dddooooybbbbbbbbb.bbbbbbbllllb",".dddd.dddolllllllbbbbbbbbbbbbbbbnb","..dddb...bbbbbbbbbbbbbbbbbbbbbbbbn","..ddbb.ybbbbbbbbbbbbbbbbbbbbb.w...","...ddbbbbbbbbbbbbbbbbbbbb......kk.",".....dddbbbbbbbbwwwwwwbbb.........","........dddddddwwwwwwwbb..........",".......dddddddddwwwwwwb...........","........ddddddddddddbbbd..........","........bd.dd..bbb..dd.bd.........",".......bd..dd.......dd..bd........","......bd...dd.......dd...bd.......",".....bd....dd........dd...bd......","....bd.....dd........dd....bd.....","...yyd....ood.......ood...yyd....."],["..................................","......................y...........",".......................y...o......","........................yy..o.....","........................yllbb.....",".......................llllllb....",".......................bllllbbb...","...............o......bbbbbbwebb..","...dddd........o...y..bbbbbbeellb.",".dydddyooodybbbbbbbbb.bbbbbbbllllb","..dddddooolllllllbbbbbbbbbbbbbbbnb","..dddddddbbbbbbbbbbbbbbbbbbbbbbbbn","...dddddbbbbbbbbbbbbbbbbbbbbb.w...","....ddddbbbbbbbbbbbbbbbbb......kk.","...d..ddbbbbbbbbwwwwwwbbb.........","........dddddddwwwwwwwbb..........",".......dddddddddwwwwwwb...........","........ddddddddddddbbbd..........",".........bd.dd.bbb...dbd..........","..........bd.dd.......bd..........","..........bd.dd.......bdd.........","...........bd.dd......bd.dd.......","...........bd..dd.....bd..dd......","..........yyd.ood....yyd.ood......"],["..................................","......................y...........",".......................y...o......","........................yy..o.....","........................yllbb.....",".......................llllllb....",".......................bllllbbb...","...............o......bbbbbbwebb..","...............o...y..bbbbbbeellb.","...........ybbbbbbbbb.bbbbbbbllllb",".dd..d....lllllllbbbbbbbbbbbbbbbnb","..dddd...bbbbbbbbbbbbbbbbbbbbbbbbn","...dddb.bbbbbbbbbbbbbbbbbbbbb.w...","...ddbbbbbbbbbbbbbbbbbbbb......kk.","....ddbbbbbbbbbbwwwwwwbbb.........","......dddddddddwwwwwwwbb..........",".......dddddddddwwwwwwb...........","....ydddddddddddddddbbbd..........",".....ddd.bddd..bbb...bd...........","..........bdd........bddd.........","..........dbd........bd..dd.......","..........ddbd.......bd...dd......","..........dd.bd......bd.....dd....",".........oodyyd.....yyd....ood...."],["..................................","......................y...........",".......................y...o......","........................yy..o.....","........................yllbb.....",".......................llllllb....",".......................bllllbbb...","...............o......bbbbbbwebb..","...............o...y..bbbbbbeellb.","dd..d......ybbbbbbbbb.bbbbbbbllllb",".dddd.....lllllllbbbbbbbbbbbbbbbnb","..dddb.ddbbbbbbbbbbbbbbbbbbbbbbbbn","..dddddobbbbbbbbbbbbbbbbbbbbb.w...","...dddddbbbbbbbbbbbbbbbbb......kk.","...ddddybbbbbbbbwwwwwwbbb.........","..y.....dddddddwwwwwwwbb..........",".......dddddddddwwwwwwb...........","........ddddddddddddbbbd..........","........bdd....bbb..ddbd..........","........bd...........ddbd.........","......ddbd...........dd.bd........",".....ddbd.............dd.bd.......","...dd..bd.............dd..bd......","..ood.yyd............ood.yyd......"]]}}';
add(
  "v6-pet-sprites-data",
`    prhPixelCache.set(cp, url);
    return url;
  }
  function prhPixelImg(cp) {`,
`    prhPixelCache.set(cp, url);
    return url;
  }
  // Full-body pixel sprites of the 7 Magic Pets (1 pixel = 1 game pixel, same pixel size as the runner).
  // Facing right. p = palette letters, c = colours, f = 4 run frames (0, 2: legs stretched forward/back;
  // 1, 3: legs gathered under the body). Shading colours only, no outline.
  var PRH_PET_SPRITES = ` + PET_SPRITES_JSON + `;
  var prhPetSpriteCache = new Map();
  // Full-body pet sprite as a PNG data URL (2x) for the pet cards in the menu.
  function prhPetSpriteUrl(id) {
    const spr = PRH_PET_SPRITES[id];
    if (!spr || typeof document === "undefined") return "";
    const hit = prhPetSpriteCache.get(id);
    if (hit !== undefined) return hit;
    const rows = spr.f[0] || [];
    const w = rows[0] ? rows[0].length : 0, h = rows.length, scale = 2;
    const canvas = document.createElement("canvas");
    canvas.width = w * scale; canvas.height = h * scale;
    const ctx = canvas.getContext && canvas.getContext("2d");
    let url = "";
    if (ctx && w > 0) {
      for (let y = 0; y < h; y++) {
        const row = rows[y] || "";
        for (let x = 0; x < w; x++) {
          const ch = row.charAt(x);
          if (!ch || ch === ".") continue;
          const idx = spr.p.indexOf(ch);
          if (idx < 0 || idx >= spr.c.length) continue;
          ctx.fillStyle = spr.c[idx];
          ctx.fillRect(x * scale, y * scale, scale, scale);
        }
      }
      try { url = canvas.toDataURL("image/png"); } catch { url = ""; }
    }
    prhPetSpriteCache.set(id, url);
    return url;
  }
  function prhPixelImg(cp) {`
);
add(
  "v6-pet-run-front-call",
`      if (flipLocalRunner) {
        this.bCtx.restore();
      }
      if (applySquash) {
        this.bCtx.restore();
      }`,
`      if (flipLocalRunner) {
        this.bCtx.restore();
      }
      if (applySquash) {
        this.bCtx.restore();
      }
      this.prhDrawEquippedPet(effRunnerX);`
);
add(
  "v6-pet-run-front-method",
`    prhTickPetsAndBoss(dt) {`,
`    prhDrawEquippedPet(runnerX) {
      if (this.mainMenuOpen || this.gameOver || this.isMultiplayerActive) return;
      const pet = getPetById(this.prhPets ? this.prhPets.active : null);
      const r = this.renderer;
      if (!pet || !r) return;
      const spr = PRH_PET_SPRITES[pet.id];
      if (!spr || !spr.f || !spr.f.length) return;
      // Full-body animal sprite on the game pixel grid (1 sprite pixel = 1 game pixel, like the runner).
      // Four-frame run cycle at 12 frames per second: legs stretched, legs gathered under the body,
      // legs stretched on the other side, legs gathered again. On the two gather frames the whole sprite
      // lifts 1 pixel, so the pet runs with a light bounce. No outline: shading colours shape it.
      const n = spr.f.length;
      const tick = this.animTime * 12;
      const step = Math.floor(tick);
      const idx = ((step % n) + n) % n;
      const frame = spr.f[idx] || spr.f[0];
      const w = frame[0] ? frame[0].length : 0;
      const h = frame.length;
      if (!w || !h) return;
      const bob = idx % 2 ? 1 : 0;
      // The pet always runs behind the runner: to the left of the runner in the game buffer, 6 pixels back.
      // Virtual Reality (Backwards) mirrors the whole buffer on screen, so there the pet shows on the right
      // of the runner, still behind it. No special case is needed.
      const petX = Math.round(runnerX) - 17 - w;
      const petTop = this.groundY - h - bob;
      r.drawContactShadow(petX + Math.round(w * 0.5), this.groundY, Math.max(6, Math.round(w * 0.3)), bob * 2, null, 0.32);
      for (let y = 0; y < h; y++) {
        const row = frame[y] || "";
        for (let x = 0; x < w; x++) {
          const ch = row.charAt(x);
          if (!ch || ch === ".") continue;
          const colorIdx = spr.p.indexOf(ch);
          if (colorIdx < 0 || colorIdx >= spr.c.length) continue;
          r.px(petX + x, petTop + y, spr.c[colorIdx]);
        }
      }
    }
    prhTickPetsAndBoss(dt) {`
);
add(
  "v6-pet-card-animal",
`                                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("img", { className: "prh-px-emoji-face shrink-0", src: prhPixelUrl(pet.face), width: 50, height: 50, alt: "", "aria-hidden": "true", draggable: false, style: { width: "50px", height: "50px", imageRendering: "pixelated" } }),`,
`                                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("img", { className: "prh-pet-animal shrink-0", src: prhPetSpriteUrl(pet.id), alt: "", "aria-hidden": "true", draggable: false }),`
);

// ---- validate + write ------------------------------------------------------------
for (const p of P) {
  if (p.new.includes("$")) throw new Error("dollar sign in " + p.name);
  if (SRC.split(p.old).length - 1 !== 1) throw new Error("old anchor count != 1 for " + p.name);
  if (p.old === p.new) throw new Error("no change in " + p.name);
}
const out =
  "// v6 patches (generated by build/.px/make_v6.mjs from build/.generated/entry.js).\n" +
  "// Crack the Egg & Dino Island: the chasing T-Rex speeds up with the game speed. Bee Hive: the chasing bee speeds up with the game speed. Boss Run: giant red angry T-Rex that spits fire bombs.\n" +
  "export const V6_PATCHES = " + JSON.stringify(P, null, 2) + ";\n";
fs.writeFileSync(path.join(root, "build/v6_patches.mjs"), out);
console.log("v6 patches written:", P.length, "patches");
for (const p of P) console.log("  " + p.name + " (" + p.old.length + " -> " + p.new.length + ")");
