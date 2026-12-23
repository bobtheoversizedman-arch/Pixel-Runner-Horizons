// Generates build/boss_patches.mjs (Boss Run v2) from build/.generated/entry.js.
// Run after: node build/build.mjs (so build/.generated/entry.js is fresh).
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
  const b = SRC.indexOf(endNeedle, a);
  if (b < 0) throw new Error("missing end " + label);
  return one(SRC.slice(a, b), label);
}

// ---- old anchors -------------------------------------------------------------
const OLD_CONST = (() => {
  const a = SRC.indexOf("  var BOSS_MAX_HP = 8;");
  if (a < 0) throw new Error("missing boss constants");
  const g = "  function getBossSpeedMult(boss) { return 1 + (boss.maxHp - boss.hp) * 0.085; }\n";
  const b = SRC.indexOf(g, a);
  if (b < 0) throw new Error("missing getBossSpeedMult");
  return one(SRC.slice(a, b + g.length), "constants");
})();
const OLD_UPDATE = between("    prhUpdateBoss(dt) {\n", "    prhBossHurt() {", "updateBoss");
const OLD_DASH_COST = one(
  "      const requiredStamina = this.activeMiniGame === \"infiniteRunner\" ? 0 : DASH_STAMINA_COST * stamDrainFactor;\n",
  "dashCost"
);
const OLD_DASH_TIME = one("        this.dashTimer = 0.22;\n", "dashTime");
const OLD_HUD_WON = one("        bossWon: Boolean(this.boss && this.boss.won),\n", "hudWon");
const OLD_CHIP = one(
  "                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"span\", { className: \"text-amber-300\", children: hud.bossWon ? ui.hudBossWon || \"BOSS DEFEATED!\" : (hud.bossHp ?? 0) + \"/\" + (hud.bossMaxHp ?? 8) })",
  "chip"
);
const OLD_DRAW = (() => {
  const a = SRC.indexOf("    prhDrawBoss(ctx) {\n");
  if (a < 0) throw new Error("missing prhDrawBoss");
  const core = SRC.indexOf("// glowing core", a);
  if (core < 0) throw new Error("missing core comment");
  const endLit = "r.restore();\n    }\n";
  const b = SRC.indexOf(endLit, core);
  if (b < 0) throw new Error("missing draw end");
  return one(SRC.slice(a, b + endLit.length), "draw");
})();

// ---- new texts ---------------------------------------------------------------
const NEW_CONST = `  var BOSS_MAX_HP = 6;
  var BOSS_HIT_DIST = 88;
  var BOSS_SHOCKWAVE_EVERY = 6;
  var BOSS_BOMB_EVERY = 4.2;
  var BOSS_SCURRY_TIME = 1.7;
  var BOSS_SCURRY_SPEED = 160;
  var BOSS_DASH_REACH = 128;
  var BOSS_STOMP_REACH = 72;
  function createBossState() {
    return { hp: BOSS_MAX_HP, maxHp: BOSS_MAX_HP, x: 640, bob: 0, cooldown: 0, invuln: 0, bombTimer: 3.2, waveTimer: 4.6, waves: [], bombs: [], won: false, losing: false, hitFlash: 0, tauntTimer: 0, scurryTimer: 0, scurryDir: 1, scurryPhase: 0, scurryBase: 640, hitCount: 0, dust: [] };
  }
  function getBossSpeedMult(boss) { return 1 + (boss.maxHp - boss.hp) * 0.03; }
`;

