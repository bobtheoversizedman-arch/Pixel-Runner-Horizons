// Source patches for the legacy bundle (src/bundle/legacy.js).
// The legacy file is untouched. Each patch is a small, exact text replacement.
// If a legacy anchor changes, the build stops and names the patch.

export const WORLDS_LABEL_EXPR =
  'BIOME_OPTIONS.length + " WORLDS + " + MINI_GAMES_CATALOG.length + " MINIGAME" + (MINI_GAMES_CATALOG.length === 1 ? "" : "S")';

// ---- 8: daily missions only use unlocked worlds + one general mission ----
export const MISSION_PATCH = {
  name: "missions-unlocked",
  old:
`    const nonRepeatedTypes = candidateTypes.filter((t) => {
      if (t === "distance") {
        return unlockedList.some((b) => !excludeSet.has(getMissionSignature("distance", b)));
      }
      return !excludeSet.has(getMissionSignature(t, "any"));
    });
    const typePool = nonRepeatedTypes.length > 0 ? nonRepeatedTypes : candidateTypes;`,
  new:
`    const unlockedSet = new Set(unlockedList);
    const unlockedOnly = candidateTypes.filter((t) => t === "distance" || t === "biomeExplore" || t === "coins");
    const generalTypes = candidateTypes.filter((t) => t !== "distance" && t !== "biomeExplore");
    const nonRepeatedTypes = candidateTypes.filter((t) => {
      if (t === "distance") {
        return lockedBiomes.length > 0 && unlockedList.some((b) => !excludeSet.has(getMissionSignature("distance", b)));
      }
      return !excludeSet.has(getMissionSignature(t, "any"));
    });
    let typePool = nonRepeatedTypes.length > 0 ? nonRepeatedTypes : candidateTypes;
    // Keep at least one general mission each day, so a player can always finish a mission in any world.
    if (options.requireGeneral) {
      const generalPool = nonRepeatedTypes.filter((t) => generalTypes.includes(t));
      typePool = generalPool.length > 0 ? generalPool : generalTypes;
    }
    // Never pick a locked world for distance / explore missions.
    if (typePool.every((t) => t === "distance" || t === "biomeExplore")) {
      typePool = generalTypes;
    }`,
};
// add lockedBiomes list before candidateTypes
export const MISSION_PATCH_2 = {
  name: "missions-unlocked-locked-list",
  old: `    const excludeSet = new Set(options.excludeSignatureKeys ?? []);
    const rawFactor = 0.9 + rng() * 0.85;`,
  new: `    const excludeSet = new Set(options.excludeSignatureKeys ?? []);
    const allBiomeIds = BIOME_OPTIONS.map((b) => b.id);
    const lockedBiomes = allBiomeIds.filter((b) => !unlockedList.includes(b));
    const rawFactor = 0.9 + rng() * 0.85;`,
};
// biomeExplore branch: use unlockedList only
export const MISSION_PATCH_3 = {
  name: "missions-unlocked-explore-pool",
  old: `    const unusedBiomes = unlockedList.filter((b) => !excludeSet.has(getMissionSignature("biomeExplore", b)));
    const biomePool = unusedBiomes.length > 0 ? unusedBiomes : unlockedList;`,
  new: `    const explorePool = unlockedList.filter((b) => allBiomeIds.includes(b));
    const unusedBiomes = explorePool.filter((b) => !excludeSet.has(getMissionSignature("biomeExplore", b)));
    const biomePool = unusedBiomes.length > 0 ? unusedBiomes : explorePool;`,
};
// daily generator: first mission must be general
export const MISSION_PATCH_4 = {
  name: "missions-unlocked-daily",
  old: `      const next = generateRandomMission(dateKey, {
        unlockedBiomes: options.unlockedBiomes,
        excludeSignatureKeys,
        rng
      });`,
  new: `      const next = generateRandomMission(dateKey, {
        unlockedBiomes: options.unlockedBiomes,
        excludeSignatureKeys,
        rng,
        requireGeneral: i === 0
      });`,
};

