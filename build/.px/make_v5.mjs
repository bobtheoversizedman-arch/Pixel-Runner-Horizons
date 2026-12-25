// Generates build/v5_patches.mjs from build/.generated/entry.js (205-patch state, after V4).
// Run after: node build/build.mjs (before adding V5 to build/patches.mjs).
// It adds the "How to Play" tutorial (real game pictures in tutorial-art/ + pixel icons):
//   - opens by itself on the first visit (no seen flag in storage)
//   - opens again after RESET PROGRESS (resetAllProgress)
//   - HOW TO PLAY button in the main menu header
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TUT_TEXT } from "./tutorial_text.mjs";
import { TUT_CUSTOM_SPRITES, TUT_ICON_MAP, TUT_GAME_SPRITES } from "./tutorial_art.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SRC = fs.readFileSync(path.join(root, "build/.generated/entry.js"), "utf8");

// This generator expects the 205-patch state. Stop with a clear message if not.
if (!SRC.includes('this.activeMiniGame !== "bossRun" && (jungleQuake')) {
  throw new Error("entry.js is not in the 205-patch state (V4 Boss Run patch missing). Run the build first.");
}
if (!SRC.includes("jumpY < 34 && !this.isDucking && this.invulnTimer <= 0")) {
  throw new Error("entry.js is not in the 205-patch state (V4 duck patch missing). Run the build first.");
}

// ---- 1. Collect the pixel art ---------------------------------------------------
const spriteFile = JSON.parse(fs.readFileSync(path.join(root, "build/.px/sprites.json"), "utf8"));
const SP = {};
for (const name of TUT_GAME_SPRITES) {
  const d = spriteFile[name];
  if (!d || !d.r || !d.cols || !d.p) throw new Error("game sprite missing in sprites.json: " + name);
  SP[name] = { p: d.p, cols: d.cols, r: d.r };
}
for (const [name, d] of Object.entries(TUT_CUSTOM_SPRITES)) {
  if (SP[name]) throw new Error("custom sprite name clash: " + name);
  SP[name] = d;
}
for (const [icon, srcName] of Object.entries(TUT_ICON_MAP)) {
  if (!SP[srcName]) throw new Error("icon source sprite missing: " + icon + " -> " + srcName);
  SP["ico_" + icon] = SP[srcName];
}
for (const lang of Object.keys(TUT_TEXT)) {
  const T = TUT_TEXT[lang];
  if (!Array.isArray(T.pages) || T.pages.length !== 8) throw new Error("tutorial text must have 8 pages: " + lang);
  if (T.pages.length !== T.artCaptions.length) throw new Error("art caption count mismatch: " + lang);
  for (const page of T.pages) {
    for (const b of page.bullets) {
      if (!TUT_ICON_MAP[b.icon]) throw new Error("unknown tutorial icon '" + b.icon + "' in " + lang);
    }
  }
}

// Real game pictures: 8 page pictures (same order as the pages) + the runner logo.
const TUT_IMAGES = {
  logo: "tutorial-art/runner.png",
  pages: [
    "tutorial-art/01-first-run.png",
    "tutorial-art/02-moves.png",
    "tutorial-art/03-hazards.png",
    "tutorial-art/04-meters.png",
    "tutorial-art/05-upgrades.png",
    "tutorial-art/06-missions.png",
    "tutorial-art/07-boss-run.png",
    "tutorial-art/08-ready.png",
  ],
};
for (const rel of [TUT_IMAGES.logo, ...TUT_IMAGES.pages]) {
  const file = path.join(root, rel);
  if (!fs.existsSync(file) || fs.statSync(file).size < 1000) throw new Error("tutorial picture missing or empty: " + rel);
}

// ---- 2. Build the runtime block -------------------------------------------------
const runtime = fs.readFileSync(path.join(root, "build/.px/tutorial_runtime.js"), "utf8").trimEnd();
const dataLine = "  var PRH_TUT_TEXT = " + JSON.stringify(TUT_TEXT) + ";\n  var PRH_TUT_SPRITES = " + JSON.stringify(SP) + ";\n  var PRH_TUT_IMAGES = " + JSON.stringify(TUT_IMAGES) + ";\n";
const BLOCK =
  "\n  // \u2500\u2500 PRH TUTORIAL (v5) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\n" +
  "  // How to Play guide with real game pictures (tutorial-art/). First visit: prhTutorialBoot opens it from the bottom of this block.\n" +
  "  // Reset progress: resetAllProgress calls prhTutorialOpen(\"reset\"). Menu button: btn-open-tutorial.\n" +
  dataLine +
  runtime +
  "\n\n";