const NEW_UPDATE = `    prhBossHitCore(source) {
      const b = this.boss;
      if (!b || b.won || b.invuln > 0) return false;
      const rx = this.getEffectiveRunnerX();
      const gy = this.groundY;
      b.hp = Math.max(0, b.hp - 1);
      b.hitCount = (b.hitCount || 0) + 1;
      b.invuln = 0.85;
      b.hitFlash = 0.35;
      this.invulnTimer = Math.max(this.invulnTimer, 0.9);
      this.trauma = Math.min(1, this.trauma + 0.45);
      this.audio.powerup();
      const label = source === "stomp" ? "STOMP!" : source === "slam" ? "SLAM!" : "CORE HIT!";
      this.floatingPopups.push({ x: b.x, y: gy - 150, text: label + " -1 (" + b.hp + "/" + b.maxHp + ")", life: 1.25, color: "#fde047" });
      for (let i = 0; i < 12; i++) {
        this.dustParticles.push({ x: b.x + (Math.random() - 0.5) * 40, y: gy - 62 + (Math.random() - 0.5) * 40, vx: (Math.random() - 0.5) * 210, vy: -30 - Math.random() * 120, life: 0.55, size: 3, trailMode: this.getActiveTrailId(), jumpMode: this.getActiveJumpParticleId(), hueIdx: i });
      }
      if (b.hp <= 0) {
        b.won = true;
        b.scurryTimer = 0;
        b.bombs.length = 0;
        b.waves.length = 0;
        this.coins += 5000;
        saveCoins(this.coins);
        this.audio.powerup();
        this.floatingPopups.push({ x: rx + 60, y: gy - 150, text: "BOSS DEFEATED! +5000 COINS", life: 3.2, color: "#facc15" });
        this.emitHud(true);
        return true;
      }
      b.scurryTimer = BOSS_SCURRY_TIME;
      b.scurryBase = b.x;
      b.scurryPhase = 0;
      b.scurryDir = b.x <= rx + 170 ? 1 : -1;
      b.bombTimer = Math.max(b.bombTimer, 2.2);
      b.waveTimer = Math.max(b.waveTimer, 3.2);
      this.emitHud(true);
      return true;
    }
    prhBossStompCheck() {
      const b = this.boss;
      if (!b || b.won || b.losing || b.invuln > 0) return false;
      if (this.jumpY < 26 || this.jumpVy > 40) return false;
      const rx = this.getEffectiveRunnerX();
      if (Math.abs(b.x - rx) > BOSS_STOMP_REACH) return false;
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
      const gap = b.x - rx;
      if (this.dashTimer > 0) {
        if (gap > -20 && gap < BOSS_DASH_REACH && b.invuln <= 0) this.prhBossHitCore("dash");
        return;
      }
      if (gap > 30 || b.invuln > 0) return;
      if (this.invulnTimer <= 0 && this.shieldActive) {
        this.shieldActive = false;
        this.invulnTimer = 1.3;
        b.invuln = 0.8;
        this.floatingPopups.push({ x: b.x, y: this.groundY - 120, text: "SHIELD BLOCKED!", life: 1.1, color: "#7dd3fc" });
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
      b.invuln = Math.max(0, b.invuln - dt);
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
      // Stomp: land on the boss while it is open.
      this.prhBossStompCheck();
      if (b.won) return;
      if (b.scurryTimer > 0) {
        // Hit reaction: the boss runs around the lane, not too fast, and stops attacking.
        b.scurryTimer = Math.max(0, b.scurryTimer - dt);
        b.scurryPhase += dt;
        const leftBound = rx + BOSS_HIT_DIST - 26;
        const rightBound = Math.max(leftBound + 90, Math.min(this.gridW - 76, rx + 300));
        b.x += b.scurryDir * BOSS_SCURRY_SPEED * dt;
        if (b.x <= leftBound) { b.x = leftBound; b.scurryDir = 1; }
        if (b.x >= rightBound) { b.x = rightBound; b.scurryDir = -1; }
        if (Math.random() < dt * 24) {
          b.dust.push({ x: b.x - b.scurryDir * 26, y: gy - 10 - Math.random() * 10, vx: -b.scurryDir * (18 + Math.random() * 30), vy: -8 - Math.random() * 22, life: 0.45, maxLife: 0.45 });
        }
        this.prhBossContact(rx);
        if (b.scurryTimer <= 0) {
          b.bombTimer = Math.max(b.bombTimer, 2.6);
          b.waveTimer = Math.max(b.waveTimer, 3.6);
          this.floatingPopups.push({ x: b.x, y: gy - 168, text: "BACK TO THE CORE!", life: 1.0, color: "#fbbf24" });
        }
        return;
      }
      // Idle: hover ahead of the runner. If the runner jumps, the boss leans in under the jump.
      const airborne = !this.gameOver && this.jumpY > 16;
      const targetX = airborne ? rx + 36 : rx + BOSS_HIT_DIST;
      const rate = airborne ? dt * 7 : dt * (2.4 + mult * 0.3);
      b.x += (targetX - b.x) * Math.min(1, rate);
      b.x = Math.max(90, Math.min(b.x, this.gridW - 54));
      // bombs: arc toward the runner and land on the ground (jump over them)
      b.bombTimer -= dt;
      if (b.bombTimer <= 0) {
        b.bombTimer = BOSS_BOMB_EVERY / mult;
        b.bombs.push({ x: b.x - 10, y: gy - 150, vy: -210, vx: (rx - b.x) / 1.15, tx: rx });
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
          this.floatingPopups.push({ x: bm.x, y: gy - 30, text: "BOOM!", life: 0.6, color: "#f97316" });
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

const NEW_DASH_COST = `      const requiredStamina = this.activeMiniGame === "infiniteRunner" || this.activeMiniGame === "bossRun" ? 0 : DASH_STAMINA_COST * stamDrainFactor;\n`;
const NEW_DASH_TIME = `        this.dashTimer = this.activeMiniGame === "bossRun" ? 0.34 : 0.22;\n`;
const NEW_HUD_WON = `        bossWon: Boolean(this.boss && this.boss.won),
        bossInvuln: Boolean(this.boss && this.boss.invuln > 0),
        bossScurry: Boolean(this.boss && this.boss.scurryTimer > 0),
        bossOpen: Boolean(this.boss && !this.boss.won && this.boss.invuln <= 0),
