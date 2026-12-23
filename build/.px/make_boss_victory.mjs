// Generates build/boss_victory_patches.mjs (Boss Run victory screen) from build/.generated/entry.js.
// Run after: node build/build.mjs, so build/.generated/entry.js already has Boss Run v2 applied.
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

const OLD_KILL = one(`      if (b.hp <= 0) {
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
`, "kill block");

const OLD_OVERLAY = one(`                const poseId = hud.deathSummary.deathPose || "bugEyes";
                const localizedDeath = formatLocalizedDeathDetails(
`, "death overlay head");

const NEW_KILL = `      if (b.hp <= 0) {
        b.won = true;
        b.scurryTimer = 0;
        b.bombs.length = 0;
        b.waves.length = 0;
        this.coins += 5000;
        saveCoins(this.coins);
        this.audio.powerup();
        this.audio.stopMusicImmediately();
        this.floatingPopups.push({ x: rx + 60, y: gy - 150, text: "BOSS DEFEATED! +5000 COINS", life: 3.2, color: "#facc15" });
        // Victory: end the run and show the victory screen (+5000 coins, play again or menu).
        const finalScoreInt = Math.floor(this.score);
        const finalRunDistanceM = scrollPxToMeters(this.runScrollDist);
        const mgId = this.activeMiniGame;
        if (mgId) {
          if (finalScoreInt > (this.miniGameBestScores[mgId] || 0)) {
            this.miniGameBestScores[mgId] = finalScoreInt;
            this.dirtyMiniGameBestScore = true;
          }
          if (finalRunDistanceM > (this.miniGameBestDistances[mgId] || 0)) {
            this.miniGameBestDistances[mgId] = finalRunDistanceM;
            this.dirtyMiniGameBestDist = true;
          }
          if (this.dayNumber > (this.miniGameBestDays[mgId] || 0)) {
            this.miniGameBestDays[mgId] = this.dayNumber;
            this.dirtyMiniGameBestDay = true;
          }
        }
        this.gameOver = true;
        this.hasActiveRun = false;
        this.isDucking = false;
        this.jumpHeld = false;
        this.dashTimer = 0;
        this.dashBufferTimer = 0;
        this.paused = false;
        this.mainMenuOpen = false;
        this.deathPose = null;
        this.deathSummary = {
          bossVictory: true,
          badge: "BOSS RUN",
          message: "BOSS DEFEATED! +5000 COINS",
          tip: "DASH OR STOMP THE CORE. JUMP OVER BOMBS AND SHOCKWAVES.",
          reportKey: "minigame_bossRun",
          deathPose: null,
          dayNumber: this.dayNumber,
          distanceM: finalRunDistanceM,
          finalScore: finalScoreInt,
          hiScore: Math.floor(this.hiScore),
          biome: this.biome,
          coinsEarned: 5000
        };
        this.sceneDirty = true;
        this.flushPendingPersistence(true);
        pokiNotifyGameplayStop();
        this.emitHud(true);
        return true;
      }
`;

const NEW_OVERLAY = `                const poseId = hud.deathSummary.deathPose || "bugEyes";
                if (hud.deathSummary.bossVictory) {
                  const rewardCoins = hud.deathSummary.coinsEarned ?? 5000;
                  return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                    "div",
                    {
                      id: "boss-victory-overlay",
                      role: "dialog",
                      "aria-modal": "true",
                      "aria-labelledby": "boss-victory-title",
                      className: "absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-3 sm:p-4 text-center z-40 overflow-y-auto",
                      children: /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
                        "div",
                        {
                          id: "boss-victory-card",
                          dir: langMeta.dir,
                          className: "pixel-panel death-card-animate w-full max-w-xs sm:max-w-sm border-2 border-amber-400 bg-slate-950 p-4 flex flex-col items-center gap-2.5",
                          children: [
                            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "text-[10px] sm:text-xs font-black text-orange-300 pixel-text tracking-widest", children: "BOSS RUN" }),
                            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "text-sm sm:text-base text-yellow-300 pixel-text pixel-shadow tracking-[0.3em]", "aria-hidden": "true", children: "\\u2605 \\u2605 \\u2605" }),
                            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                              "div",
                              {
                                id: "boss-victory-title",
                                className: "text-lg sm:text-2xl font-black text-amber-300 pixel-text pixel-shadow tracking-wider leading-tight",
                                children: ui.hudBossWon || "BOSS DEFEATED!"
                              }
                            ),
                            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
                              "div",
                              {
                                id: "boss-victory-reward",
                                className: "pixel-box w-full bg-amber-950/80 border-2 border-amber-400 px-3 py-2 flex flex-col items-center gap-0.5",
                                children: [
                                  /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { id: "boss-victory-coins", className: "text-2xl sm:text-3xl font-black text-yellow-300 pixel-text pixel-shadow tabular-nums whitespace-nowrap", children: "+" + rewardCoins }),
                                  /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "text-[9px] sm:text-[10px] font-bold text-amber-200 pixel-text tracking-widest", children: ui.coinsUpper || "COINS" })
                                ]
                              }
                            ),
                            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
                              "div",
                              {
                                className: "w-full flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2 pt-1",
                                children: [
                                  /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                                    "button",
                                    {
                                      id: "btn-boss-victory-restart",
                                      type: "button",
                                      onClick: (e) => {
                                        e.currentTarget.blur();
                                        engineRef.current?.startMiniGame("bossRun");
                                        engineRef.current?.audio.powerup();
                                      },
                                      className: "game-btn flex-1 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-black border-2 border-emerald-200 cursor-pointer pixel-text whitespace-nowrap",
                                      children: ui.playAgain || "PLAY AGAIN"
                                    }
                                  ),
                                  /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                                    "button",
                                    {
                                      id: "btn-boss-victory-menu",
                                      type: "button",
                                      onClick: (e) => {
                                        e.currentTarget.blur();
                                        engineRef.current?.openMainMenu();
                                      },
                                      className: "game-btn flex-1 px-4 py-2 bg-sky-900 hover:bg-sky-800 text-sky-100 text-xs sm:text-sm font-black border-2 border-sky-400 cursor-pointer pixel-text whitespace-nowrap",
                                      children: ui.toMenu || "To Menu"
                                    }
                                  )
                                ]
                              }
                            )
                          ]
                        }
                      )
                    }
                  );
                }
                const localizedDeath = formatLocalizedDeathDetails(
`;

const P = [
  { name: "boss-victory-kill", old: OLD_KILL, new: NEW_KILL },
  { name: "boss-victory-screen", old: OLD_OVERLAY, new: NEW_OVERLAY }
];
for (const p of P) {
  if (p.new.includes("$")) throw new Error("dollar sign in " + p.name);
  if (SRC.split(p.old).length - 1 !== 1) throw new Error("old anchor count != 1 for " + p.name);
}
const out =
  "// Boss Run victory screen patches (generated by build/.px/make_boss_victory.mjs).\n" +
  "// Killing the boss ends the run and shows +5000 coins with Play Again and To Menu buttons.\n" +
  "export const BOSS_VICTORY_PATCHES = " + JSON.stringify(P, null, 2) + ";\n";
fs.writeFileSync(path.join(root, "build/boss_victory_patches.mjs"), out);
console.log("victory patches written:", P.map((p) => p.name + "(" + p.old.length + "->" + p.new.length + ")").join(", "));