if (BLOCK.includes("$")) throw new Error("tutorial block contains a dollar sign (patches cannot contain it)");

const P = [];
function add(name, oldText, newText) {
  if (typeof oldText !== "string" || typeof newText !== "string") throw new Error("bad patch " + name);
  if (newText.includes("$")) throw new Error("dollar sign in " + name);
  if (oldText === newText) throw new Error("no change in " + name);
  if (SRC.split(oldText).length - 1 !== 1) throw new Error("old anchor count != 1 for " + name + " (found " + (SRC.split(oldText).length - 1) + ")");
  P.push({ name, old: oldText, new: newText });
}

// ---- 3. Runtime block before App() ----------------------------------------------
const APP_HEAD = `  function App() {\n    const stageRef = (0, import_react8.useRef)(null);\n`;
add("v5-tutorial-runtime", APP_HEAD, BLOCK + APP_HEAD);

// ---- 4. Reset progress shows the tutorial again ---------------------------------
const RESET_OLD = `      this.audio.shopEquip();\n    }\n    openMainMenu() {`;
const RESET_NEW = `      this.audio.shopEquip();\n      try {\n        safeStorageRemove(PRH_TUT_SEEN_KEY);\n      } catch (e) {\n      }\n      try {\n        var prhCloseSettings = document.getElementById("btn-close-settings");\n        if (prhCloseSettings) prhCloseSettings.click();\n      } catch (e) {\n      }\n      window.setTimeout(function () {\n        try {\n          prhTutorialOpen("reset-progress");\n        } catch (e) {\n        }\n      }, 90);\n    }\n    openMainMenu() {`;
add("v5-tutorial-reset-hook", RESET_OLD, RESET_NEW);

// ---- 5. HOW TO PLAY button in the menu utility bar ------------------------------
const MENU_OLD = `                                children: [\n                                  /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\n                                    "button",\n                                    {\n                                      id: "btn-fullscreen",`;
const MENU_NEW = `                                children: [\n                                  /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\n                                    "button",\n                                    {\n                                      id: "btn-open-tutorial",\n                                      type: "button",\n                                      title: prhTutorialText(lang).openTitle,\n                                      onClick: (e) => {\n                                        e.currentTarget.blur();\n                                        prhTutorialOpen("menu");\n                                      },\n                                      className: "game-btn px-2.5 py-1.5 bg-amber-900 hover:bg-amber-800 border-2 border-amber-400 text-amber-100 text-[9px] sm:text-[10px] cursor-pointer pixel-text font-bold inline-flex items-center gap-1.5 whitespace-nowrap",\n                                      children: ["? ", prhTutorialText(lang).openBtn]\n                                    }\n                                  ),\n                                  /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\n                                    "button",\n                                    {\n                                      id: "btn-fullscreen",`;
add("v5-tutorial-menu-button", MENU_OLD, MENU_NEW);

// ---- validate + write ------------------------------------------------------------
for (const p of P) {
  if (p.new.includes("$")) throw new Error("dollar sign in " + p.name);
  if (SRC.split(p.old).length - 1 !== 1) throw new Error("old anchor count != 1 for " + p.name);
  if (p.old === p.new) throw new Error("no change in " + p.name);
}
const out =
  "// v5 patches (generated by build/.px/make_v5.mjs from build/.generated/entry.js).\n" +
  "// Pixel-art How to Play tutorial: first visit + reset progress + menu button.\n" +
  "export const V5_PATCHES = " + JSON.stringify(P, null, 2) + ";\n";
fs.writeFileSync(path.join(root, "build/v5_patches.mjs"), out);
console.log("v5 patches written:", P.length, "patches,", Math.round(BLOCK.length / 1024), "KB runtime block");
for (const p of P) console.log("  " + p.name + " (" + p.old.length + " -> " + p.new.length + ")");