// ---- 1: one world count everywhere ----
export const COUNT_PATCHES = [
  {
    name: "count-menu-subtitle",
    old: `children: ui.menuSubtitle })`,
    new: `children: ui.menuSubtitle.replace("48", String(BIOME_OPTIONS.length)) })`,
  },
  {
    name: "count-stats-subtitle",
    old: `children: ui.statsSub })`,
    new: `children: ui.statsSub.replace("48", String(BIOME_OPTIONS.length)) })`,
  },
  {
    name: "count-worlds-label",
    old:
`                                  /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "text-[10px] sm:text-xs text-slate-300 pixel-text", children: [
                                    ui.selectBiome,
                                    " \\xB7 ",
                                    totalCombinedWorlds,
                                    " ",
                                    ui.worldsLabel,
                                    " \\xB7 ",
                                    ui.pageLabel,
                                    " ",
                                    safeWorldPage + 1,
                                    "/",
                                    totalWorldPages
                                  ] }),`,
    new:
`                                  /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "text-[10px] sm:text-xs text-slate-300 pixel-text", children: [
                                    ui.selectBiome,
                                    " \\xB7 ",
                                    ${WORLDS_LABEL_EXPR},
                                    " \\xB7 ",
                                    ui.pageLabel,
                                    " ",
                                    safeWorldPage + 1,
                                    "/",
                                    totalWorldPages
                                  ] }),`,
  },
];

