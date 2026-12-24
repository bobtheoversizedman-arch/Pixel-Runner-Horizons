// Generates build/v3_patches.mjs from build/.generated/entry.js.
// Run after: node build/build.mjs (so build/.generated/entry.js has the 149-patch state).
// It adds: Boss Run v3 (detailed boss, hover cycle, jump-on-core only) and
// Weekly Goals in the Missions tab + 2 goal badges (b41, b42).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SRC = fs.readFileSync(path.join(root, "build/.generated/entry.js"), "utf8");

function one(text, label) {
  const n = SRC.split(text).length - 1;
  if (n !== 1) throw new Error("anchor " + label + " matches " + n + " times");
  return text;
}
function between(startNeedle, endNeedle, label) {
  const a = SRC.indexOf(startNeedle);
  if (a < 0) throw new Error("missing start " + label);
  const b = SRC.indexOf(endNeedle, a + startNeedle.length);
  if (b < 0) throw new Error("missing end " + label);
  return one(SRC.slice(a, b), label);
}

const P = [];
function add(name, oldText, newText) {
  if (typeof oldText !== "string" || typeof newText !== "string") throw new Error("bad patch " + name);
  if (newText.includes("$")) throw new Error("dollar sign in " + name);
  if (oldText === newText) throw new Error("no change in " + name);
  if (SRC.split(oldText).length - 1 !== 1) throw new Error("old anchor count != 1 for " + name);
  P.push({ name, old: oldText, new: newText });
}

// ════════════════════════════════════════════════════════════════════════════
// PART 1: BOSS RUN V3
// ════════════════════════════════════════════════════════════════════════════

// ---- 1.1 constants ----
add(
  "v3-boss-constants",
`  var BOSS_MAX_HP = 6;
  var BOSS_HIT_DIST = 88;
  var BOSS_SHOCKWAVE_EVERY = 6;
  var BOSS_BOMB_EVERY = 4.2;
  var BOSS_SCURRY_TIME = 1.7;
  var BOSS_SCURRY_SPEED = 160;
  var BOSS_DASH_REACH = 128;
  var BOSS_STOMP_REACH = 72;
  var BOSS_DAMAGE = 2;
`,
`  var BOSS_MAX_HP = 6;
  var BOSS_HIT_DIST = 88;
  // The boss swings in close and back out: BOSS_HOVER_MID +- BOSS_HOVER_AMP pixels ahead of the runner.
  var BOSS_HOVER_MID = 74;
  var BOSS_HOVER_AMP = 56;
  var BOSS_HOVER_SPEED = 1.25;
  // You must really land on the core: feet at core height and close to it.
  var BOSS_CORE_REACH = 46;
  var BOSS_CORE_MIN_Y = 44;
  var BOSS_CORE_MAX_Y = 86;
  var BOSS_SHOCKWAVE_EVERY = 6;
  var BOSS_BOMB_EVERY = 4.2;
  var BOSS_SCURRY_TIME = 2.1;
  var BOSS_SCURRY_SPEED = 320;
  var BOSS_SCURRY_MIN_DIST = 200;
  var BOSS_SCURRY_MAX_DIST = 460;
  var BOSS_DAMAGE = 2;
`);

// ---- 1.2 state + speed ----
add(
  "v3-boss-state",
`  function createBossState() {
    return { hp: BOSS_MAX_HP, maxHp: BOSS_MAX_HP, x: 640, bob: 0, cooldown: 0, invuln: 0, bombTimer: 3.2, waveTimer: 4.6, waves: [], bombs: [], won: false, losing: false, hitFlash: 0, tauntTimer: 0, scurryTimer: 0, scurryDir: 1, scurryPhase: 0, scurryBase: 640, hitCount: 0, dust: [] };
  }
  function getBossSpeedMult(boss) { return 1 + (boss.maxHp - boss.hp) * 0.03; }
`,
`  function createBossState() {
    return { hp: BOSS_MAX_HP, maxHp: BOSS_MAX_HP, x: 640, bob: 0, cooldown: 0, invuln: 0, bombTimer: 3.2, waveTimer: 4.6, waves: [], bombs: [], won: false, losing: false, hitFlash: 0, tauntTimer: 0, scurryTimer: 0, scurryDir: 1, scurryPhase: 0, scurryBase: 640, hoverPhase: 0.4, hitCount: 0, dust: [] };
  }
  function getBossSpeedMult(boss) { return 1 + (boss.maxHp - boss.hp) * 0.05; }
`);

// ---- 1.3 boss texts (all 5 languages) ----
const OLD_BOSS_I18N = between("  var BOSS_RUN_I18N = {", "  function createBossState() {", "boss-i18n");
const NEW_BOSS_I18N = `  var BOSS_RUN_I18N = {
    en: {
      badge: "BOSS RUN",
      start: "MEGA BOSS! JUMP ON THE CORE!",
      coreHit: "CORE HIT!",
      stomp: "STOMP!",
      slam: "SLAM!",
      defeated: "BOSS DEFEATED! +5000 COINS",
      shieldBlocked: "SHIELD BLOCKED!",
      backToCore: "BACK TO THE CORE!",
      boom: "BOOM!",
      hurt: "-2 HEARTS!",
      tip: "BOSS HITS TAKE 2 HEARTS. JUMP ONTO THE GLOWING CORE TO HIT IT. DASH TO PASS THROUGH. JUMP OVER BOMBS AND SHOCKWAVES.",
      deathMessages: ["The Mega Boss stepped on your plans!", "Bombs away! The boss wins this round.", "You dashed, you dodged, you got flattened.", "The Mega Boss is still standing. Run it back!", "Next time, jump and land on the glowing core!", "Two hearts gone in one hit. Ouch!", "The boss says: better luck on the next run.", "Core missed by a pixel. So close!"]
    },
    zh: {
      badge: "\\u9996\\u9886\\u6311\\u6218",
      start: "\\u5DE8\\u578B\\u9996\\u9886\\uFF01\\u8DF3\\u4E0A\\u6838\\u5FC3\\uFF01",
      coreHit: "\\u6838\\u5FC3\\u547D\\u4E2D\\uFF01",
      stomp: "\\u8E29\\u8E0F\\uFF01",
      slam: "\\u91CD\\u7838\\uFF01",
      defeated: "\\u9996\\u9886\\u88AB\\u51FB\\u8D25\\uFF01+5000 \\u91D1\\u5E01",
      shieldBlocked: "\\u62A4\\u76FE\\u6321\\u4E0B\\uFF01",
      backToCore: "\\u56DE\\u5230\\u6838\\u5FC3\\uFF01",
      boom: "\\u8F70\\uFF01",
      hurt: "-2 \\u9897\\u5FC3\\uFF01",
      tip: "\\u9996\\u9886\\u653B\\u51FB\\u6BCF\\u6B21\\u6263 2 \\u9897\\u5FC3\\u3002\\u8DF3\\u8D77\\u5E76\\u843D\\u5728\\u53D1\\u5149\\u7684\\u6838\\u5FC3\\u4E0A\\u624D\\u80FD\\u547D\\u4E2D\\u3002\\u51B2\\u523A\\u53EA\\u80FD\\u7A7F\\u8FC7\\u9996\\u9886\\u3002\\u8DF3\\u8FC7\\u70B8\\u5F39\\u548C\\u51B2\\u51FB\\u6CE2\\u3002",
      deathMessages: ["\\u5DE8\\u578B\\u9996\\u9886\\u628A\\u4F60\\u7684\\u8BA1\\u5212\\u8E29\\u6241\\u4E86\\uFF01", "\\u70B8\\u5F39\\u6765\\u88AD\\uFF01\\u8FD9\\u4E00\\u5C40\\u9996\\u9886\\u8D62\\u4E86\\u3002", "\\u4F60\\u51B2\\u523A\\u3001\\u4F60\\u95EA\\u907F\\uFF0C\\u6700\\u540E\\u8FD8\\u662F\\u88AB\\u538B\\u6241\\u3002", "\\u5DE8\\u578B\\u9996\\u9886\\u8FD8\\u7AD9\\u7740\\uFF0C\\u518D\\u6765\\u4E00\\u5C40\\uFF01", "\\u4E0B\\u6B21\\u8BB0\\u5F97\\u8DF3\\u8D77\\u6765\\u843D\\u5728\\u53D1\\u5149\\u7684\\u6838\\u5FC3\\u4E0A\\uFF01", "\\u4E00\\u4E0B\\u5C31\\u6CA1\\u4E86\\u4E24\\u9897\\u5FC3\\uFF0C\\u597D\\u75DB\\uFF01", "\\u9996\\u9886\\u8BF4\\uFF1A\\u4E0B\\u4E00\\u5C40\\u8FD0\\u6C14\\u4F1A\\u66F4\\u597D\\u3002", "\\u5DEE\\u4E00\\u4E2A\\u50CF\\u7D20\\u5C31\\u8E29\\u4E2D\\u6838\\u5FC3\\uFF0C\\u592A\\u53EF\\u60DC\\u4E86\\uFF01"]
    },
    es: {
      badge: "CARRERA DEL JEFE",
      start: "\\u00A1MEGA JEFE! \\u00A1SALTA AL N\\u00DACLEO!",
      coreHit: "\\u00A1GOLPE AL N\\u00DACLEO!",
      stomp: "\\u00A1PISOT\\u00D3N!",
      slam: "\\u00A1GOLPE SECO!",
      defeated: "\\u00A1JEFE DERROTADO! +5000 MONEDAS",
      shieldBlocked: "\\u00A1ESCUDO BLOQUE\\u00D3!",
      backToCore: "\\u00A1VUELVE AL N\\u00DACLEO!",
      boom: "\\u00A1BOOM!",
      hurt: "\\u00A1-2 CORAZONES!",
      tip: "EL JEFE QUITA 2 CORAZONES POR GOLPE. SALTA Y CAE SOBRE EL N\\u00DACLEO BRILLANTE PARA GOLPEARLO. EL EMBISTE SOLO LO ATRAVIESA. SALTA BOMBAS Y ONDAS.",
      deathMessages: ["\\u00A1El Mega Jefe pis\\u00F3 tus planes!", "\\u00A1Bombas fuera! El jefe gana esta ronda.", "Esquivaste, embestiste... y te aplastaron.", "El Mega Jefe sigue en pie. \\u00A1Otra vez!", "\\u00A1La pr\\u00F3xima vez salta y cae sobre el n\\u00FAcleo brillante!", "Dos corazones menos de un golpe. \\u00A1Ay!", "El jefe dice: suerte en la pr\\u00F3xima carrera.", "Fallaste el n\\u00FAcleo por un p\\u00EDxel. \\u00A1Casi!"]
    },
    fr: {
      badge: "COURSE DU BOSS",
      start: "M\\u00C9GA BOSS ! SAUTE SUR LE C\\u0152UR !",
      coreHit: "COUP AU C\\u0152UR !",
      stomp: "\\u00C9CRASEMENT !",
      slam: "FRAPPE !",
      defeated: "BOSS VAINCU ! +5000 PI\\u00C8CES",
      shieldBlocked: "BOUCLIER BLOQU\\u00C9 !",
      backToCore: "RETOUR AU C\\u0152UR !",
      boom: "BOOM !",
      hurt: "-2 C\\u0152URS !",
      tip: "LE BOSS ENL\\u00C8VE 2 C\\u0152URS PAR COUP. SAUTE ET RETOMBE SUR LE C\\u0152UR BRILLANT POUR LE FRAPPER. LA RU\\u00C9E NE FAIT QUE LE TRAVERSER. SAUTE LES BOMBES ET LES ONDES.",
      deathMessages: ["Le M\\u00E9ga Boss a pi\\u00E9tin\\u00E9 tes plans !", "Bombes dehors ! Le boss gagne ce round.", "Tu as fonc\\u00E9, esquiv\\u00E9... et tu t\\u2019es fait aplatir.", "Le M\\u00E9ga Boss tient toujours debout. Retente !", "La prochaine fois, saute et retombe sur le c\\u0153ur brillant !", "Deux c\\u0153urs perdus d\\u2019un coup. A\\u00EFe !", "Le boss dit : bonne chance pour la prochaine course.", "C\\u0153ur rat\\u00E9 d\\u2019un pixel. Presque !"]
    },
    ar: {
      badge: "\\u0633\\u0628\\u0627\\u0642 \\u0627\\u0644\\u0632\\u0639\\u064A\\u0645",
      start: "\\u0627\\u0644\\u0632\\u0639\\u064A\\u0645 \\u0627\\u0644\\u0636\\u062E\\u0645! \\u0627\\u0642\\u0641\\u0632 \\u0639\\u0644\\u0649 \\u0627\\u0644\\u0642\\u0644\\u0628!",
      coreHit: "\\u0625\\u0635\\u0627\\u0628\\u0629 \\u0627\\u0644\\u0642\\u0644\\u0628!",
      stomp: "\\u062F\\u0648\\u0633\\u0629!",
      slam: "\\u0636\\u0631\\u0628\\u0629 \\u0642\\u0627\\u0636\\u064A\\u0629!",
      defeated: "\\u062A\\u0645\\u062A \\u0647\\u0632\\u064A\\u0645\\u0629 \\u0627\\u0644\\u0632\\u0639\\u064A\\u0645! +5000 \\u0639\\u0645\\u0644\\u0629",
      shieldBlocked: "\\u0627\\u0644\\u062F\\u0631\\u0639 \\u0635\\u062F \\u0627\\u0644\\u0636\\u0631\\u0628\\u0629!",
      backToCore: "\\u0639\\u062F \\u0625\\u0644\\u0649 \\u0627\\u0644\\u0642\\u0644\\u0628!",
      boom: "\\u0627\\u0646\\u0641\\u062C\\u0627\\u0631!",
      hurt: "\\u062E\\u0633\\u0631\\u062A \\u0642\\u0644\\u0628\\u064A\\u0646!",
      tip: "\\u0636\\u0631\\u0628\\u0627\\u062A \\u0627\\u0644\\u0632\\u0639\\u064A\\u0645 \\u062A\\u0646\\u0642\\u0635 \\u0642\\u0644\\u0628\\u064A\\u0646. \\u0627\\u0642\\u0641\\u0632 \\u0648\\u0627\\u0647\\u0628\\u0637 \\u0639\\u0644\\u0649 \\u0627\\u0644\\u0642\\u0644\\u0628 \\u0627\\u0644\\u0645\\u062A\\u0648\\u0647\\u062C \\u0644\\u062A\\u0636\\u0631\\u0628\\u0647. \\u0627\\u0644\\u0627\\u0646\\u062F\\u0641\\u0627\\u0639 \\u064A\\u0639\\u0628\\u0631 \\u0645\\u0646 \\u062E\\u0644\\u0627\\u0644\\u0647 \\u0641\\u0642\\u0637. \\u0627\\u0642\\u0641\\u0632 \\u0641\\u0648\\u0642 \\u0627\\u0644\\u0642\\u0646\\u0627\\u0628\\u0644 \\u0648\\u0627\\u0644\\u0645\\u0648\\u062C\\u0627\\u062A.",
      deathMessages: ["\\u0627\\u0644\\u0632\\u0639\\u064A\\u0645 \\u0627\\u0644\\u0636\\u062E\\u0645 \\u062F\\u0627\\u0633 \\u0639\\u0644\\u0649 \\u062E\\u0637\\u0637\\u0643!", "\\u0627\\u0644\\u0642\\u0646\\u0627\\u0628\\u0644 \\u062A\\u0646\\u0647\\u0645\\u0631! \\u0627\\u0644\\u0632\\u0639\\u064A\\u0645 \\u064A\\u0641\\u0648\\u0632 \\u0647\\u0630\\u0647 \\u0627\\u0644\\u062C\\u0648\\u0644\\u0629.", "\\u0627\\u0646\\u062F\\u0641\\u0639\\u062A \\u0648\\u0631\\u0627\\u0648\\u063A\\u062A \\u062B\\u0645 \\u0633\\u064F\\u062D\\u0642\\u062A.", "\\u0627\\u0644\\u0632\\u0639\\u064A\\u0645 \\u0627\\u0644\\u0636\\u062E\\u0645 \\u0645\\u0627 \\u0632\\u0627\\u0644 \\u0648\\u0627\\u0642\\u0641\\u0627\\u064B. \\u0623\\u0639\\u062F \\u0627\\u0644\\u0645\\u062D\\u0627\\u0648\\u0644\\u0629!", "\\u0641\\u064A \\u0627\\u0644\\u0645\\u0631\\u0629 \\u0627\\u0644\\u0642\\u0627\\u062F\\u0645\\u0629 \\u0627\\u0642\\u0641\\u0632 \\u0648\\u0627\\u0647\\u0628\\u0637 \\u0639\\u0644\\u0649 \\u0627\\u0644\\u0642\\u0644\\u0628 \\u0627\\u0644\\u0645\\u062A\\u0648\\u0647\\u062C!", "\\u0642\\u0644\\u0628\\u0627\\u0646 \\u0641\\u064A \\u0636\\u0631\\u0628\\u0629 \\u0648\\u0627\\u062D\\u062F\\u0629. \\u0622\\u062E!", "\\u064A\\u0642\\u0648\\u0644 \\u0627\\u0644\\u0632\\u0639\\u064A\\u0645: \\u062D\\u0638\\u0627\\u064B \\u0623\\u0648\\u0641\\u0631 \\u0641\\u064A \\u0627\\u0644\\u062C\\u0648\\u0644\\u0629 \\u0627\\u0644\\u0642\\u0627\\u062F\\u0645\\u0629.", "\\u0623\\u062E\\u0637\\u0623\\u062A \\u0627\\u0644\\u0642\\u0644\\u0628 \\u0628\\u0628\\u0643\\u0633\\u0644 \\u0648\\u0627\\u062D\\u062F. \\u0643\\u062F\\u062A \\u062A\\u0646\\u062C\\u062D!"]
    }
  };
`;
add("v3-boss-texts", OLD_BOSS_I18N, NEW_BOSS_I18N);

