// Build script for Pixel Runner Horizons.
// Runs with: node build/build.mjs
//
// It reads src/bundle/legacy.js (the old single-file bundle), removes the bundled
// copies of React, ReactDOM, qrcode and jsQR, and lets esbuild use the packages
// from node_modules instead. Then it applies the source patches from
// build/patches.mjs and writes game.js and styles.css.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { ALL_PATCHES } from "./patches.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const write = (p, s) => fs.writeFileSync(path.join(root, p), s);

// ---- 1. Cut the legacy bundle into parts -------------------------------------
let legacy = read("src/bundle/legacy.js");
const open = legacy.indexOf("(() => {");
const close = legacy.indexOf("/*! Bundled license information:");
if (close < 0) throw new Error("Cannot find the license footer of the legacy bundle.");
if (open < 0 || close < 0 || close < open) throw new Error("Cannot find the legacy bundle wrapper.");

const legacyBanner = legacy.slice(0, open).replace(/\r?\n$/, "\n");
const header = legacyBanner + "(() => {";
const body = legacy.slice(open + "(() => {".length, close);

// The bundled npm code is everything before the first real source anchor.
const srcStart = body.indexOf("\n  // src/main.tsx\n");
if (srcStart < 0) throw new Error("Cannot find the first source anchor in the legacy bundle.");
const src = body.slice(srcStart);

// The legacy code calls require_react(), require_react_dom(), require_jsx_runtime(),
// require_client(), require_browser() (qrcode) and require_jsQR() (jsQR). These
// helpers were created by the old bundler. We re-create them with real imports.
const importBlock = `\n  // ── npm packages (replaces the old bundled copies) ────────────────────────
  const __toESM = (mod, isNodeMode) => {
    if (mod && mod.__esModule) return mod;
    const out = {};
    if (mod != null) for (const key of Object.keys(mod)) if (key !== "default") out[key] = mod[key];
    out.default = mod;
    return out;
  };
  // The old bundler made this function for import.meta.env; it is called many times.
  function init_define_import_meta_env() {}
  const __legacyReact = __toESM(React, 1);
  const __legacyReactDom = __toESM(ReactDOM, 1);
  const __legacyJsx = __toESM(JsxRuntime, 1);
  function require_react() { return __legacyReact; }
  function require_react_dom() { return __legacyReactDom; }
  function require_jsx_runtime() { return __legacyJsx; }
  function require_client() { return ReactDomClient; }
  function require_browser() { return QRCode; }
  function require_jsQR() { return jsQR; }
`;
const importNames = `import * as React from "react";
import * as ReactDOM from "react-dom";
import * as JsxRuntime from "react/jsx-runtime";
import * as ReactDomClient from "react-dom/client";
import * as QRCode from "qrcode";
import jsQR from "jsqr";
`;

// The old top comment copies the license texts of React. Keep it short.
const newHeader = "(() => {\n";

let code = importBlock + src;
// note: importBlock references names imported at the top of the generated entry file
// (see bundleInput below). esbuild keeps the imports at top level.

// ---- 2. Apply the source patches ----------------------------------------------
const log = [];
for (const patch of ALL_PATCHES) {
  const count = code.split(patch.old).length - 1;
  if (count !== 1) {
    let head = "";
    for (const ch of patch.old.slice(0, 80)) head += ch === "\n" ? "\\n" : ch === " " ? "_" : ch;
    throw new Error(`[patch ${patch.name}] expected exactly 1 match, found ${count}.\nAnchor: ${head}`);
  }
  const atOld = code.indexOf(patch.old);
  code = code.slice(0, atOld) + patch.new + code.slice(atOld + patch.old.length);
  // Replacements are literal text: make sure "$" in the new text is never read as a pattern.
  if (patch.new.includes("$")) throw new Error(`[patch ${patch.name}] new text contains "$".`);
  if (patch.tail) {
    // Find the end of the App return after the patched call and close the outer call there.
    const endText = patch.tail;
    const endAt = code.indexOf(endText, code.indexOf(patch.new, atOld) + patch.new.length - 60);
    if (endAt < 0) throw new Error(`[patch ${patch.name}] end of App return not found.`);
    code = code.slice(0, endAt) + patch.tailNew + code.slice(endAt + endText.length);
  }
  log.push(patch.name);
}