`;
const NEW_CHIP = `                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "text-amber-300", children: hud.bossWon ? ui.hudBossWon || "BOSS DEFEATED!" : (hud.bossHp ?? 0) + "/" + (hud.bossMaxHp ?? 6) }),
                              !hud.bossWon && /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { id: "hud-boss-hint", className: hud.bossOpen ? "text-emerald-300" : "text-slate-400", children: hud.bossOpen ? (ui.hudBossHit || "DASH THE CORE!") : "\\u2026" })`;

const NEW_DRAW = `    prhDrawBoss(ctx) {
      const b = this.boss;
      if (!b) return;
      const r = ctx || this.renderer || this.bCtx;
      if (!r) return;
      const gy = this.groundY;
      const bx = b.x;
      const by = gy - 92 + Math.sin(b.bob) * 7;
      const t = b.bob;
      const scurrying = b.scurryTimer > 0 && !b.won;
      const open = b.invuln <= 0 && !b.won && !b.losing;
      const flash = b.hitFlash > 0 && Math.floor(b.hitFlash * 30) % 2 === 0;
      const sd = b.scurryDir >= 0 ? 1 : -1;
      // arena glow under the boss
      r.save();
      r.globalAlpha = 0.2 + Math.sin(t * 2) * 0.05;
      r.fillStyle = b.won ? "#64748b" : open ? "#f97316" : "#7c3aed";
      r.beginPath();
      r.ellipse(bx, gy - 5, 96, 16, 0, 0, Math.PI * 2);
      r.fill();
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
      // aura
      r.save();
      r.globalAlpha = 0.22;
      r.fillStyle = flash ? "#fef08a" : b.won ? "#475569" : "#f97316";
      r.beginPath();
      r.ellipse(bx, by, b.won ? 66 : 78, b.won ? 66 : 78, 0, 0, Math.PI * 2);
      r.fill();
      // ground shadow
      r.globalAlpha = 0.28;
      r.fillStyle = "#000000";
      r.beginPath();
      r.ellipse(bx, gy - 5, 52, 12, 0, 0, Math.PI * 2);
      r.fill();
      r.restore();
      // scurry speed lines behind the boss
      if (scurrying) {
        r.save();
        r.globalAlpha = 0.5;
        r.strokeStyle = "#fcd34d";
        r.lineWidth = 3;
        for (let k = 0; k < 4; k++) {
          const ly = by - 26 + k * 22;
          const off = (t * 80 + k * 19) % 44;
          const sx = bx - sd * (70 + off);
          r.beginPath();
          r.moveTo(sx, ly);
          r.lineTo(sx - sd * 16, ly);
          r.stroke();
        }
        r.restore();
      }
      r.save();
      // legs (run cycle while scurrying)
      const legSwing = scurrying ? Math.sin(t * 18) * 8 : Math.sin(t * 2) * 1.5;
      r.fillStyle = flash ? "#fde68a" : "#312e81";
      r.strokeStyle = flash ? "#ffffff" : "#fb923c";
      r.lineWidth = 3;
      r.fillRect(bx - 32 + legSwing, by + 40, 20, 48);
      r.strokeRect(bx - 32 + legSwing, by + 40, 20, 48);
      r.fillRect(bx + 12 - legSwing, by + 40, 20, 48);
      r.strokeRect(bx + 12 - legSwing, by + 40, 20, 48);
      r.fillStyle = "#fde68a";
      r.fillRect(bx - 36 + legSwing, gy - 8, 28, 7);
      r.fillRect(bx + 8 - legSwing, gy - 8, 28, 7);
      // body
      r.fillStyle = flash ? "#fde68a" : b.won ? "#334155" : "#1e1b4b";
      r.fillRect(bx - 46, by - 40, 92, 84);
      r.strokeStyle = flash ? "#ffffff" : b.won ? "#64748b" : "#fb923c";
      r.lineWidth = 4;
      r.strokeRect(bx - 46, by - 40, 92, 84);
      // armor plates and rivets
      r.fillStyle = flash ? "#fef3c7" : b.won ? "#475569" : "#312e81";
      r.fillRect(bx - 40, by - 34, 80, 10);
      r.fillRect(bx - 42, by + 40, 84, 8);
      r.fillStyle = "#fb923c";
      for (let k = 0; k < 4; k++) r.fillRect(bx - 34 + k * 22, by - 32, 4, 4);
      // belly cracks
      r.strokeStyle = "rgba(251,146,60,0.55)";
      r.lineWidth = 1.5;
      r.beginPath();
      r.moveTo(bx - 36, by - 14);
      r.lineTo(bx - 20, by - 4);
      r.lineTo(bx - 34, by + 8);
      r.moveTo(bx + 36, by - 12);
      r.lineTo(bx + 22, by - 2);
      r.lineTo(bx + 34, by + 10);
      r.stroke();
      r.strokeStyle = "#fb923c";
      r.lineWidth = 4;
      // horns
      r.fillStyle = flash ? "#ffffff" : "#fb923c";
      r.beginPath();
      r.moveTo(bx - 46, by - 40);
      r.lineTo(bx - 64, by - 78);
      r.lineTo(bx - 26, by - 52);
      r.closePath();
      r.fill();
      r.beginPath();
      r.moveTo(bx + 46, by - 40);
      r.lineTo(bx + 64, by - 78);
      r.lineTo(bx + 26, by - 52);
      r.closePath();
      r.fill();
      r.fillStyle = "#fde68a";
      r.beginPath();
      r.moveTo(bx - 58, by - 70);
      r.lineTo(bx - 64, by - 78);
      r.lineTo(bx - 54, by - 73);
      r.closePath();
      r.fill();
      r.beginPath();
      r.moveTo(bx + 58, by - 70);
      r.lineTo(bx + 64, by - 78);
      r.lineTo(bx + 54, by - 73);
      r.closePath();
      r.fill();
      // eyes (angry brows, eyes follow the runner)
      const lookX = this.getEffectiveRunnerX() < bx ? -2 : 2;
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
        r.fillStyle = flash ? "#ffffff" : "#fef08a";
        r.fillRect(bx - 30, by - 24, 20, 12);
        r.fillRect(bx + 10, by - 24, 20, 12);
        r.fillStyle = open ? "#111827" : "#475569";
        r.fillRect(bx - 22 + lookX, by - 22, 7, 7);
        r.fillRect(bx + 12 + lookX, by - 22, 7, 7);
        r.fillStyle = "#fb923c";
        r.beginPath();
        r.moveTo(bx - 32, by - 30);
        r.lineTo(bx - 8, by - 24);
        r.lineTo(bx - 8, by - 20);
        r.lineTo(bx - 32, by - 26);
        r.closePath();
        r.fill();
        r.beginPath();
        r.moveTo(bx + 32, by - 30);
        r.lineTo(bx + 8, by - 24);
        r.lineTo(bx + 8, by - 20);
        r.lineTo(bx + 32, by - 26);
        r.closePath();
        r.fill();
      }
      // mouth with teeth
      r.fillStyle = "#0f172a";
      r.fillRect(bx - 22, by + 2, 44, 14);
      r.fillStyle = "#f8fafc";
      for (let k = 0; k < 5; k++) r.fillRect(bx - 20 + k * 9, by + 2, 5, 5);
      for (let k = 0; k < 4; k++) r.fillRect(bx - 16 + k * 9, by + 11, 5, 5);
      // glowing core (the weak point)
      const pulse = 0.6 + Math.sin(t * 3) * 0.4;
      const coreY = by + 30;
      if (b.won) {
        r.globalAlpha = 0.8;
        r.fillStyle = "#475569";
        r.beginPath();
        r.arc(bx, coreY, 14, 0, Math.PI * 2);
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
        r.globalAlpha = 0.95;
        r.fillStyle = "#334155";
        r.beginPath();
        r.arc(bx, coreY, 14, 0, Math.PI * 2);
        r.fill();
        r.strokeStyle = "#94a3b8";
        r.lineWidth = 3;
        r.beginPath();
        r.arc(bx, coreY, 20, 0, Math.PI * 2);
        r.stroke();
        r.strokeStyle = "#cbd5e1";
        r.lineWidth = 2;
        for (let k = 0; k < 4; k++) {
          const ang = t * 2 + k * Math.PI / 2;
          r.beginPath();
          r.arc(bx, coreY, 26, ang, ang + 0.7);
          r.stroke();
        }
      } else {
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
        r.strokeStyle = "#fde047";
        r.lineWidth = 2;
        r.globalAlpha = 0.75 + pulse * 0.25;
        for (let k = 0; k < 4; k++) {
          const ang = t * 2.2 + k * Math.PI / 2;
          r.beginPath();
          r.arc(bx, coreY, 31, ang, ang + 0.55);
          r.stroke();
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
        for (let k = 0; k < 5; k++) {
          const ang = k * 1.2566 + b.hitFlash * 9;
          const dist = 30 + (0.35 - b.hitFlash) * 170;
          r.fillRect(bx + Math.cos(ang) * dist - 2, coreY + Math.sin(ang) * dist - 2, 4, 4);
        }
      }
      r.restore();
      // HP pips above the boss
      const pips = Math.max(1, b.maxHp);
      const pipW = 14;
      const pipGap = 4;
      const totalW = pips * pipW + (pips - 1) * pipGap;
      const px0 = bx - totalW / 2;
      const py0 = Math.max(10, gy - 196);
      r.save();
      r.fillStyle = "rgba(15,23,42,0.75)";
      r.fillRect(px0 - 5, py0 - 4, totalW + 10, 14);
      for (let k = 0; k < pips; k++) {
        const full = k < b.hp;
        r.fillStyle = full ? "#fb7185" : "#475569";
        r.fillRect(px0 + k * (pipW + pipGap), py0, pipW, 6);
        if (full) {
          r.fillStyle = "#fecdd3";
          r.fillRect(px0 + k * (pipW + pipGap), py0, pipW, 2);
        }
      }
      r.restore();
    }