// ---- 1.4 hit core: scurry starts far away and to the right ----
const OLD_HITCORE = between("    prhBossHitCore(source) {\n", "    prhBossStompCheck() {\n", "hitcore");
let NEW_HITCORE = OLD_HITCORE;
const oldScurrySetup = `      b.scurryTimer = BOSS_SCURRY_TIME;
      b.scurryBase = b.x;
      b.scurryPhase = 0;
      b.scurryDir = b.x <= rx + 170 ? 1 : -1;
`;
const newScurrySetup = `      b.scurryTimer = BOSS_SCURRY_TIME;
      b.scurryBase = b.x;
      b.scurryPhase = 0;
      b.scurryDir = 1;
      b.hoverPhase = 0;
      b.x = Math.max(b.x, Math.min(this.gridW - 90, rx + BOSS_SCURRY_MIN_DIST));
`;
if (NEW_HITCORE.split(oldScurrySetup).length - 1 !== 1) throw new Error("hitcore scurry setup anchor not found");
NEW_HITCORE = NEW_HITCORE.replace(oldScurrySetup, newScurrySetup);
add("v3-boss-hitcore", OLD_HITCORE, NEW_HITCORE);

// ---- 1.5 stomp / contact / update ----
const OLD_HUNT = between("    prhBossStompCheck() {\n", "    prhBossHurt() {\n", "hunt");
const NEW_HUNT = `    prhBossStompCheck() {
      const b = this.boss;
      if (!b || b.won || b.losing || b.invuln > 0 || b.scurryTimer > 0) return false;
      // You must really land on the core: feet at core height, close to the core, and not rising fast.
      if (this.jumpY < BOSS_CORE_MIN_Y || this.jumpY > BOSS_CORE_MAX_Y || this.jumpVy > 40) return false;
      const rx = this.getEffectiveRunnerX();
      if (Math.abs(b.x - rx) > BOSS_CORE_REACH) return false;
      const hit = this.prhBossHitCore(this.airSlamActive ? "slam" : "stomp");
      if (hit && !b.won) {
        this.jumpVy = this.airSlamActive ? 300 : 345;
        this.isDucking = false;
        this.airSlamActive = false;
        this.jumpBufferTimer = 0;
        this.coyoteTimer = 0;
        this.squashX = 0.8;
        this.squashY = 1.24;
        this.audio.jump();
      }
      return hit;
    }
    prhBossContact(rx) {
      const b = this.boss;
      if (!b || b.won || b.losing) return;
      // Dash only passes through the boss: it never hurts the boss.
      if (this.dashTimer > 0) return;
      // In the air you can only hit the core (see prhBossStompCheck).
      if (this.jumpY > 24) return;
      const gap = b.x - rx;
      if (gap > 30 || b.invuln > 0) return;
      if (this.invulnTimer <= 0 && this.shieldActive) {
        this.shieldActive = false;
        this.invulnTimer = 1.3;
        b.invuln = 0.8;
        this.audio.shieldBreak();
        this.floatingPopups.push({ x: b.x, y: this.groundY - 120, text: this.prhBossText().shieldBlocked, life: 1.1, color: "#7dd3fc" });
      } else if (this.invulnTimer <= 0) {
        b.invuln = 0.8;
        this.prhBossHurt();
      }
    }
    prhUpdateBoss(dt) {
      const b = this.boss;
      if (!b) return;
      b.bob += dt * 3.2;
      b.hitFlash = Math.max(0, b.hitFlash - dt);
      if (b.won || b.losing) return;
      const wasShielded = b.invuln > 0;
      b.invuln = Math.max(0, b.invuln - dt);
      if (wasShielded && b.invuln <= 0) this.audio.bossOpen();
      const mult = getBossSpeedMult(b);
      const rx = this.getEffectiveRunnerX();
      const gy = this.groundY;
      for (let i = b.dust.length - 1; i >= 0; i--) {
        const d = b.dust[i];
        d.life -= dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.life <= 0) b.dust.splice(i, 1);
      }
      // Stomp: land on the core while it is open.
      this.prhBossStompCheck();
      if (b.won) return;
      if (b.scurryTimer > 0) {
        // Hit reaction: the boss zooms far out of reach and stops attacking.
        b.scurryTimer = Math.max(0, b.scurryTimer - dt);
        b.scurryPhase += dt;
        const leftBound = Math.min(this.gridW - 90, rx + BOSS_SCURRY_MIN_DIST);
        const rightBound = Math.max(leftBound + 60, Math.min(this.gridW - 60, rx + BOSS_SCURRY_MAX_DIST));
        b.x += b.scurryDir * BOSS_SCURRY_SPEED * dt;
        if (b.x <= leftBound) { b.x = leftBound; b.scurryDir = 1; }
        if (b.x >= rightBound) { b.x = rightBound; b.scurryDir = -1; }
        if (Math.random() < dt * 34) {
          b.dust.push({ x: b.x - b.scurryDir * 26, y: gy - 10 - Math.random() * 10, vx: -b.scurryDir * (18 + Math.random() * 30), vy: -8 - Math.random() * 22, life: 0.45, maxLife: 0.45 });
        }
        this.prhBossContact(rx);
        if (b.scurryTimer <= 0) {
          b.hoverPhase = 0;
          b.bombTimer = Math.max(b.bombTimer, 2.6);
          b.waveTimer = Math.max(b.waveTimer, 3.6);
          this.floatingPopups.push({ x: b.x, y: gy - 168, text: this.prhBossText().backToCore, life: 1.0, color: "#fbbf24" });
        }
        return;
      }
      // Idle: the boss swings in toward the runner and back out. It does not follow your jump:
      // jump when it comes close and land on the core.
      b.hoverPhase += dt * (BOSS_HOVER_SPEED + (b.maxHp - b.hp) * 0.12);
      const targetX = rx + BOSS_HOVER_MID + BOSS_HOVER_AMP * Math.cos(b.hoverPhase);
      const rate = dt * (3.4 + mult * 0.3);
      b.x += (targetX - b.x) * Math.min(1, rate);
      b.x = Math.max(90, Math.min(b.x, this.gridW - 54));
      // bombs: arc toward the runner and land on the ground (jump over them)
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
          if (Math.abs(bm.x - rx) < 28 && this.jumpY < 34 && this.invulnTimer <= 0) {
            this.prhBossHurt();
            return;
          }
        } else if (bm.x < -30) {
          b.bombs.splice(i, 1);
        }
      }
      // shockwaves (jump over them)
      b.waveTimer -= dt;
      if (b.waveTimer <= 0) {
        b.waveTimer = BOSS_SHOCKWAVE_EVERY / mult;
        b.waves.push({ x: b.x - 40, speed: 200 + (b.maxHp - b.hp) * 10 });
        this.audio.bossWave();
      }
      for (let i = b.waves.length - 1; i >= 0; i--) {
        const w = b.waves[i];
        w.x -= w.speed * dt;
        if (w.x < rx - 30) { b.waves.splice(i, 1); continue; }
        if (Math.abs(w.x - rx) < 24 && this.jumpY < 30 && this.invulnTimer <= 0) {
          b.waves.splice(i, 1);
          this.prhBossHurt();
          return;
        }
      }
      this.prhBossContact(rx);
    }
`;
add("v3-boss-hunt", OLD_HUNT, NEW_HUNT);