// ---- 3. Write the generated entry and bundle it -------------------------------
const genDir = path.join(root, "build", ".generated");
fs.mkdirSync(genDir, { recursive: true });
const entry = path.join(genDir, "entry.js");
const exportTail = `\n  return { generateRandomMission, generateDailyMissions, BIOME_OPTIONS, MINI_GAMES_CATALOG, DEFAULT_UNLOCKED_BIOMES };\n})();\n`;
// keep a hook for the test build only: expose nothing on window in the browser build.
const testHook = process.env.PRH_TEST_BUILD === "1"
  ? `\n  window.__prhTest = { generateRandomMission, generateDailyMissions, BIOME_OPTIONS, MINI_GAMES_CATALOG, DEFAULT_UNLOCKED_BIOMES, getWeeklyEvent, PRH_PETS, PixelRunnerEngine, BOSS_MAX_HP };\n`
  : "";
// code (the first tail of it) ends with "})();\n" - that is the close of the legacy IIFE.
// Cut it from the PATCHED code, not from src, so every patch is kept. We close our own IIFE below.
const entryHead = importBlock;
const bodyCode = code.slice(entryHead.length);
const appClose = "})();\n";
const closeAt = bodyCode.lastIndexOf(appClose);
if (closeAt < 0) throw new Error("Cannot find the app close in the patched source.");
const srcCode = bodyCode.slice(0, closeAt);
const entrySource = `${importNames}\n(() => {\n${importBlock}${srcCode}${testHook}\n})();\n`;
fs.writeFileSync(entry, entrySource);

const outfile = process.env.PRH_OUTFILE || path.join(root, "game.js");
// Bundle the npm packages first, then add our code as plain IIFE functions.
// The legacy bundle has its own helper names, so it must not be in the minify
// scope: otherwise esbuild can give our helper the same short name as an old helper.
const pkgDir = path.join(genDir, "pkg");
fs.mkdirSync(pkgDir, { recursive: true });
const runtimeEntry = `
${importNames}
window.__prhRuntime = {
  React, ReactDOM, JsxRuntime, ReactDomClient, QRCode, jsQR,
};
`;
fs.writeFileSync(path.join(genDir, "runtime.js"), runtimeEntry);
await build({
  entryPoints: [path.join(genDir, "runtime.js")],
  absWorkingDir: root,
  bundle: true,
  format: "iife",
  target: ["es2020"],
  minify: true,
  legalComments: "none",
  charset: "utf8",
  write: false,
  logLevel: "warning",
}).then((r) => fs.writeFileSync(path.join(pkgDir, "runtime.js"), r.outputFiles[0].text));
const runtimeCode = fs.readFileSync(path.join(pkgDir, "runtime.js"), "utf8");

// Bundle the npm packages first (their own scope). Then the game code is put in
// a function and reads the packages from its arguments. This keeps React's
// internal names away from the game's names (a game variable could shadow a
// React helper, e.g. a useRef named the same as React's event helper).
const runtimeHead = `  function init_define_import_meta_env() {}\n  const __legacyReact = __toESM(React, 1);\n`;
const entryBody = srcCode.replace(importNames, "");
// Put the game code in a function: the npm code is passed in as arguments.
const gameFn = `({ React, ReactDOM, JsxRuntime, ReactDomClient, QRCode, jsQR }) => {\n${importBlock.replace("const __legacyReact = __toESM(React, 1);", runtimeHead)}${entryBody}${testHook}\n}\n`;
const entryPlain = `(${gameFn})(window.__prhRuntime);\n`;
// Minify only; esbuild keeps the names in the arguments.
const gameCode = await build({
  stdin: { contents: entryPlain, resolveDir: root, sourcefile: "game.js", loader: "js" },
  absWorkingDir: root,
  bundle: false,
  format: "iife",
  target: ["es2020"],
  minify: true,
  minifyIdentifiers: false,
  legalComments: "none",
  charset: "utf8",
  write: false,
  logLevel: "warning",
}).then((r) => r.outputFiles[0].text);
fs.writeFileSync(outfile, runtimeCode + "\n" + gameCode);