`;

const P = [
  { name: "boss-v2-constants", old: OLD_CONST, new: NEW_CONST },
  { name: "boss-v2-update", old: OLD_UPDATE, new: NEW_UPDATE },
  { name: "boss-v2-dash-free", old: OLD_DASH_COST, new: NEW_DASH_COST },
  { name: "boss-v2-dash-longer", old: OLD_DASH_TIME, new: NEW_DASH_TIME },
  { name: "boss-v2-hud-fields", old: OLD_HUD_WON, new: NEW_HUD_WON },
  { name: "boss-v2-chip", old: OLD_CHIP, new: NEW_CHIP },
  { name: "boss-v2-draw", old: OLD_DRAW, new: NEW_DRAW },
];

for (const p of P) {
  if (p.new.includes("$")) throw new Error("dollar sign in " + p.name);
  if (SRC.split(p.old).length - 1 !== 1) throw new Error("old anchor count != 1 for " + p.name);
  if (p.old === p.new) throw new Error("no change in " + p.name);
}
const out =
  "// Boss Run v2 patches (generated by build/.px/make_boss.mjs from build/.generated/entry.js).\n" +
  "// They apply after the v1 Boss Run patches: easier boss, dash-to-core, stomp, scurry, detailed draw.\n" +
  "export const BOSS_V2_PATCHES = " + JSON.stringify(P, null, 2) + ";\n";
fs.writeFileSync(path.join(root, "build/boss_patches.mjs"), out);
console.log("boss patches written:", P.map((p) => p.name + "(" + p.old.length + "->" + p.new.length + ")").join(", "));