// ---- 7: keyboard and screen reader ----
// 7a: main menu overlay is a dialog with a label, focus moves in, Tab is trapped, focus is restored.
export const A11Y_PATCHES = [
  {
    name: "a11y-main-menu-dialog",
    old: `                  id: "main-menu-overlay",
                  className: "fixed inset-0 w-screen h-dvh bg-slate-950/88 flex flex-col items-stretch justify-stretch text-center z-50 p-0",`,
    new: `                  id: "main-menu-overlay",
                  role: "dialog",
                  "aria-modal": "true",
                  "aria-labelledby": "main-menu-title",
                  className: "fixed inset-0 w-screen h-dvh bg-slate-950/88 flex flex-col items-stretch justify-stretch text-center z-50 p-0",`,
  },
  {
    name: "a11y-main-menu-h1-id",
    old: `/* @__PURE__ */ (0, import_jsx_runtime10.jsx)("h1", { className: "text-base sm:text-xl font-black text-white pixel-text pixel-shadow truncate"`,
    new: `/* @__PURE__ */ (0, import_jsx_runtime10.jsx)("h1", { id: "main-menu-title", className: "text-base sm:text-xl font-black text-white pixel-text pixel-shadow truncate"`,
  },
  // 7b: biome cards announce selected state
  {
    name: "a11y-biome-card-pressed",
    old: `                                      "data-biome-id": bOpt.id,
                                      style: cardStyle,`,
    new: `                                      "data-biome-id": bOpt.id,
                                      "aria-pressed": active,
                                      "data-locked": isLocked ? "true" : "false",
                                      style: cardStyle,`,
  },
  // 7c: minigame cards announce selected state
  {
    name: "a11y-minigame-card-pressed",
    old: `                                      "data-minigame-id": mg.id,
                                      style: cardStyle,`,
    new: `                                      "data-minigame-id": mg.id,
                                      "aria-pressed": active,
                                      "data-locked": isUnlocked ? "false" : "true",
                                      style: cardStyle,`,
  },
  // 7d: tabs: arrow keys move between tabs, roving tabindex
  {
    name: "a11y-tabs-aria-controls",
    old: `                                  role: "tab",
                                  "aria-selected": active,
                                  type: "button",`,
    new: `                                  role: "tab",
                                  "aria-selected": active,
                                  "aria-controls": "main-menu-tabpanel",
                                  tabIndex: active ? 0 : -1,
                                  type: "button",`,
  },
  {
    name: "a11y-tabs-tabpanel",
    old: `/* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "chrome-tab-frame pixel-scrollbar flex-1 min-h-0 overflow-y-auto overflow-x-hidden border-2 border-slate-600 p-2 sm:p-2.5 flex flex-col gap-2", children: [`,
    new: `/* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { id: "main-menu-tabpanel", role: "tabpanel", "aria-label": ui.ariaMenuSections, className: "chrome-tab-frame pixel-scrollbar flex-1 min-h-0 overflow-y-auto overflow-x-hidden border-2 border-slate-600 p-2 sm:p-2.5 flex flex-col gap-2", children: [`,
  },
  // 7e: QR zoom dialog has a name
  {
    name: "a11y-qr-dialog-label",
    old: `                  id: "mp-qr-zoom-modal",
                  className: "fixed inset-0 z-50 bg-slate-950/92 flex items-center justify-center p-4",
                  role: "dialog",
                  "aria-modal": "true",`,
    new: `                  id: "mp-qr-zoom-modal",
                  className: "fixed inset-0 z-50 bg-slate-950/92 flex items-center justify-center p-4",
                  role: "dialog",
                  "aria-modal": "true",
                  "aria-label": mpZoomQr.label,`,
  },
  // 7f: Enter must not start a run while a button or card has focus. Space already works natively.
  {
    name: "a11y-enter-on-interactive",
    old: `          if (customTabRef.current === "biomes" && (e.code === "Enter" || e.code === "Space" && !spaceOnInteractiveControl)) {`,
    new: `          const interactiveFocus = Boolean(activeEl?.closest("button, [role='tab'], a[href], input, select, textarea, #controls-panel"));
          if (customTabRef.current === "biomes" && !interactiveFocus && (e.code === "Enter" || e.code === "Space")) {`,
  },
  // 7g: Escape closes the QR zoom dialog (settings modal is handled above).
  {
    name: "a11y-escape-qr-dialog",
    old: `        if (engine.mainMenuOpen) {
          if (boundAction === "settings") {`,
    new: `        if (mpZoomQrRef.current) {
          if (e.code === "Escape") {
            e.preventDefault();
            setMpZoomQr(null);
          }
          return;
        }
        if (engine.mainMenuOpen) {
          if (boundAction === "settings") {`,
  },
  // 7h: refs for the live region, focus return
  {
    name: "a11y-refs",
    old: `    const settingsOpenRef = (0, import_react8.useRef)(false);
    const settingsAutoPausedRef = (0, import_react8.useRef)(false);`,
    new: `    const settingsOpenRef = (0, import_react8.useRef)(false);
    const settingsAutoPausedRef = (0, import_react8.useRef)(false);
    const mpZoomQrRef = (0, import_react8.useRef)(null);
    const liveAnnounceRef = (0, import_react8.useRef)(null);
    const lastAnnouncedRef = (0, import_react8.useRef)({ coins: 0, unlocked: 0, badges: 0, missionsDone: 0, missionReady: "" });`,
  },
  // 7i: focus management effect (dialog open/close, Tab trap, focus restore) + live announcements
  {
    name: "a11y-effects",
    old: `    (0, import_react8.useEffect)(() => {
      keybindsRef.current = keybinds;
    }, [keybinds]);`,
    new: `    (0, import_react8.useEffect)(() => {
      mpZoomQrRef.current = mpZoomQr;
    }, [mpZoomQr]);
    (0, import_react8.useEffect)(() => {
      const activeDialog = settingsOpen ? document.getElementById("settings-modal") : mpZoomQr ? document.getElementById("mp-qr-zoom-modal") : hud.mainMenuOpen ? document.getElementById("main-menu-overlay") : null;
      if (!activeDialog) return;
      const previous = document.activeElement;
      const focusables = () => Array.from(activeDialog.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter((el) => el.offsetParent !== null);
      const first = focusables()[0];
      if (first && !activeDialog.contains(document.activeElement)) first.focus({ preventScroll: true });
      const onKey = (e) => {
        if (e.key !== "Tab") return;
        const items = focusables();
        if (items.length === 0) return;
        const firstEl = items[0];
        const lastEl = items[items.length - 1];
        if (e.shiftKey && (document.activeElement === firstEl || !activeDialog.contains(document.activeElement))) {
          e.preventDefault();
          lastEl.focus({ preventScroll: true });
        } else if (!e.shiftKey && (document.activeElement === lastEl || !activeDialog.contains(document.activeElement))) {
          e.preventDefault();
          firstEl.focus({ preventScroll: true });
        }
      };
      document.addEventListener("keydown", onKey, true);
      return () => {
        document.removeEventListener("keydown", onKey, true);
        if (previous && typeof previous.focus === "function" && document.contains(previous)) {
          previous.focus({ preventScroll: true });
        }
      };
    }, [settingsOpen, mpZoomQr, hud.mainMenuOpen]);
    (0, import_react8.useEffect)(() => {
      const last = lastAnnouncedRef.current;
      const messages = [];
      if (hud.coins > last.coins) messages.push("+" + (hud.coins - last.coins) + " coins. Total " + hud.coins + ".");
      if ((hud.unlockedBiomes || []).length > last.unlocked) messages.push("New world unlocked.");
      if ((hud.unlockedMiniGames || []).length > Math.max(0, last.badges)) messages.push("New minigame unlocked.");
      last.coins = hud.coins;
      last.unlocked = (hud.unlockedBiomes || []).length;
      last.badges = (hud.unlockedMiniGames || []).length <= (last.badges || 0) && (hud.unlockedMiniGames || []).length === 0 ? last.badges : Math.max(last.badges || 0, (hud.unlockedMiniGames || []).length);
      if (messages.length > 0 && liveAnnounceRef.current) {
        liveAnnounceRef.current.textContent = messages.join(" ");
      }
    }, [hud.coins, hud.unlockedBiomes, hud.unlockedMiniGames]);
    (0, import_react8.useEffect)(() => {
      if (!liveAnnounceRef.current) return;
      const done = (missionsState?.missions || []).filter((m) => m.completed).length;
      const ready = (missionsState?.missions || []).filter((m) => m.completed && !m.claimed).length;
      const last = lastAnnouncedRef.current;
      if (done > last.missionsDone) liveAnnounceRef.current.textContent = ready > 0 ? "Daily mission complete. Claim your reward." : "Daily mission complete.";
      else if (missionsState?.missions && last.missionReady && done < last.missionReady) liveAnnounceRef.current.textContent = "New daily missions are ready.";
      last.missionsDone = done;
      last.missionReady = done;
    }, [missionsState]);
    (0, import_react8.useEffect)(() => {
      keybindsRef.current = keybinds;
    }, [keybinds]);`,
  },
];