// ---- 3b. Check the output: every patched change must be in game.js ------------
const outCode = fs.readFileSync(outfile, "utf8");
// The build is minified, so string values stay but local names change.
const mustContain = [
  ["7 live region", "sr-live-region"],
  ["7 dialog label", "main-menu-title"],
  ["9 loading screen hand-off", "prh:ready"],
  ["8 general daily mission", "across your runs"],
  ["1 world count", "MINIGAME\""],
  ["10 magic pets", "pixel_runner_pets_v1"],
  ["10 boss run", "bossRun"],
  ["10 boss run normal obstacles", "activeMiniGame!==\"bossRun\"&&("],
  ["10 boss duck blocks bomb", "jumpY<34&&!this.isDucking&&this.invulnTimer<=0"],
  ["10 weekly goals", "weekly-goals-panel"],
  ["10 weekly goal badges", "weekly-goal-badges"],
  ["10 weekly goal badges data", "pixel_runner_weekly_goals_v1"],
  ["10 volume control", "pixel_runner_volume_v1"],
  ["11 pixel emoji runtime", "prh-px-emoji"],
  ["11 pet 50x50 face", "prh-px-emoji-face"],
  ["11 pet rank badge", "pet-rank-"],
  ["11 pet description", "petNovaLong"],
  ["12 tutorial runtime", "prh-tutorial-overlay"],
  ["12 tutorial seen key", "pixel_runner_tutorial_seen_v1"],
  ["12 tutorial overlay css class", "prh-tut-card"],
  ["12 tutorial reset hook", "reset-progress"],
  ["12 tutorial first visit", "first-visit"],
  ["12 tutorial menu button", "btn-open-tutorial"],
  ["12 tutorial real picture page 1", "tutorial-art/01-first-run.png"],
  ["12 tutorial real picture boss", "tutorial-art/07-boss-run.png"],
  ["12 tutorial real picture logo", "tutorial-art/runner.png"],
  ["12 tutorial picture element", "prh-tut-art"],
  ["12 tutorial audio hook name", "__prhTutorial"],
  ["13 crack egg trex speed ramp", /Math\.max\(0,[A-Za-z_$]+-1\)\*\.24/],
  ["13 dino chase visible on screen", "rgba(214, 197, 160, "],
  ["13 dino chase closer start", "?150:126"],
  ["13 dino chase dash escape", "?1.75:"],
  ["13 dino chase retrigger 8s", "?4:8"],
  ["13 dash timer ticks down", "dashTimer=Math.max(0,this.dashTimer-"],
  ["13 dino chase first 3s", /dinoChase=[A-Za-z_$]+\(3\)/],
  ["13 dino chase steam puffs", "rgba(226, 232, 240, "],
  ["13 crack egg trex run animation speed", "Math.min(1.2,(this.lastSpeedScale||1)-1)"],
  ["13 bee chase speed ramp", /Math\.max\(0,[A-Za-z_$]+\/Math\.max\(\.25,[A-Za-z_$]+\.baseSpeedMult\)-1\)\*\.24/],
  ["13 bee chase hud speed", /Math\.round\(\([A-Za-z_$]+\(this\.beeChase\.hits\)\+[A-Za-z_$]+\)\*100\)/],
  ["13 bee chase run animation speed", /this\.beeChase,[A-Za-z_$]+\*\(1\+Math\.max\(0,Math\.min\(1\.2,\(this\.lastSpeedScale\|\|1\)-1\)\)\*\.9\)\)/],
  ["13 dash key repeat ignored", /\.repeat\|\|[A-Za-z_$]+\.triggerDash\(\)/],
  ["13 dash buffer cleared on blur", /clearHeldInputs\(\)\{this\.jumpHeld=!1,this\.dashBufferTimer=0/],
  ["13 phone button layout default", 'deviceMode:"auto",touchMode:"both",buttonSize:"medium",buttonLayout:"jump-left",swapHands:!0'],
  ["13 phone button layout load", /\.buttonLayout==="jump-left"\|\|[A-Za-z_$]+\.buttonLayout==="dash-left"\|\|[A-Za-z_$]+\.buttonLayout==="all-right"\|\|[A-Za-z_$]+\.buttonLayout==="all-left"/],
  ["13 phone button layout attr", '"data-button-layout":'],
  ["13 phone button layout options", '{id:"jump-left",label:'],
  ["13 phone button layout all right", '{id:"all-right",label:'],
  ["13 phone button layout all left", '{id:"all-left",label:'],
  ["13 phone button layout saved choice", /buttonLayout:[A-Za-z_$]+\.id,swapHands:[A-Za-z_$]+\.id==="jump-left"/],
  ["13 phone button layout i18n", 'phoneHandsAllRight:"ALL BUTTONS RIGHT",phoneHandsAllLeft:"ALL BUTTONS LEFT"'],
  ["13 runner one third of the screen", /Math\.round\([A-Za-z_$]+\/3\);return\{gridW:[A-Za-z_$]+,gridH:[A-Za-z_$]+,groundY:[A-Za-z_$]+,runnerX:[A-Za-z_$]+\}/],
  ["13 vr backwards day night same speed", /\.045\/[A-Za-z0-9_$]+\*[A-Za-z0-9_$]+\*\([A-Za-z0-9_$]+==="vrBackwards"\?-1:1\)/],
  ["13 vr backwards full day length", /[A-Za-z0-9_$]+==="vrBackwards"\?[A-Za-z0-9_$]+-Math\.floor\(\([A-Za-z0-9_$]+\([A-Za-z0-9_$]+\)-[a-z0-9_$]+\)\/[A-Za-z0-9_$]+\):Math\.floor\([a-z0-9_$]+\/[A-Za-z0-9_$]+\)\+1/],
  ["13 pet mochi data", 'id:"mochi",nameKey:"petMochi"'],
  ["13 pet blaze data", 'id:"blaze",nameKey:"petBlaze"'],
  ["13 pet mochi stamina power", 'kind==="stamina"'],
  ["13 pet blaze guard power", 'kind==="guard"'],
  ["13 pet mochi name", 'petMochi:"MOCHI THE LUCKY CAT"'],
  ["13 pet blaze name", 'petBlaze:"BLAZE THE BABY DRAGON"'],
  ["13 pet mochi long description", 'petMochiLong:"Every 8 seconds it tops up your stamina'],
  ["13 pet blaze long description", 'petBlazeLong:"Every 25 seconds it wraps you in dragon fire'],
  ["13 pet mochi face", '"U+1f431"'],
  ["13 pet blaze face", '"U+1f409"'],
  ["13 pet runs behind the runner", "this.prhDrawEquippedPet("],
  ["13 pet always behind the runner", /Math\.round\([A-Za-z0-9_$]+\)-17-[A-Za-z0-9_$]+/],
  ["13 pet four frame run cycle 12 fps", "this.animTime*12"],
  ["13 pet full body animal sprites", "#3b1305"],
  ["13 pet full body sprite on cards", "prh-pet-animal"],
  ["13 boss trex fire bomb spit", "spitFlash"],
  ["13 boss fireball windup", "spitWindup"],
  ["13 boss fireball launch", "spitFlash=.3"],
  ["13 boss fireball blast overlay", "prhDrawBossBlast"],
  ["13 boss reward first kill", "pixel_runner_boss_kills_v1"],
  ["13 boss reward repeat 500", "?500:5e3"],
  ["13 boss reward text", "the first time and +500 coins after that"],
  ["13 boss tips say fire bombs", "FIRE BOMBS AND SHOCKWAVES"],
  ["13 boss no war bomber", "score>40&&this.activeMiniGame!==\"bossRun\""],
  ["13 boss card says fire bombs", "spits fire bombs and sends shockwaves"],
];
// index.html holds the loading screen script and must keep the 2 second minimum and zoom support.
const outHtml = read("index.html");
const mustContainHtml = [
  ["9 loading screen markup", "loading-screen"],
  ["9 loading screen 2 s minimum", "MIN_LOAD_MS"],
  ["9 loading screen ready event", "prh:ready"],
  ["4 zoom allowed in viewport", "user-scalable=yes"],
  ["favicon ico link", "favicon.ico"],
  ["favicon svg link", "favicon.svg"],
];
const missingHtml = mustContainHtml.filter(([, k]) => !outHtml.includes(k)).map(([n]) => n);
if (missingHtml.length > 0) throw new Error("index.html is missing patched changes: " + missingHtml.join(", "));
// The icons stop the browser's automatic /favicon.ico 404, so the files must exist.
for (const iconFile of ["favicon.ico", "favicon.svg"]) {
  if (!fs.existsSync(path.join(root, iconFile))) throw new Error(iconFile + " is missing. Run node build/.px/make_favicon.mjs.");
}
const missing = mustContain.filter(([, k]) => (k instanceof RegExp ? !k.test(outCode) : !outCode.includes(k))).map(([n]) => n);
if (missing.length > 0) throw new Error("game.js is missing patched changes: " + missing.join(", "));