// ---- 1.6 detailed boss draw ----
const OLD_DRAW = between("    prhDrawBoss(ctx) {\n", "    renderScene(frameIndex) {\n", "draw");
const NEW_DRAW = `    prhDrawBoss(ctx) {
      const b = this.boss;
      if (!b) return;
      const r = ctx || this.renderer || this.bCtx;
      if (!r) return;
      const gy = this.groundY;
      const bx = b.x;
      const by = gy - 92 + Math.sin(b.bob) * 7;
      const t = b.bob;
      const rx = this.getEffectiveRunnerX();
      const scurrying = b.scurryTimer > 0 && !b.won;
      const open = b.invuln <= 0 && !b.won && !b.losing;
      const flash = b.hitFlash > 0 && Math.floor(b.hitFlash * 30) % 2 === 0;
      const sd = b.scurryDir >= 0 ? 1 : -1;
      const missing = Math.max(0, b.maxHp - b.hp);
      const dmg = Math.max(0, Math.min(1, missing / Math.max(1, b.maxHp)));
      const pulse = 0.6 + Math.sin(t * 3) * 0.4;
      const coreY = by + 32;
      const inReach = open && !scurrying && Math.abs(bx - rx) <= BOSS_CORE_REACH;
      const edge = flash ? "#ffffff" : b.won ? "#64748b" : "#fb923c";
      const plate = flash ? "#fef3c7" : b.won ? "#475569" : "#312e81";
      const plateDark = flash ? "#fde68a" : b.won ? "#334155" : "#1e1b4b";
      const bodyMain = flash ? "#fde68a" : b.won ? "#334155" : "#1e1b4b";
      const lookX = rx < bx ? -2 : 2;
      // arena glow under the boss with a rotating target ring
      r.save();
      r.globalAlpha = 0.2 + Math.sin(t * 2) * 0.05;
      r.fillStyle = b.won ? "#64748b" : open ? "#f97316" : "#7c3aed";
      r.beginPath();
      r.ellipse(bx, gy - 5, 100, 17, 0, 0, Math.PI * 2);
      r.fill();
      r.globalAlpha = 0.45;
      r.strokeStyle = b.won ? "#94a3b8" : open ? "#fde68a" : "#a78bfa";
      r.lineWidth = 2;
      r.beginPath();
      r.ellipse(bx, gy - 5, 112, 20, 0, 0, Math.PI * 2);
      r.stroke();
      for (let k = 0; k < 8; k++) {
        const ang = t * 0.8 + k * Math.PI / 4;
        r.fillStyle = inReach ? "#fde047" : open ? "#fb923c" : "#8b5cf6";
        r.fillRect(bx + Math.cos(ang) * 112 - 2, gy - 5 + Math.sin(ang) * 20 - 2, 4, 4);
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
      // bombs: landing marker, shadow, fuse spark
      for (const bm of b.bombs) {
        const tx = typeof bm.tx === "number" ? bm.tx : bm.x;
        r.save();
        r.globalAlpha = 0.35 + 0.2 * Math.sin(t * 9);
        r.strokeStyle = "#f87171";
        r.lineWidth = 2;
        r.beginPath();
        r.ellipse(tx, gy - 12, 24, 7, 0, 0, Math.PI * 2);
        r.stroke();
        r.globalAlpha = 0.25;
        r.fillStyle = "#f97316";
        r.beginPath();
        r.ellipse(tx, gy - 12, 11, 3.5, 0, 0, Math.PI * 2);
        r.fill();
        r.globalAlpha = 0.16;
        r.fillStyle = "#000000";
        r.beginPath();
        r.ellipse(bm.x, gy - 14, 10, 4, 0, 0, Math.PI * 2);
        r.fill();
        r.restore();
        r.fillStyle = "#111827";
        r.beginPath();
        r.arc(bm.x, bm.y + 8, 11, 0, Math.PI * 2);
        r.fill();
        r.strokeStyle = "#f97316";
        r.lineWidth = 3;
        r.beginPath();
        r.arc(bm.x, bm.y + 8, 11, 0, Math.PI * 2);
        r.stroke();
        r.fillStyle = "#fde047";
        r.fillRect(bm.x - 3, bm.y - 8, 6, 6);
        r.fillStyle = "#fb7185";
        r.beginPath();
        r.arc(bm.x + 2, bm.y - 11, 2.4 + Math.sin(t * 14) * 0.8, 0, Math.PI * 2);
        r.fill();
      }
      // aura and ground shadow
      r.save();
      r.globalAlpha = 0.22;
      r.fillStyle = flash ? "#fef08a" : b.won ? "#475569" : open ? "#f97316" : "#7c3aed";
      r.beginPath();
      r.ellipse(bx, by, b.won ? 70 : 86, b.won ? 70 : 86, 0, 0, Math.PI * 2);
      r.fill();
      if (!b.won) {
        r.globalAlpha = 0.35 + pulse * 0.25;
        r.strokeStyle = open ? "#fb923c" : "#a78bfa";
        r.lineWidth = 2;
        r.beginPath();
        r.ellipse(bx, by, 92 + pulse * 4, 92 + pulse * 4, 0, 0, Math.PI * 2);
        r.stroke();
      }
      r.globalAlpha = 0.3;
      r.fillStyle = "#000000";
      r.beginPath();
      r.ellipse(bx, gy - 5, 56, 13, 0, 0, Math.PI * 2);
      r.fill();
      r.restore();
      // scurry speed lines behind the boss
      if (scurrying) {
        r.save();
        r.globalAlpha = 0.55;
        r.strokeStyle = "#fcd34d";
        r.lineWidth = 3;
        for (let k = 0; k < 6; k++) {
          const ly = by - 40 + k * 16;
          const off = (t * 150 + k * 23) % 60;
          const sx = bx - sd * (72 + off);
          r.beginPath();
          r.moveTo(sx, ly);
          r.lineTo(sx - sd * (18 + k * 2), ly);
          r.stroke();
        }
        r.restore();
      }
      // steam puffs from the vents (more when the boss is hurt)
      if (!b.won) {
        r.save();
        const puffs = 1 + Math.floor(dmg * 3);
        for (let k = 0; k < puffs; k++) {
          const ph = (t * 0.9 + k * 0.37 + (k % 2) * 0.5) % 1;
          const side = k % 2 === 0 ? -1 : 1;
          const sx = bx + side * (52 + Math.floor(k / 2) * 6);
          const sy = by - 44 - ph * 26;
          r.globalAlpha = (1 - ph) * 0.55;
          r.fillStyle = dmg > 0.6 ? "#fca5a5" : "#e2e8f0";
          r.beginPath();
          r.arc(sx + Math.sin(ph * 9 + k) * 5, sy, 4 + ph * 7, 0, Math.PI * 2);
          r.fill();
        }
        r.restore();
      }
      r.save();
      // back spikes along the top of the head
      r.fillStyle = flash ? "#ffffff" : b.won ? "#64748b" : "#f59e0b";
      for (let k = 0; k < 5; k++) {
        const sx = bx - 34 + k * 17;
        const sh = k === 2 ? 20 : k === 1 || k === 3 ? 15 : 11;
        r.beginPath();
        r.moveTo(sx - 6, by - 40);
        r.lineTo(sx, by - 40 - sh);
        r.lineTo(sx + 6, by - 40);
        r.closePath();
        r.fill();
        r.fillStyle = flash ? "#fef3c7" : b.won ? "#94a3b8" : "#fde68a";
        r.fillRect(sx - 2, by - 40 - sh + 4, 2, sh - 6);
        r.fillStyle = flash ? "#ffffff" : b.won ? "#64748b" : "#f59e0b";
      }
      // legs with shin plates, knee caps and clawed feet
      const legSwing = scurrying ? Math.sin(t * 19) * 9 : Math.sin(t *2) * 1.5;
      for (let li = 0; li < 2; li++) {
        const dir = li === 0 ? -1 : 1;
        const lx = bx + (li === 0 ? -32 : 12) + dir * legSwing;
        r.fillStyle = plate;
        r.fillRect(lx, by + 40, 20, 46);
        r.strokeStyle = edge;
        r.lineWidth = 3;
        r.strokeRect(lx, by + 40, 20, 46);
        // knee cap
        r.fillStyle = flash ? "#ffffff" : b.won ? "#64748b" : "#f97316";
        r.fillRect(lx + 3, by + 52, 14, 8);
        r.fillStyle = "#fde68a";
        r.fillRect(lx + 5, by + 54, 4, 3);
        // shin stripes
        r.fillStyle = "rgba(251,146,60,0.6)";
        r.fillRect(lx + 2, by + 68, 16, 3);
        r.fillRect(lx + 2, by + 76, 16, 3);
        // foot with three claws
        const fx = lx - 6;
        r.fillStyle = flash ? "#fef3c7" : b.won ? "#475569" : "#312e81";
        r.fillRect(fx, gy - 12, 30, 10);
        r.strokeStyle = edge;
        r.lineWidth = 2;
        r.strokeRect(fx, gy - 12, 30, 10);
        r.fillStyle = "#fde68a";
        r.fillRect(fx + 2, gy - 3, 6, 4);
        r.fillRect(fx + 12, gy - 3, 6, 4);
        r.fillRect(fx + 22, gy - 3, 6, 4);
      }
      // body armor
      r.fillStyle = "#0f0a2e";
      r.fillRect(bx - 49, by - 42, 98, 88);
      r.fillStyle = bodyMain;
      r.fillRect(bx - 46, by - 40, 92, 84);
      r.strokeStyle = edge;
      r.lineWidth = 4;
      r.strokeRect(bx - 46, by - 40, 92, 84);
      // inner bevel lines
      r.fillStyle = "rgba(148,163,184,0.25)";
      r.fillRect(bx - 42, by - 36, 84, 3);
      r.fillStyle = "rgba(15,23,42,0.55)";
      r.fillRect(bx - 42, by + 36, 84, 3);
      // top and bottom armor bands with rivets
      r.fillStyle = plate;
      r.fillRect(bx - 41, by - 34, 82, 9);
      r.fillRect(bx - 42, by + 38, 84, 8);
      r.fillStyle = "#fb923c";
      for (let k = 0; k < 5; k++) r.fillRect(bx - 36 + k * 17, by - 32, 3, 3);
      for (let k = 0; k < 5; k++) r.fillRect(bx - 36 + k * 17, by + 41, 3, 2);
      // belly armor plate
      r.fillStyle = plateDark;
      r.fillRect(bx - 32, by + 2, 64, 32);
      r.strokeStyle = "rgba(251,146,60,0.45)";
      r.lineWidth = 2;
      r.strokeRect(bx - 32, by + 2, 64, 32);
      // side vents glowing with heat
      r.globalAlpha = 0.55 + pulse * 0.45;
      r.fillStyle = flash ? "#ffffff" : open ? "#fb923c" : "#7c3aed";
      r.fillRect(bx - 45, by + 2, 6, 26);
      r.fillRect(bx + 39, by + 2, 6, 26);
      r.globalAlpha = 1;
      r.fillStyle = "#1e1b4b";
      for (let k = 0; k < 4; k++) {
        r.fillRect(bx - 45, by + 5 + k * 6, 6, 2);
        r.fillRect(bx + 39, by + 5 + k * 6, 6, 2);
      }
      // battle-damage cracks grow as the boss loses HP
      r.save();
      r.strokeStyle = flash ? "#ffffff" : "#fb923c";
      r.lineWidth = 2;
      r.beginPath();
      if (dmg > 0.12) {
        r.moveTo(bx - 40, by - 20);
        r.lineTo(bx - 26, by - 10);
        r.lineTo(bx - 34, by + 2);
        r.lineTo(bx - 22, by + 10);
      }
      if (dmg > 0.32) {
        r.moveTo(bx + 41, by - 16);
        r.lineTo(bx + 28, by - 6);
        r.lineTo(bx + 36, by + 6);
      }
      if (dmg > 0.52) {
        r.moveTo(bx - 14, by - 40);
        r.lineTo(bx - 8, by - 28);
        r.lineTo(bx - 16, by - 18);
      }
      if (dmg > 0.7) {
        r.moveTo(bx + 16, by + 40);
        r.lineTo(bx + 8, by + 28);
        r.lineTo(bx + 18, by + 20);
        r.moveTo(bx - 30, by + 22);
        r.lineTo(bx - 18, by + 28);
      }
      if (dmg > 0.86) {
        r.moveTo(bx + 4, by - 40);
        r.lineTo(bx + 12, by - 30);
        r.lineTo(bx + 2, by - 22);
        r.moveTo(bx + 42, by + 20);
        r.lineTo(bx + 30, by + 26);
      }
      r.stroke();
      // missing armor chunks
      r.fillStyle = "rgba(15,23,42,0.75)";
      if (dmg > 0.3) {
        r.fillRect(bx - 44, by - 24, 7, 6);
        r.fillRect(bx + 34, by + 12, 8, 5);
      }
      if (dmg > 0.66) {
        r.fillRect(bx - 10, by + 34, 9, 6);
        r.fillRect(bx + 28, by - 34, 8, 5);
      }
      r.restore();
      // shoulder pads with spikes and rivets
      for (const side of [-1, 1]) {
        const px = bx + side * 50;
        r.fillStyle = flash ? "#ffffff" : b.won ? "#64748b" : "#f97316";
        r.beginPath();
        r.moveTo(px, by - 44);
        r.lineTo(px + side * 16, by - 34);
        r.lineTo(px + side * 12, by - 12);
        r.lineTo(px - side * 6, by - 18);
        r.lineTo(px - side * 8, by - 34);
        r.closePath();
        r.fill();
        r.strokeStyle = flash ? "#ffffff" : "#0f172a";
        r.lineWidth = 2;
        r.stroke();
        // pad spike
        r.fillStyle = "#fde68a";
        r.beginPath();
        r.moveTo(px + side * 8, by - 40);
        r.lineTo(px + side * 22, by - 54);
        r.lineTo(px + side * 14, by - 32);
        r.closePath();
        r.fill();
        // pad rivet
        r.fillStyle = "#0f172a";
        r.fillRect(px + side * 4 - 2, by - 30, 4, 4);
      }
      // curved horns with gold rings
      for (const side of [-1, 1]) {
        const x0 = bx + side * 46;
        r.fillStyle = flash ? "#ffffff" : b.won ? "#64748b" : "#fb923c";
        r.beginPath();
        r.moveTo(x0, by - 38);
        r.lineTo(x0 + side * 22, by - 88);
        r.lineTo(x0 + side * 6, by - 70);
        r.lineTo(x0 - side * 20, by - 52);
        r.closePath();
        r.fill();
        r.strokeStyle = flash ? "#ffffff" : "#7c2d12";
        r.lineWidth = 2;
        r.stroke();
        r.strokeStyle = "#fde68a";
        r.lineWidth = 2;
        r.beginPath();
        r.moveTo(x0 + side * 1, by - 43);
        r.lineTo(x0 + side * 17, by - 78);
        r.stroke();
        r.fillStyle = "#facc15";
        r.fillRect(x0 + side * 2 - 3, by - 54, 6, 3);
        r.fillRect(x0 + side * 10 - 3, by - 66, 6, 3);
      }
      // visor plate and eyes
      r.fillStyle = plateDark;
      r.fillRect(bx - 36, by - 28, 72, 22);
      r.strokeStyle = "rgba(251,146,60,0.5)";
      r.lineWidth = 2;
      r.strokeRect(bx - 36, by - 28, 72, 22);
      if (b.won) {
        r.strokeStyle = "#94a3b8";
        r.lineWidth = 3;
        r.beginPath();
        r.moveTo(bx - 28, by - 24);
        r.lineTo(bx - 12, by - 10);
        r.moveTo(bx - 12, by - 24);
        r.lineTo(bx - 28, by - 10);
        r.moveTo(bx + 12, by - 24);
        r.lineTo(bx + 28, by - 10);
        r.moveTo(bx + 28, by - 24);
        r.lineTo(bx + 12, by - 10);
        r.stroke();
      } else {
        // eye sockets
        r.fillStyle = "#020617";
        r.fillRect(bx - 30, by - 24, 21, 13);
        r.fillRect(bx + 9, by - 24, 21, 13);
        // outer glow when the core is open
        if (open) {
          r.save();
          r.globalAlpha = 0.25 + pulse * 0.2;
          r.fillStyle = "#f97316";
          r.fillRect(bx - 33, by - 27, 27, 19);
          r.fillRect(bx + 6, by - 27, 27, 19);
          r.restore();
        }
        // eyes
        r.fillStyle = flash ? "#ffffff" : open ? "#fef08a" : "#94a3b8";
        r.fillRect(bx - 28, by - 22, 17, 9);
        r.fillRect(bx + 11, by - 22, 17, 9);
        // pupils follow the runner
        r.fillStyle = open ? "#7c2d12" : "#1e293b";
        r.fillRect(bx - 22 + lookX, by - 20, 6, 6);
        r.fillRect(bx + 15 + lookX, by - 20, 6, 6);
        // spark in each eye
        r.fillStyle = "#ffffff";
        r.fillRect(bx - 27 + lookX, by - 21, 2, 2);
        r.fillRect(bx + 12 + lookX, by - 21, 2, 2);
        // angry metal brows
        r.fillStyle = flash ? "#ffffff" : "#fb923c";
        r.beginPath();
        r.moveTo(bx - 34, by - 31);
        r.lineTo(bx - 8, by - 25);
        r.lineTo(bx - 8, by - 21);
        r.lineTo(bx - 34, by - 27);
        r.closePath();
        r.fill();
        r.beginPath();
        r.moveTo(bx + 34, by - 31);
        r.lineTo(bx + 8, by - 25);
        r.lineTo(bx + 8, by - 21);
        r.lineTo(bx + 34, by - 27);
        r.closePath();
        r.fill();
        // brow rivets
        r.fillStyle = "#fde68a";
        r.fillRect(bx - 31, by - 28, 3, 3);
        r.fillRect(bx + 28, by - 28, 3, 3);
      }
      // jaw: mouth with teeth and a metal chin guard
      r.fillStyle = "#0f172a";
      r.fillRect(bx - 22, by - 2, 44, 11);
      if (b.won) {
        r.fillStyle = "#475569";
        r.fillRect(bx - 18, by + 2, 36, 4);
      } else {
        r.fillStyle = "#f8fafc";
        for (let k = 0; k < 5; k++) r.fillRect(bx - 20 + k * 9, by - 2, 5, 4);
        for (let k = 0; k < 4; k++) r.fillRect(bx - 16 + k * 9, by + 5, 5, 4);
        if (open) {
          r.fillStyle = "rgba(251,146,60,0.7)";
          r.fillRect(bx - 12, by + 1, 24, 3);
        }
      }
      r.fillStyle = plate;
      r.fillRect(bx - 25, by + 9, 50, 7);
      r.strokeStyle = edge;
      r.lineWidth = 2;
      r.strokeRect(bx - 25, by + 9, 50, 7);
      r.fillStyle = "#fb923c";
      r.fillRect(bx - 21, by + 11, 3, 3);
      r.fillRect(bx + 18, by + 11, 3, 3);
      r.fillRect(bx - 2, by + 11, 4, 3);
      // glowing core in a bolted metal housing (the weak point)
      r.fillStyle = "#0f172a";
      r.beginPath();
      r.arc(bx, coreY, 19, 0, Math.PI * 2);
      r.fill();
      r.strokeStyle = flash ? "#ffffff" : b.won ? "#64748b" : open ? "#f59e0b" : "#7c3aed";
      r.lineWidth = 4;
      r.beginPath();
      r.arc(bx, coreY, 18, 0, Math.PI * 2);
      r.stroke();
      r.fillStyle = "#cbd5e1";
      for (let k = 0; k < 6; k++) {
        const bang = k * Math.PI / 3 + 0.5;
        r.fillRect(bx + Math.cos(bang) * 18 - 2, coreY + Math.sin(bang) * 18 - 2, 4, 4);
      }
      if (b.won) {
        r.fillStyle = "#475569";
        r.beginPath();
        r.arc(bx, coreY, 13, 0, Math.PI * 2);
        r.fill();
        r.strokeStyle = "#cbd5e1";
        r.lineWidth = 3;
        r.beginPath();
        r.moveTo(bx - 9, coreY - 8);
        r.lineTo(bx + 8, coreY + 9);
        r.moveTo(bx + 9, coreY - 7);
        r.lineTo(bx - 8, coreY + 8);
        r.stroke();
      } else if (!open) {
        // shielded core: wait for the shield ring to break
        r.fillStyle = "#334155";
        r.beginPath();
        r.arc(bx, coreY, 13, 0, Math.PI * 2);
        r.fill();
        r.strokeStyle = "#94a3b8";
        r.lineWidth = 3;
        r.beginPath();
        r.arc(bx, coreY, 20, 0, Math.PI * 2);
        r.stroke();
        r.strokeStyle = "#c4b5fd";
        r.lineWidth = 2;
        for (let k = 0; k < 4; k++) {
          const ang = t * 2.4 + k * Math.PI / 2;
          r.beginPath();
          r.arc(bx, coreY, 25, ang, ang + 0.7);
          r.stroke();
        }
      } else {
        // open core: bright, pulsing and marked with an aim ring
        r.save();
        r.globalAlpha = 0.3 + pulse * 0.25;
        r.fillStyle = "#fb923c";
        r.beginPath();
        r.arc(bx, coreY, 24 + pulse * 5, 0, Math.PI * 2);
        r.fill();
        r.globalAlpha = 1;
        r.fillStyle = "#f97316";
        r.beginPath();
        r.arc(bx, coreY, 13 + pulse * 2, 0, Math.PI * 2);
        r.fill();
        r.fillStyle = "#fde047";
        r.beginPath();
        r.arc(bx, coreY, 8 + pulse * 1.5, 0, Math.PI * 2);
        r.fill();
        r.fillStyle = "#fffbeb";
        r.beginPath();
        r.arc(bx - 2, coreY - 2, 3.5, 0, Math.PI * 2);
        r.fill();
        r.strokeStyle = "#fde047";
        r.lineWidth = 2;
        r.globalAlpha = 0.75 + pulse * 0.25;
        for (let k = 0; k < 4; k++) {
          const ang = t * 2.6 + k * Math.PI / 2;
          r.beginPath();
          r.arc(bx, coreY, 27, ang, ang + 0.55);
          r.stroke();
        }
        r.restore();
        // jump-now marker: pulsing ring and a bobbing arrow that points at the core when it is in jump reach
        if (inReach) {
          const bobX = Math.sin(t * 9) * 5;
          r.save();
          r.globalAlpha = 0.95;
          r.strokeStyle = "#fde047";
          r.lineWidth = 3;
          r.beginPath();
          r.arc(bx, coreY, 34 + pulse * 4, 0, Math.PI * 2);
          r.stroke();
          const ax = bx + 54 + bobX;
          r.fillStyle = "#fde047";
          r.strokeStyle = "#0f172a";
          r.lineWidth = 2;
          r.beginPath();
          r.moveTo(ax, coreY - 12);
          r.lineTo(ax, coreY + 12);
          r.lineTo(ax - 17, coreY);
          r.closePath();
          r.fill();
          r.stroke();
          r.strokeStyle = "#fde047";
          r.lineWidth = 3;
          r.beginPath();
          r.moveTo(ax + 9, coreY - 9);
          r.lineTo(ax + 17, coreY);
          r.lineTo(ax + 9, coreY + 9);
          r.stroke();
          r.restore();
        }
      }
      // hit flash overlay and sparkles
      if (flash) {
        r.globalAlpha = 0.32;
        r.fillStyle = "#ffffff";
        r.fillRect(bx - 46, by - 40, 92, 84);
      }
      if (b.hitFlash > 0) {
        r.globalAlpha = 1;
        r.fillStyle = "#fde047";
        for (let k = 0; k < 7; k++) {
          const ang = k * 0.8976 + b.hitFlash * 9;
          const dist = 30 + (0.35 - b.hitFlash) * 170;
          r.fillRect(bx + Math.cos(ang) * dist - 2, coreY + Math.sin(ang) * dist - 2, 4, 4);
        }
      }
      r.restore();
      // HP pips in a framed plate above the boss
      const pips = Math.max(1, b.maxHp);
      const pipW = 14;
      const pipGap = 4;
      const totalW = pips * pipW + (pips - 1) * pipGap;
      const px0 = bx - totalW / 2;
      const py0 = Math.max(10, gy - 200);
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
add("v3-boss-draw", OLD_DRAW, NEW_DRAW);

// ---- 1.7 catalog + UI strings (5 languages) ----
const CATALOG_NEW = {
  en: {
    description: "Run, dodge and fight the Mega Boss! Jump onto its glowing core 6 times to win +5000 coins!",
    twist: "The Mega Boss throws bombs and sends shockwaves. Each hit takes 2 hearts! It swings in close and back out of reach, so jump at the right time and land on the open core. After a hit it zooms away. Every hit makes it faster.",
    physicsSummary: "Dash is free in Boss Run and only passes through the boss. Dash never hurts the boss: you must jump and land on the core. You win when the boss has 0 HP (6 hits)."
  },
  zh: {
    description: "奔跑、闪避，迎战巨型首领！跳起并踩中发光核心 6 次，即可获胜并赢得 +5000 金币！",
    twist: "巨型首领投掷炸弹并释放冲击波，每次攻击扣 2 颗心！它在近处和远处来回游走，看准时机跳上去踩中暴露的核心。命中后它会飞速逃远，每次受击都会变得更快。",
    physicsSummary: "首领挑战中冲刺不耗体力，只能穿过首领，不能伤害它。必须跳起并落到核心上才能命中。首领生命归零（6 次命中）即获胜。"
  },
  es: {
    description: "¡Corre, esquiva y lucha contra el Mega Jefe! ¡Salta sobre su núcleo brillante 6 veces para ganar +5000 monedas!",
    twist: "El Mega Jefe lanza bombas y ondas de choque. ¡Cada golpe quita 2 corazones! Se acerca y se aleja, así que salta en el momento justo y cae sobre el núcleo abierto. Tras un golpe sale disparado. Cada golpe lo hace más rápido.",
    physicsSummary: "El embiste es gratis en la Carrera del Jefe y solo atraviesa al jefe. El embiste nunca le hace daño: debes saltar y caer sobre el núcleo. Ganas cuando el jefe llega a 0 PS (6 golpes)."
  },
  fr: {
    description: "Cours, esquive et affronte le Méga Boss ! Saute 6 fois sur son cœur brillant pour gagner +5000 pièces !",
    twist: "Le Méga Boss lance des bombes et des ondes de choc. Chaque coup enlève 2 cœurs ! Il s'approche puis recule : saute au bon moment pour retomber sur le cœur ouvert. Après un coup, il file au loin. Chaque touche le rend plus rapide.",
    physicsSummary: "La ruée est gratuite dans la Course du Boss et ne fait que traverser le boss. La ruée ne le blesse jamais : il faut sauter et retomber sur le cœur. Tu gagnes quand le boss a 0 PV (6 coups)."
  },
  ar: {
    description: "اركض وراوغ وحارب الزعيم الضخم! اقفز على قلبه المتوهج 6 مرات لتفوز بـ +5000 عملة!",
    twist: "يرمي الزعيم الضخم القنابل ويطلق الموجات، وكل ضربة تنقص قلبين! يقترب ويبتعد، فاقفز في اللحظة المناسبة واهبط على القلب المكشوف. بعد الإصابة يهرب بسرعة، وكل إصابة تزيد سرعته.",
    physicsSummary: "الاندفاع مجاني في سباق الزعيم ويعبر الزعيم فقط. الاندفاع لا يضر الزعيم أبدًا: يجب أن تقفز وتهبط على القلب. تفوز عندما تصل نقاط حياة الزعيم إلى 0 (6 ضربات)."
  }
};

// base catalog entry (English)
const OLD_CATALOG_BASE = between('    {\n      id: "bossRun",\n      name: "Boss Run",', '\n  ];\n  var UNLOCKED_MINIGAMES_STORAGE_KEY', "catalog-base") + "\n";
function swapField(text, field, value, label) {
  const re = new RegExp("^(      " + field + ': ")[^\\n]*(",\\n)', "m");
  if (!re.test(text)) throw new Error("field " + field + " not found in " + label);
  return text.replace(re, (m, a, b) => a + JSON.stringify(value).slice(1, -1) + b);
}
const NEW_CATALOG_BASE = swapField(swapField(swapField(OLD_CATALOG_BASE, "description", CATALOG_NEW.en.description, "base"), "twist", CATALOG_NEW.en.twist, "base"), "physicsSummary", CATALOG_NEW.en.physicsSummary, "base");
add("v3-boss-catalog-base", OLD_CATALOG_BASE, NEW_CATALOG_BASE);

for (const lang of ["en", "zh", "es", "fr", "ar"]) {
  const re = new RegExp("    " + lang + ": \\{\\n      bossRun: \\{\\n(?:      [^\\n]*\\n)+?      }\\n    }");
  const m = SRC.match(re);
  if (!m) throw new Error("catalog i18n block not found: " + lang);
  const oldBlock = one(m[0], "catalog-i18n-" + lang);
  let newBlock = oldBlock;
  for (const field of ["description", "twist", "physicsSummary"]) {
    const fre = new RegExp("^(        " + field + ': ")[^\\n]*(",\\n)', "m");
    if (!fre.test(newBlock)) throw new Error("field " + field + " missing in catalog-" + lang);
    newBlock = newBlock.replace(fre, (mm, a, b) => a + JSON.stringify(CATALOG_NEW[lang][field]).slice(1, -1) + b);
  }
  add("v3-boss-catalog-i18n-" + lang, oldBlock, newBlock);
}

const UI_BOSS_NEW = {
  en: {
    bossDesc: "Run, dodge and fight the Mega Boss. Jump onto its glowing core 6 times to win +5000 coins!",
    bossTwist: "The boss throws bombs and sends shockwaves. Each hit takes 2 hearts! It swings in close and back out, so jump at the right time and land on the open core.",
    hudBossHit: "JUMP ON THE CORE!"
  },
  zh: {
    bossDesc: "奔跑、闪避，迎战巨型首领。跳起并踩中发光核心 6 次，即可获胜并赢得 +5000 金币！",
    bossTwist: "首领投掷炸弹并释放冲击波，每次攻击扣 2 颗心！它在近处和远处来回游走，看准时机跳上去踩中暴露的核心。",
    hudBossHit: "跳上核心！"
  },
  es: {
    bossDesc: "¡Corre, esquiva y lucha contra el Mega Jefe! ¡Salta sobre su núcleo brillante 6 veces para ganar +5000 monedas!",
    bossTwist: "El jefe lanza bombas y ondas de choque. ¡Cada golpe quita 2 corazones! Se acerca y se aleja: salta a tiempo y cae sobre el núcleo abierto.",
    hudBossHit: "¡SALTA AL NÚCLEO!"
  },
  fr: {
    bossDesc: "Cours, esquive et affronte le Méga Boss. Saute 6 fois sur son cœur brillant pour gagner +5000 pièces !",
    bossTwist: "Le boss lance des bombes et des ondes de choc. Chaque coup enlève 2 cœurs ! Il s'approche puis recule : saute au bon moment pour retomber sur le cœur ouvert.",
    hudBossHit: "SAUTE SUR LE CŒUR !"
  },
  ar: {
    bossDesc: "اركض وراوغ وحارب الزعيم الضخم. اقفز على قلبه المتوهج 6 مرات لتفوز بـ +5000 عملة!",
    bossTwist: "يرمي الزعيم القنابل ويطلق الموجات، وكل ضربة تنقص قلبين! يقترب ويبتعد، فاقفز في اللحظة المناسبة واهبط على القلب المكشوف.",
    hudBossHit: "اقفز على القلب!"
  }
};
for (const field of ["bossDesc", "bossTwist", "hudBossHit"]) {
  const re = new RegExp("^      " + field + ": .*$", "gm");
  const lines = SRC.match(re) || [];
  if (lines.length !== 5) throw new Error("expected 5 lines for " + field + ", found " + lines.length);
  const langs = ["en", "zh", "es", "fr", "ar"];
  langs.forEach((lang, i) => {
    const oldLine = one(lines[i], "ui-" + field + "-" + lang);
    const keepComma = oldLine.endsWith(",") ? "," : "";
    add("v3-boss-ui-" + field + "-" + lang, oldLine, "      " + field + ": " + JSON.stringify(UI_BOSS_NEW[lang][field]) + keepComma);
  });
}

// ════════════════════════════════════════════════════════════════════════════
// PART 2: WEEKLY GOALS + 2 BADGES
// ════════════════════════════════════════════════════════════════════════════

// ---- 2.1 weekly goals data + i18n + helpers (inserted before getEffectiveSpinnerWeights) ----
add(
  "v3-weekly-goals-data",
`  function getEffectiveSpinnerWeights(spinCount = 0) {`,
`  // ── PRH WEEKLY GOALS ───────────────────────────────────────────────────────
  // Five goals per week (Monday 00:00 UTC to next Monday). Progress is saved in the browser.
  var WEEKLY_GOALS_STORAGE_KEY = "pixel_runner_weekly_goals_v1";
  var WEEKLY_GOALS_DEFS = [
    { id: "distance", type: "distance", target: 1500, rewardCoins: 800, accent: "#38bdf8" },
    { id: "coins", type: "coins", target: 600, rewardCoins: 800, accent: "#facc15" },
    { id: "jumps", type: "jumps", target: 100, rewardCoins: 600, accent: "#34d399" },
    { id: "dashes", type: "dashes", target: 60, rewardCoins: 700, accent: "#c084fc" },
    { id: "missions", type: "missions", target: 5, rewardCoins: 1200, accent: "#fb7185" }
  ];
  var WEEKLY_GOAL_BADGES = [
    { id: "b41", statKey: "weeksAllDone", max: 1 },
    { id: "b42", statKey: "totalCompleted", max: 20 }
  ];
  var WEEKLY_GOALS_I18N = {
    en: {
      title: "WEEKLY GOALS",
      sub: "Finish these goals during the week. New goals come every Monday.",
      doneLabel: "DONE",
      endsIn: "ENDS IN",
      dayUnit: "D",
      eventLabel: "WEEKLY WORLD EVENT",
      allDone: "ALL WEEKLY GOALS DONE!",
      badgesLabel: "GOAL BADGES",
      claimWord: "CLAIM",
      claimedWord: "CLAIMED",
      activeWord: "IN PROGRESS",
      lockedWord: "LOCKED",
      unlockedWord: "UNLOCKED",
      goalDoneToast: "WEEKLY GOAL DONE!",
      unitDistance: "m",
      unitCoins: "c",
      unitTimes: "x",
      goals: {
        distance: { title: "MARATHON WEEK", desc: (t) => "Run " + t + " m in any world this week" },
        coins: { title: "COIN COLLECTOR", desc: (t) => "Collect " + t + " coins this week" },
        jumps: { title: "JUMP MASTER", desc: (t) => "Jump " + t + " times this week" },
        dashes: { title: "DASH DEMON", desc: (t) => "Dash " + t + " times this week" },
        missions: { title: "MISSION HUNTER", desc: (t) => "Complete " + t + " daily missions this week" }
      }
    },
    zh: {
      title: "每周目标",
      sub: "在一周内完成这些目标，每周一刷新新目标。",
      doneLabel: "已完成",
      endsIn: "结束倒计时",
      dayUnit: "天",
      eventLabel: "每周世界活动",
      allDone: "所有每周目标已完成！",
      badgesLabel: "目标徽章",
      claimWord: "领取",
      claimedWord: "已领取",
      activeWord: "进行中",
      lockedWord: "未解锁",
      unlockedWord: "已解锁",
      goalDoneToast: "每周目标完成！",
      unitDistance: "米",
      unitCoins: "金币",
      unitTimes: "次",
      goals: {
        distance: { title: "马拉松周", desc: (t) => "本周在任意世界跑 " + t + " 米" },
        coins: { title: "金币收藏家", desc: (t) => "本周收集 " + t + " 枚金币" },
        jumps: { title: "跳跃大师", desc: (t) => "本周跳跃 " + t + " 次" },
        dashes: { title: "冲刺狂人", desc: (t) => "本周冲刺 " + t + " 次" },
        missions: { title: "任务猎人", desc: (t) => "本周完成 " + t + " 个每日任务" }
      }
    },
    es: {
      title: "OBJETIVOS SEMANALES",
      sub: "Completa estos objetivos durante la semana. Cada lunes llegan objetivos nuevos.",
      doneLabel: "HECHOS",
      endsIn: "TERMINA EN",
      dayUnit: "D",
      eventLabel: "EVENTO SEMANAL DEL MUNDO",
      allDone: "¡TODOS LOS OBJETIVOS SEMANALES HECHOS!",
      badgesLabel: "INSIGNIAS DE OBJETIVOS",
      claimWord: "RECLAMAR",
      claimedWord: "RECLAMADO",
      activeWord: "EN CURSO",
      lockedWord: "BLOQUEADA",
      unlockedWord: "DESBLOQUEADA",
      goalDoneToast: "¡OBJETIVO SEMANAL HECHO!",
      unitDistance: "m",
      unitCoins: "mon.",
      unitTimes: "x",
      goals: {
        distance: { title: "SEMANA MARATÓN", desc: (t) => "Corre " + t + " m en cualquier mundo esta semana" },
        coins: { title: "COLECCIONISTA", desc: (t) => "Recoge " + t + " monedas esta semana" },
        jumps: { title: "MAESTRO DEL SALTO", desc: (t) => "Salta " + t + " veces esta semana" },
        dashes: { title: "DEMONIO VELOZ", desc: (t) => "Haz " + t + " embistes esta semana" },
        missions: { title: "CAZAMISIONES", desc: (t) => "Completa " + t + " misiones diarias esta semana" }
      }
    },
    fr: {
      title: "OBJECTIFS DE LA SEMAINE",
      sub: "Termine ces objectifs pendant la semaine. De nouveaux objectifs arrivent chaque lundi.",
      doneLabel: "FAITS",
      endsIn: "FIN DANS",
      dayUnit: "J",
      eventLabel: "ÉVÉNEMENT MONDIAL DE LA SEMAINE",
      allDone: "TOUS LES OBJECTIFS DE LA SEMAINE SONT FAITS !",
      badgesLabel: "BADGES D'OBJECTIFS",
      claimWord: "RÉCUPÉRER",
      claimedWord: "RÉCUPÉRÉ",
      activeWord: "EN COURS",
      lockedWord: "VERROUILLÉ",
      unlockedWord: "DÉBLOQUÉ",
      goalDoneToast: "OBJECTIF DE LA SEMAINE RÉUSSI !",
      unitDistance: "m",
      unitCoins: "pc",
      unitTimes: "x",
      goals: {
        distance: { title: "SEMAINE MARATHON", desc: (t) => "Cours " + t + " m dans n'importe quel monde cette semaine" },
        coins: { title: "COLLECTIONNEUR DE PIÈCES", desc: (t) => "Ramasse " + t + " pièces cette semaine" },
        jumps: { title: "MAÎTRE DU SAUT", desc: (t) => "Saute " + t + " fois cette semaine" },
        dashes: { title: "DÉMON DE LA RUÉE", desc: (t) => "Fais " + t + " ruées cette semaine" },
        missions: { title: "CHASSEUR DE MISSIONS", desc: (t) => "Termine " + t + " missions quotidiennes cette semaine" }
      }
    },
    ar: {
      title: "أهداف الأسبوع",
      sub: "أكمل هذه الأهداف خلال الأسبوع. تأتي أهداف جديدة كل يوم اثنين.",
      doneLabel: "مكتمل",
      endsIn: "تنتهي بعد",
      dayUnit: "ي",
      eventLabel: "حدث العالم الأسبوعي",
      allDone: "اكتملت كل أهداف الأسبوع!",
      badgesLabel: "شارات الأهداف",
      claimWord: "استلام",
      claimedWord: "تم الاستلام",
      activeWord: "قيد التقدم",
      lockedWord: "مقفلة",
      unlockedWord: "مفتوحة",
      goalDoneToast: "اكتمل هدف الأسبوع!",
      unitDistance: "م",
      unitCoins: "عملة",
      unitTimes: "مرة",
      goals: {
        distance: { title: "أسبوع الماراثون", desc: (t) => "اركض " + t + " م في أي عالم هذا الأسبوع" },
        coins: { title: "جامع العملات", desc: (t) => "اجمع " + t + " عملة هذا الأسبوع" },
        jumps: { title: "سيد القفز", desc: (t) => "اقفز " + t + " مرة هذا الأسبوع" },
        dashes: { title: "شيطان الاندفاع", desc: (t) => "اندفع " + t + " مرة هذا الأسبوع" },
        missions: { title: "صائد المهام", desc: (t) => "أكمل " + t + " مهمة يومية هذا الأسبوع" }
      }
    }
  };
  function getWeeklyGoalWeekKey(date) {
    const d = date instanceof Date ? date : new Date();
    const utcMid = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    const dayNum = Math.floor(utcMid / 864e5);
    return "w" + Math.floor((dayNum + 3) / 7);
  }
  function createWeeklyGoalsState(weekKey, carry) {
    return {
      weekKey,
      goals: WEEKLY_GOALS_DEFS.map((g) => ({ id: g.id, type: g.type, target: g.target, progress: 0, completed: false, claimed: false, rewardCoins: g.rewardCoins })),
      totalCompleted: carry ? Math.max(0, Math.floor(Number(carry.totalCompleted) || 0)) : 0,
      weeksAllDone: carry ? Math.max(0, Math.floor(Number(carry.weeksAllDone) || 0)) : 0,
      allDoneThisWeek: false
    };
  }
  function normalizeWeeklyGoalsState(raw, weekKey) {
    if (!raw || raw.weekKey !== weekKey || !Array.isArray(raw.goals)) {
      return createWeeklyGoalsState(weekKey, raw || {});
    }
    const goals = WEEKLY_GOALS_DEFS.map((def) => {
      const old = raw.goals.find((g) => g && g.id === def.id) || {};
      const progress = Math.max(0, Math.min(def.target, Math.floor(Number(old.progress) || 0)));
      const completed = Boolean(old.completed) || progress >= def.target;
      return { id: def.id, type: def.type, target: def.target, progress: completed ? def.target : progress, completed, claimed: Boolean(old.claimed) && completed, rewardCoins: def.rewardCoins };
    });
    return {
      weekKey,
      goals,
      totalCompleted: Math.max(0, Math.floor(Number(raw.totalCompleted) || 0)),
      weeksAllDone: Math.max(0, Math.floor(Number(raw.weeksAllDone) || 0)),
      allDoneThisWeek: Boolean(raw.allDoneThisWeek)
    };
  }
  function saveWeeklyGoalsState(state) {
    try {
      safeStorageSet(WEEKLY_GOALS_STORAGE_KEY, JSON.stringify(state));
    } catch {
    }
  }
  function loadWeeklyGoalsState(weekKey = getWeeklyGoalWeekKey()) {
    try {
      const raw = safeStorageGet(WEEKLY_GOALS_STORAGE_KEY);
      if (raw) {
        const normalized = normalizeWeeklyGoalsState(JSON.parse(raw), weekKey);
        saveWeeklyGoalsState(normalized);
        return normalized;
      }
    } catch {
    }
    const fresh = createWeeklyGoalsState(weekKey);
    saveWeeklyGoalsState(fresh);
    return fresh;
  }
  function resetWeeklyGoalsState(weekKey = getWeeklyGoalWeekKey()) {
    const fresh = createWeeklyGoalsState(weekKey);
    saveWeeklyGoalsState(fresh);
    return fresh;
  }
  function stepWeeklyGoalsState(prevState, update, weekKey = getWeeklyGoalWeekKey()) {
    const base = normalizeWeeklyGoalsState(prevState, weekKey);
    const newlyCompleted = [];
    let changed = false;
    const goals = base.goals.map((g) => {
      if (g.completed) return g;
      let delta = 0;
      if (g.type === "distance") delta = update.distance || 0;
      else if (g.type === "coins") delta = update.coins || 0;
      else if (g.type === "jumps") delta = update.jumps || 0;
      else if (g.type === "dashes") delta = update.dashes || 0;
      else if (g.type === "missions") delta = update.missions || 0;
      if (delta <= 0) return g;
      changed = true;
      const progress = Math.min(g.target, Math.round(g.progress + delta));
      if (progress >= g.target) {
        const done = { ...g, progress: g.target, completed: true };
        newlyCompleted.push(done);
        return done;
      }
      return { ...g, progress };
    });
    if (!changed) return { state: base, newlyCompleted: [], changed: false };
    const totalCompleted = base.totalCompleted + newlyCompleted.length;
    let weeksAllDone = base.weeksAllDone;
    let allDoneThisWeek = base.allDoneThisWeek;
    const allDone = goals.every((g) => g.completed);
    if (allDone && !allDoneThisWeek) {
      allDoneThisWeek = true;
      weeksAllDone += 1;
    }
    return { state: { weekKey: base.weekKey, goals, totalCompleted, weeksAllDone, allDoneThisWeek }, newlyCompleted, changed: true };
  }
  function claimWeeklyGoalReward(state, goalId) {
    let reward = 0;
    const goals = state.goals.map((g) => {
      if (g.id === goalId && g.completed && !g.claimed) {
        reward = g.rewardCoins;
        return { ...g, claimed: true };
      }
      return g;
    });
    return { state: { ...state, goals }, reward };
  }
  function getWeeklyGoalMeta(goal) {
    return WEEKLY_GOALS_DEFS.find((d) => d.id === goal.id) || WEEKLY_GOALS_DEFS[0];
  }
  function formatLocalizedWeeklyGoal(goal, lang) {
    const table = WEEKLY_GOALS_I18N[lang] || WEEKLY_GOALS_I18N.en;
    const copy = table.goals[goal.type] || table.goals.distance;
    const unit = goal.type === "distance" ? table.unitDistance : goal.type === "coins" ? table.unitCoins : table.unitTimes;
    return { title: copy.title, desc: copy.desc(goal.target), unit };
  }
  function getEffectiveSpinnerWeights(spinCount = 0) {`);

// ---- 2.2 badges: catalog ----
add(
  "v3-badges-catalog",
`    { id: "b40", name: "ETERNAL RUNNER", desc: "Run 300s in Infinite Runner.", icon: "\\u{1F308}", rarity: "legendary", max: 300 }
  ];
  var ARCADE_BADGE_ID_SET`,
`    { id: "b40", name: "ETERNAL RUNNER", desc: "Run 300s in Infinite Runner.", icon: "\\u{1F308}", rarity: "legendary", max: 300 },
    { id: "b41", name: "GOAL GETTER", desc: "Complete every weekly goal in one week.", icon: "\\u{1F3AF}", rarity: "epic", max: 1 },
    { id: "b42", name: "WEEKLY CHAMPION", desc: "Complete 20 weekly goals in total.", icon: "\\u{1F3C6}", rarity: "legendary", max: 20 }
  ];
  var ARCADE_BADGE_ID_SET`);

// ---- 2.3 badges: stats ----
add(
  "v3-badges-stats-start",
`  function buildBadgeStats(input) {
    const career = input.careerStats || {};
    const n = (value) => Math.max(0, Number.isFinite(Number(value)) ? Number(value) : 0);
`,
`  function buildBadgeStats(input) {
    const career = input.careerStats || {};
    const n = (value) => Math.max(0, Number.isFinite(Number(value)) ? Number(value) : 0);
    let weeklyGoalSummary = { totalCompleted: 0, weeksAllDone: 0 };
    try {
      weeklyGoalSummary = loadWeeklyGoalsState();
    } catch {
    }
`);
add(
  "v3-badges-stats-end",
`      infiniteRunnerMaxSec: n(career.infiniteRunnerMaxSec)
    };
  }