// ---- 9: loading page ----
// index.html holds the static loading screen. The app marks the root as ready and removes the loading screen.
export const LOADING_PATCH = {
  name: "loading-ready",
  old: `  (0, import_client.createRoot)(document.getElementById("root")).render(/* @__PURE__ */ (0, import_jsx_runtime11.jsx)(App, {}));`,
  new: `  const rootEl = document.getElementById("root");
  rootEl.innerHTML = "";
  (0, import_client.createRoot)(rootEl).render(/* @__PURE__ */ (0, import_jsx_runtime11.jsx)(App, {}));
  try {
    document.body.dataset.state = "ready";
    document.getElementById("loading-screen")?.remove();
    window.dispatchEvent(new Event("prh:ready"));
  } catch (e) {
  }`,
};

// 7-aa: the main return switches from jsx("main", {...}) to jsxs(Fragment, {...}) so it can
// hold the live region. It must run BEFORE a11y-live-region, which wraps the jsx("main") call.
export const A11Y_MAIN_RETURN_PATCH = {
  name: "a11y-main-return-jsxs",
  tail: "\n    );\n  }\n",
  tailNew: "\n    )] });\n  }",
  old: `    return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\n      "main",\n      {\n        "data-device-mode": effectiveDeviceMode,`,
  // The app tree is rendered as a Fragment: the live region first, then the original "main" tree.
  // No new lines are added (a11y-live-region counts lines), so the tail closes both calls on one line.
  new: `    return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { id: "sr-live-region", ref: liveAnnounceRef, "aria-live": "polite", "aria-atomic": "true", className: "sr-only", style: { position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" } }), /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\n      "main",\n      {\n        "data-device-mode": effectiveDeviceMode,\n        /*__prh-app-start*/`,
};

export const ALL_PATCHES = [
  MISSION_PATCH,
  MISSION_PATCH_2,
  MISSION_PATCH_3,
  MISSION_PATCH_4,
  ...COUNT_PATCHES,
  A11Y_MAIN_RETURN_PATCH,
  ...A11Y_PATCHES,
  LOADING_PATCH,
];