// ---- 4. Styles: compiled Tailwind file + our small add-on ---------------------
const addonMarker = "/* ===== Pixel Runner add-on styles (src/addon.css) ===== */";
const stylesNow = read("styles.css");
// Tailwind part = everything before the add-on marker. The add-on part is always re-read from src/addon.css.
const tailwind = (stylesNow.includes(addonMarker) ? stylesNow.slice(0, stylesNow.indexOf(addonMarker)) : stylesNow).trimEnd();
write("styles.css", `${tailwind}\n\n${addonMarker}\n${read("src/addon.css")}`);
// The phone-landscape compact layout rules must be in the served stylesheet.
const stylesOut = read("styles.css");
const mustContainCss = [
  ["14 phone landscape media query", "@media (orientation: landscape) and (max-height: 480px)"],
  ["14 phone landscape tabs wrap", "flex-wrap: wrap !important;\n    overflow: visible !important;"],
  ["14 phone landscape tutorial compact", "#prh-tutorial-overlay.prh-tut-overlay { padding: 4px !important; }"],
  ["14 phone landscape death screen compact", "#death-page-card { max-width: 560px !important;"],
  ["15 touch dash above duck", "#mobile-touch-controls > div:first-child {\n  flex-direction: column !important;"],
  ["16 phone touch controls left to right", "main[data-device-mode=\"phone\"] #mobile-touch-controls {\n  direction: ltr !important;"],
  ["17 phone button layout jump left", "#mobile-touch-controls[data-button-layout=\"jump-left\"] {\n  flex-direction: row-reverse !important;\n  justify-content: space-between !important;"],
  ["17 phone button layout dash left", "#mobile-touch-controls[data-button-layout=\"dash-left\"] {\n  flex-direction: row !important;\n  justify-content: space-between !important;"],
  ["17 phone button layout all right", "#mobile-touch-controls[data-button-layout=\"all-right\"] {\n  flex-direction: row-reverse !important;\n  justify-content: flex-start !important;"],
  ["17 phone button layout all left", "#mobile-touch-controls[data-button-layout=\"all-left\"] {\n  flex-direction: row !important;\n  justify-content: flex-start !important;"],
];
const missingCss = mustContainCss.filter(([, k]) => !stylesOut.includes(k)).map(([n]) => n);
if (missingCss.length > 0) throw new Error("styles.css is missing the phone landscape styles: " + missingCss.join(", "));

const size = (fs.statSync(outfile).size / (1024 * 1024)).toFixed(2);
console.log(`game.js built: ${size} MB, ${log.length} patches applied, ${entrySource.split("\n").length} source lines`);