`,
`      infiniteRunnerMaxSec: n(career.infiniteRunnerMaxSec),
      weeklyGoalsCompleted: n(weeklyGoalSummary.totalCompleted),
      weeklyGoalsWeeksDone: n(weeklyGoalSummary.weeksAllDone)
    };
  }
`);
add(
  "v3-badges-compute",
`        case "b40":
          current = Math.min(b.max, stats.infiniteRunnerMaxSec ?? 0);
          break;
      }
`,
`        case "b40":
          current = Math.min(b.max, stats.infiniteRunnerMaxSec ?? 0);
          break;
        case "b41":
          current = Math.min(b.max, stats.weeklyGoalsWeeksDone ?? 0);
          break;
        case "b42":
          current = Math.min(b.max, stats.weeklyGoalsCompleted ?? 0);
          break;
      }
`);

// ---- 2.4 badges: i18n (5 languages) ----
const BADGE_I18N_NEW = {
  en: {
    b41: { name: "GOAL GETTER", desc: "Complete every weekly goal in one week." },
    b42: { name: "WEEKLY CHAMPION", desc: "Complete 20 weekly goals in total." }
  },
  zh: {
    b41: { name: "目标达人", desc: "在一周内完成所有每周目标。" },
    b42: { name: "每周冠军", desc: "累计完成 20 个每周目标。" }
  },
  es: {
    b41: { name: "CAZAMETAS", desc: "Completa todos los objetivos semanales en una semana." },
    b42: { name: "CAMPEÓN SEMANAL", desc: "Completa 20 objetivos semanales en total." }
  },
  fr: {
    b41: { name: "CHASSEUR D'OBJECTIFS", desc: "Termine tous les objectifs hebdomadaires en une semaine." },
    b42: { name: "CHAMPION HEBDOMADAIRE", desc: "Termine 20 objectifs hebdomadaires au total." }
  },
  ar: {
    b41: { name: "صائد الأهداف", desc: "أكمل كل أهداف الأسبوع في أسبوع واحد." },
    b42: { name: "بطل الأسبوع", desc: "أكمل 20 هدفًا أسبوعيًا إجمالًا." }
  }
};
{
  const re = /^      b40: \{.*$/gm;
  const lines = SRC.match(re) || [];
  if (lines.length !== 5) throw new Error("expected 5 b40 i18n lines, found " + lines.length);
  const langs = ["en", "zh", "es", "fr", "ar"];
  langs.forEach((lang, i) => {
    const oldLine = one(lines[i], "badge-i18n-b40-" + lang);
    const n41 = BADGE_I18N_NEW[lang].b41;
    const n42 = BADGE_I18N_NEW[lang].b42;
    const newText = oldLine + ",\n      b41: { name: " + JSON.stringify(n41.name) + ", desc: " + JSON.stringify(n41.desc) + " },\n      b42: { name: " + JSON.stringify(n42.name) + ", desc: " + JSON.stringify(n42.desc) + " }";
    add("v3-badges-i18n-" + lang, oldLine, newText);
  });
}

// ---- 2.5 badges: pixel art icon cases (inserted before default in PixelBadgeIcon) ----
add(
  "v3-badges-icon",
`        default:
          return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "6", y: "6", width: "20", height: "20", fill: "#facc15" }),`,
`        case "b41":
          return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "3", y: "3", width: "26", height: "26", fill: "#0f172a" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "5", y: "5", width: "22", height: "22", fill: "#f43f5e" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "8", y: "8", width: "16", height: "16", fill: "#f8fafc" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "11", y: "11", width: "10", height: "10", fill: "#f43f5e" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "13", y: "13", width: "9", height: "9", fill: "#f43f5e" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "14", y: "14", width: "4", height: "4", fill: "#facc15" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "15", y: "15", width: "2", height: "2", fill: "#fffbeb" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "5", y: "6", width: "3", height: "2", fill: "#fda4af" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "24", y: "23", width: "2", height: "2", fill: "#fb7185" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "16", y: "15", width: "2", height: "2", fill: "#e0f2fe" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "18", y: "13", width: "3", height: "3", fill: "#38bdf8" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "21", y: "10", width: "3", height: "3", fill: "#38bdf8" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "24", y: "7", width: "3", height: "3", fill: "#7dd3fc" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "26", y: "4", width: "2", height: "2", fill: "#facc15" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "23", y: "4", width: "2", height: "2", fill: "#facc15" })
          ] });
        case "b42":
          return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "3", y: "3", width: "26", height: "26", fill: "#0f172a" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "5", y: "5", width: "22", height: "22", fill: "#1e1b4b" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "7", y: "7", width: "2", height: "2", fill: "#fde047" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "23", y: "7", width: "2", height: "2", fill: "#7dd3fc" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "7", y: "13", width: "2", height: "2", fill: "#f9a8d4" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "25", y: "15", width: "2", height: "2", fill: "#fde047" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "8", y: "12", width: "2", height: "2", fill: "#fbbf24" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "8", y: "14", width: "2", height: "2", fill: "#fde047" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "7", y: "16", width: "4", height: "5", fill: "#facc15" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "15", y: "7", width: "2", height: "2", fill: "#fde047" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "14", y: "9", width: "4", height: "12", fill: "#facc15" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "15", y: "10", width: "1", height: "7", fill: "#fef08a" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "22", y: "12", width: "2", height: "2", fill: "#fbbf24" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "22", y: "14", width: "2", height: "2", fill: "#fde047" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "21", y: "16", width: "4", height: "5", fill: "#facc15" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "11", y: "18", width: "10", height: "3", fill: "#eab308" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "7", y: "21", width: "18", height: "5", fill: "#d97706" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "8", y: "22", width: "16", height: "3", fill: "#facc15" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "9", y: "22", width: "3", height: "3", fill: "#f43f5e" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "14", y: "22", width: "4", height: "3", fill: "#38bdf8" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "21", y: "22", width: "3", height: "3", fill: "#34d399" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "8", y: "26", width: "16", height: "1", fill: "#b45309" })
          ] });
        default:
          return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "6", y: "6", width: "20", height: "20", fill: "#facc15" }),`);

// ---- 2.6 weekly goals panel renderer (inserted before DailyMissionsView) ----
add(
  "v3-weekly-panel-helper",
`  function DailyMissionsView({
    missionsState,`,
`  function prhRenderWeeklyGoalsPanel(props) {
    const weeklyGoals = props.weeklyGoals;
    if (!weeklyGoals || !Array.isArray(weeklyGoals.goals)) return null;
    const lang = props.lang;
    const t = props.t;
    const ui = props.ui;
    const wg = WEEKLY_GOALS_I18N[lang] || WEEKLY_GOALS_I18N.en;
    const jsx = import_jsx_runtime5.jsx;
    const jsxs = import_jsx_runtime5.jsxs;
    const goals = weeklyGoals.goals;
    const doneCount = goals.filter((g) => g.completed).length;
    const allDone = goals.length > 0 && doneCount >= goals.length;
    const evt = props.weeklyEvent;
    let worldName = "";
    let evtEffectText = "";
    if (evt) {
      const worldOpt = BIOME_OPTIONS.find((b) => b.id === evt.worldId);
      worldName = (BIOME_NAMES_I18N[lang] && BIOME_NAMES_I18N[lang][evt.worldId]) || (BIOME_NAMES_I18N.en && BIOME_NAMES_I18N.en[evt.worldId]) || (worldOpt && worldOpt.name) || evt.worldId;
      evtEffectText = String(t[evt.textKey] || "").replace("{WORLD}", worldName);
    }
    const showWorld = Boolean(worldName) && evtEffectText.indexOf(worldName) === -1;
    const coinShort = t.coinUnitShort || "c";
    const badgeTiles = WEEKLY_GOAL_BADGES.map((def) => {
      const value = def.statKey === "weeksAllDone" ? weeklyGoals.weeksAllDone || 0 : weeklyGoals.totalCompleted || 0;
      const progress = Math.min(def.max, value);
      const unlocked = progress >= def.max;
      const locB = getLocalizedBadge(def.id, lang);
      return jsxs("div", {
        "data-weekly-badge-id": def.id,
        "data-weekly-badge-unlocked": unlocked ? "true" : "false",
        className: "pixel-box pixel-subcard flex items-center gap-2 px-2 py-1.5 border-2 " + (unlocked ? "bg-amber-950/70 border-amber-400" : "bg-slate-950 border-slate-700"),
        children: [
          jsx("div", { className: "w-9 h-9 border-2 flex items-center justify-center shrink-0 " + (unlocked ? "bg-slate-900 border-amber-300/60" : "bg-slate-900/70 border-slate-700 grayscale-[35%]"), children: jsx(PixelBadgeIcon, { badgeId: def.id, size: 28 }) }),
          jsxs("div", { className: "flex flex-col min-w-0", children: [
            jsx("span", { className: "text-[8px] sm:text-[9px] font-black pixel-text truncate " + (unlocked ? "text-amber-300" : "text-slate-300"), children: (locB && locB.name) || def.id }),
            jsx("span", { className: "text-[7px] sm:text-[8px] pixel-text tabular-nums " + (unlocked ? "text-emerald-300" : "text-slate-400"), children: unlocked ? wg.unlockedWord : wg.lockedWord + " \\u00B7 " + progress + "/" + def.max })
          ] })
        ]
      }, def.id);
    });
    return jsxs("div", {
      id: "weekly-goals-panel",
      "data-week-key": weeklyGoals.weekKey,
      "data-weekly-goals-done": String(doneCount),
      className: "pixel-box bg-slate-900/95 border-2 border-cyan-400 p-3 sm:p-3.5 flex flex-col gap-2.5 shadow-lg shadow-cyan-950/40",
      children: [
        jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2 border-b border-cyan-500/30 pb-2", children: [
          jsxs("div", { children: [
            jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
              jsx("span", { className: "text-cyan-400 text-sm", children: "\\u{1F4C5}" }),
              jsx("span", { className: "text-xs sm:text-sm font-bold text-cyan-300 pixel-text", children: wg.title }),
              jsxs("span", { className: "px-1.5 py-0.5 bg-cyan-950/80 border border-cyan-500/60 rounded text-[9px] sm:text-[10px] text-cyan-200 font-bold pixel-text tabular-nums", children: [wg.doneLabel + ": ", doneCount, "/", goals.length] })
            ] }),
            jsx("div", { className: "text-[8px] sm:text-[9px] text-slate-300 pixel-text mt-0.5", children: wg.sub })
          ] }),
          evt && jsxs("div", { className: "pixel-box px-2.5 py-1.5 bg-slate-950 border-2 border-slate-700 text-[9px] sm:text-[10px] text-slate-300 pixel-text tabular-nums", children: [wg.endsIn, " ", jsx("strong", { className: "text-cyan-300", children: evt.daysLeft + wg.dayUnit })] })
        ] }),
        evt && jsxs("div", { id: "weekly-goal-event", "data-event-kind": evt.kind, "data-event-world": evt.worldId, className: "pixel-box px-2.5 py-2 bg-slate-950/90 border-2 flex flex-wrap items-center justify-between gap-2 text-[9px] sm:text-[10px] pixel-text font-bold", style: { borderColor: evt.accent }, children: [
          jsxs("span", { className: "flex items-center gap-1.5", children: [
            jsx("span", { "aria-hidden": "true", children: "\\u{1F30D}" }),
            jsx("span", { style: { color: evt.accent }, children: wg.eventLabel }),
            showWorld ? jsx("span", { className: "text-slate-400", children: "\\u00B7" }) : null,
            showWorld ? jsx("span", { id: "weekly-goal-event-world", className: "text-slate-100", children: worldName }) : null
          ] }),
          jsx("span", { id: "weekly-goal-event-effect", style: { color: evt.accent }, children: evtEffectText })
        ] }),
        jsx("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-1.5", children: goals.map((goal) => {
          const copy = formatLocalizedWeeklyGoal(goal, lang);
          const meta = getWeeklyGoalMeta(goal);
          const pct = Math.max(0, Math.min(100, Math.round(goal.progress / Math.max(1, goal.target) * 100)));
          const claimable = goal.completed && !goal.claimed;
          return jsxs("div", {
            "data-weekly-goal-id": goal.id,
            "data-weekly-goal-status": goal.claimed ? "claimed" : claimable ? "claimable" : "active",
            className: "pixel-box pixel-subcard px-2.5 py-2 border-2 flex flex-col gap-1.5 " + (goal.claimed ? "bg-slate-950 border-slate-800 opacity-80" : claimable ? "bg-cyan-950/60 border-cyan-300" : "bg-slate-950 border-slate-700"),
            children: [
              jsxs("div", { className: "flex items-center justify-between gap-1.5", children: [
                jsx("span", { className: "text-[9px] sm:text-[10px] font-black text-white pixel-text truncate", children: copy.title }),
                jsx("span", { className: "text-[9px] text-amber-300 pixel-text font-bold tabular-nums shrink-0", children: "+" + goal.rewardCoins + coinShort })
              ] }),
              jsx("div", { className: "text-[8px] sm:text-[9px] text-slate-300 pixel-text leading-snug", children: copy.desc }),
              jsxs("div", { className: "flex items-center gap-2", children: [
                jsx("div", { className: "flex-1 h-2.5 bg-slate-900 border border-slate-700 rounded-xs overflow-hidden", children: jsx("div", { className: "h-full " + (goal.completed ? "bg-emerald-400" : ""), style: goal.completed ? { width: pct + "%" } : { width: pct + "%", backgroundColor: meta.accent } }) }),
                jsx("span", { className: "text-[8px] sm:text-[9px] pixel-text font-bold tabular-nums shrink-0 " + (goal.completed ? "text-emerald-300" : "text-slate-300"), children: Math.floor(goal.progress) + "/" + goal.target + " " + copy.unit })
              ] }),
              claimable ? jsx("button", { type: "button", "data-weekly-claim": goal.id, onClick: () => props.onClaim(goal), className: "game-btn w-full py-1 bg-emerald-500 hover:bg-emerald-400 border-2 border-emerald-200 text-[9px] sm:text-[10px] text-slate-950 font-black pixel-text cursor-pointer", children: wg.claimWord + " +" + goal.rewardCoins + " " + (ui.coinsUpper || "COINS") }) : goal.claimed ? jsx("div", { className: "w-full py-1 bg-slate-950 border-2 border-slate-800 text-[8px] sm:text-[9px] text-slate-500 pixel-text text-center", children: "\\u2713 " + wg.claimedWord }) : jsx("div", { className: "w-full py-1 bg-slate-950 border-2 border-slate-800 text-[8px] sm:text-[9px] text-slate-400 pixel-text text-center", children: wg.activeWord + " \\u00B7 " + pct + "%" })
            ]
          }, goal.id);
        }) }),
        allDone && jsx("div", { id: "weekly-goals-all-done", className: "pixel-box px-3 py-2 bg-emerald-950 border-2 border-emerald-400 text-[10px] sm:text-xs text-emerald-200 pixel-text font-bold text-center", children: "\\u{1F3C6} " + wg.allDone }),
        jsxs("div", { id: "weekly-goal-badges", className: "flex flex-col gap-1.5 border-t border-cyan-500/30 pt-2", children: [
          jsx("span", { className: "text-[9px] text-slate-400 pixel-text", children: wg.badgesLabel }),
          jsx("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-1.5", children: badgeTiles })
        ] })
      ]
    });
  }
  function DailyMissionsView({
    missionsState,`);

// ---- 2.7 DailyMissionsView: props ----
add(
  "v3-missions-view-props",
`  function DailyMissionsView({
    missionsState,
    onMissionsUpdate,
    engine,
    lang,
    resetEpoch = 0
  }) {`,
`  function DailyMissionsView({
    missionsState,
    onMissionsUpdate,
    engine,
    lang,
    resetEpoch = 0,
    weeklyGoals = null,
    onWeeklyGoalsUpdate = null,
    weeklyEvent = null
  }) {`);

// ---- 2.8 DailyMissionsView: claim handler ----
add(
  "v3-missions-view-claim",
`    const handleClaimAll = () => {
      if (!engine) return;
      const res = claimAllStateMissionRewards(missionsState);`,
`    const handleClaimWeeklyGoal = (goal) => {
      if (!engine || !weeklyGoals || !goal || !goal.completed || goal.claimed) return;
      const res = claimWeeklyGoalReward(weeklyGoals, goal.id);
      if (res.reward > 0) {
        engine.addCoins(res.reward);
        engine.audio.jackpot();
        setRecentlyClaimedText("+" + res.reward + " " + t.coinsUpper + "!");
        saveWeeklyGoalsState(res.state);
        if (onWeeklyGoalsUpdate) onWeeklyGoalsUpdate(res.state);
        setTimeout(() => {
          setRecentlyClaimedText(null);
        }, 2500);
      }
    };
    const handleClaimAll = () => {
      if (!engine) return;
      const res = claimAllStateMissionRewards(missionsState);`);

// ---- 2.9 DailyMissionsView: render the weekly panel at the top ----
add(
  "v3-missions-view-panel",
`        children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
            "div",
            {
              id: "daily-login-calendar",`,
`        children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(prhRenderWeeklyGoalsPanel, { weeklyGoals, weeklyEvent, lang, t, ui: t, onClaim: handleClaimWeeklyGoal }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
            "div",
            {
              id: "daily-login-calendar",`);

// ---- 2.10 App: state + refresh + mission-goal effect ----
add(
  "v3-app-state",
`    const [missionsState, setMissionsState] = (0, import_react8.useState)(() => loadDailyMissionsState());
    const [resetEpoch, setResetEpoch] = (0, import_react8.useState)(0);`,
`    const [missionsState, setMissionsState] = (0, import_react8.useState)(() => loadDailyMissionsState());
    const [weeklyGoals, setWeeklyGoals] = (0, import_react8.useState)(() => loadWeeklyGoalsState());
    const lastWeeklyMissionCountRef = (0, import_react8.useRef)({ dateKey: "", count: 0 });
    (0, import_react8.useEffect)(() => {
      const refreshWeekly = () => {
        const weekKey = getWeeklyGoalWeekKey();
        setWeeklyGoals((prev) => prev && prev.weekKey === weekKey ? prev : loadWeeklyGoalsState(weekKey));
      };
      refreshWeekly();
      const timer = window.setInterval(refreshWeekly, 30000);
      return () => window.clearInterval(timer);
    }, [hud.mainMenuOpen]);
    (0, import_react8.useEffect)(() => {
      const dateKey = missionsState?.dateKey || "";
      const done = missionsState?.totalCompletedToday ?? (missionsState?.completedMissions || []).length;
      const last = lastWeeklyMissionCountRef.current;
      lastWeeklyMissionCountRef.current = { dateKey, count: done };
      if (!last.dateKey || last.dateKey !== dateKey || done <= last.count) return;
      const delta = done - last.count;
      setWeeklyGoals((prev) => {
        const res = stepWeeklyGoalsState(prev, { missions: delta });
        if (!res.changed) return prev;
        saveWeeklyGoalsState(res.state);
        if (res.newlyCompleted.length > 0 && engineRef.current) engineRef.current.audio.powerup();
        return res.state;
      });
    }, [missionsState?.dateKey, missionsState?.totalCompletedToday]);
    const [resetEpoch, setResetEpoch] = (0, import_react8.useState)(0);`);

// ---- 2.11 App: weekly progress from run snapshots ----
add(
  "v3-app-weekly-deltas",
`                return res.state;
              });
            }
          } else if (!snap.hasActiveRun) {`,
`                return res.state;
              });
              if (deltaDist > 0 || deltaCoins > 0 || jumpsDelta > 0 || dashesDelta > 0) {
                setWeeklyGoals((prev) => {
                  const res = stepWeeklyGoalsState(prev, { distance: deltaDist, coins: deltaCoins, jumps: jumpsDelta, dashes: dashesDelta });
                  if (!res.changed) return prev;
                  saveWeeklyGoalsState(res.state);
                  if (res.newlyCompleted.length > 0) {
                    engine.audio.powerup();
                    const activeLang = langRef.current;
                    const activeWg = WEEKLY_GOALS_I18N[activeLang] || WEEKLY_GOALS_I18N.en;
                    const activeUi = UI_STRINGS[activeLang];
                    const goalCopy = formatLocalizedWeeklyGoal(res.newlyCompleted[0], activeLang);
                    setMissionNotice(activeWg.goalDoneToast + " " + goalCopy.title + " (+" + res.newlyCompleted[0].rewardCoins + (activeUi.coinUnitShort || "c") + ")");
                    if (missionNoticeTimerRef.current) {
                      window.clearTimeout(missionNoticeTimerRef.current);
                    }
                    missionNoticeTimerRef.current = window.setTimeout(() => {
                      setMissionNotice(null);
                    }, 3800);
                  }
                  return res.state;
                });
              }
            }
          } else if (!snap.hasActiveRun) {`);

// ---- 2.12 App: reset progress also resets weekly goals ----
add(
  "v3-app-reset",
`      const freshMissions = resetDailyMissionsState(createDefaultUnlockedBiomes());
      resetDailyLoginState();`,
`      const freshMissions = resetDailyMissionsState(createDefaultUnlockedBiomes());
      setWeeklyGoals(resetWeeklyGoalsState());
      lastWeeklyMissionCountRef.current = { dateKey: "", count: 0 };
      resetDailyLoginState();`);

// ---- 2.13 App: missions tab badge count includes claimable weekly goals ----
add(
  "v3-app-tab-count",
`                            const unclaimedMissionsCount = missionsState.missions.filter((m) => m.completed && !m.claimed).length + (missionsState.completedMissions || []).filter((m) => m.completed && !m.claimed).length;`,
`                            const unclaimedMissionsCount = missionsState.missions.filter((m) => m.completed && !m.claimed).length + (missionsState.completedMissions || []).filter((m) => m.completed && !m.claimed).length + (weeklyGoals && weeklyGoals.goals ? weeklyGoals.goals.filter((g) => g.completed && !g.claimed).length : 0);`);

// ---- 2.14 App: pass weekly props to DailyMissionsView ----
add(
  "v3-app-missions-props",
`                              missionsState,
                              onMissionsUpdate: setMissionsState,
                              engine: engineRef.current,
                              coins: hud.coins,
                              lang,
                              resetEpoch
                            }`,
`                              missionsState,
                              onMissionsUpdate: setMissionsState,
                              engine: engineRef.current,
                              coins: hud.coins,
                              lang,
                              resetEpoch,
                              weeklyGoals,
                              onWeeklyGoalsUpdate: setWeeklyGoals,
                              weeklyEvent: hud.weeklyEvent
                            }`);

// ---- 2.15 App: badge reconcile effect re-runs when weekly goals change ----
add(
  "v3-app-badge-deps",
`      completedMissionsCount,
      rtcSnap?.status,
      customTab,
      resetEpoch
    ]);`,
`      completedMissionsCount,
      weeklyGoals?.totalCompleted,
      weeklyGoals?.weeksAllDone,
      rtcSnap?.status,
      customTab,
      resetEpoch
    ]);`);

// ---- 2.16 App: remove the weekly banner at the bottom of the menu ----
const OLD_BANNER = between("                        (() => {\n                          const evt = hud.weeklyEvent;\n                          if (!evt) return null;", "                        customTab === \"biomes\" && !isMpConnected && (() => {", "bottom-banner");
if (!OLD_BANNER.trimEnd().endsWith("})(),")) throw new Error("bottom banner end is not the end of the IIFE");
add("v3-app-remove-bottom-banner", OLD_BANNER, "                        null,\n");

// ════════════════════════════════════════════════════════════════════════════
// validate + write
// ════════════════════════════════════════════════════════════════════════════
for (const p of P) {
  if (p.new.includes("$")) throw new Error("dollar sign in " + p.name);
  if (SRC.split(p.old).length - 1 !== 1) throw new Error("old anchor count != 1 for " + p.name);
  if (p.old === p.new) throw new Error("no change in " + p.name);
}
const out =
  "// v3 patches (generated by build/.px/make_v3.mjs from build/.generated/entry.js).\n" +
  "// Boss Run v3 (detailed boss, hover cycle, jump-on-core only) and Weekly Goals + 2 goal badges.\n" +
  "export const V3_PATCHES = " + JSON.stringify(P, null, 2) + ";\n";
fs.writeFileSync(path.join(root, "build/v3_patches.mjs"), out);
console.log("v3 patches written:", P.length, "patches");
for (const p of P) console.log("  " + p.name + " (" + p.old.length + " -> " + p.new.length + ")");
