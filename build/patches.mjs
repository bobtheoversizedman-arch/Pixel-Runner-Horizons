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
    // The loading screen script listens for prh:ready and keeps the screen for at least 2 seconds.
    document.body.dataset.state = "ready";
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

// ---- 10: magic pets, boss run, weekly event, volume control, clearer multiplayer errors, i18n ----
const FEATURE_PATCHES = [
  {
    name: "i18n-keys-en",
    old: "      rarityLabels: {\n        common: \"COMMON\",\n        rare: \"RARE\",\n        epic: \"EPIC\",\n        legendary: \"LEGENDARY\"\n      }",
    new: "      rarityLabels: {\n        common: \"COMMON\",\n        rare: \"RARE\",\n        epic: \"EPIC\",\n        legendary: \"LEGENDARY\",\n      petsTitle: \"MAGIC PETS\",\n      petsDesc: \"PETS GIVE POWERS EVERY RUN. BUY THEM WITH COINS. ONLY ONE PET IS ACTIVE.\",\n      petEquip: \"ACTIVATE\",\n      petEquipped: \"ACTIVE\",\n      petUnequip: \"REMOVE\",\n      petOwned: \"OWNED\",\n      petNone: \"NO PET ACTIVE\",\n      petLumi: \"LUMI THE PIXIE FOX\",\n      petSparki: \"SPARKI THE LIGHTNING BIRD\",\n      petRipple: \"RIPPLE THE WATER SPRITE\",\n      petBruno: \"BRUNO THE VOLCANO BEAR\",\n      petNova: \"NOVA THE STAR PHOENIX\",\n      petLumiDesc: \"SPAWNS A COIN EVERY 6 SECONDS\",\n      petSparkiDesc: \"SPAWNS A MAGNET EVERY 14 SECONDS\",\n      petRippleDesc: \"SPAWNS WATER / FOOD EVERY 10 SECONDS\",\n      petBrunoDesc: \"FILLS ALL HOLES NEAR YOU\",\n      petNovaDesc: \"SPAWNS A HEART EVERY 30 SECONDS \\u00b7 SHIELD EVERY 24 SECONDS\",\n      petNotEnough: \"NOT ENOUGH COINS\",\n      petBought: \"PET ACTIVATED\",\n      petLane: \"PETS\",\n      petHintInRun: \"GIVES\",\n      bossTitle: \"BOSS RUN\",\n      bossTag: \"20000 COINS \\u00b7 MEGA BOSS\",\n      bossDesc: \"Run, dodge and dash to break the Mega Boss. Hit its weak point 8 times to win!\",\n      bossTwist: \"The boss throws bombs and sends shockwaves. Dash into its glowing core to damage it. Every hit speeds it up.\",\n      bossHp: \"BOSS\",\n      bossName: \"MEGA BOSS\",\n      hudBossHp: \"BOSS\",\n      hudBossHit: \"DASH THE CORE!\",\n      hudBossWon: \"BOSS DEFEATED!\",\n      bossWinText: \"BOSS DEFEATED! +5000 COINS BONUS\",\n      bossDeath: \"THE MEGA BOSS CRUSHED YOU!\",\n      eventBanner: \"WEEKLY EVENT\",\n      eventCoin: \"DOUBLE COINS IN {WORLD}\",\n      eventNoHoles: \"NO HOLES IN {WORLD}\",\n      eventHearts: \"MORE HEARTS IN {WORLD}\",\n      eventEnds: \"ENDS IN\",\n      eventDayUnit: \"D\",\n      }",
  },
  {
    name: "i18n-keys-zh",
    old: "      rarityLabels: {\n        common: \"\\u666E\\u901A\",\n        rare: \"\\u7A00\\u6709\",\n        epic: \"\\u53F2\\u8BD7\",\n        legendary: \"\\u4F20\\u8BF4\"\n      }",
    new: "      rarityLabels: {\n        common: \"\\u666E\\u901A\",\n        rare: \"\\u7A00\\u6709\",\n        epic: \"\\u53F2\\u8BD7\",\n        legendary: \"\\u4F20\\u8BF4\",\n      petsTitle: \"\\u9b54\\u6cd5\\u5ba0\\u7269\",\n      petsDesc: \"\\u5ba0\\u7269\\u6bcf\\u6b21\\u5f00\\u5c40\\u90fd\\u4f1a\\u63d0\\u4f9b\\u80fd\\u529b\\u3002\\u7528\\u91d1\\u5e01\\u8d2d\\u4e70\\uff0c\\u53ea\\u80fd\\u6fc0\\u6d3b\\u4e00\\u53ea\\u3002\",\n      petEquip: \"\\u6fc0\\u6d3b\",\n      petEquipped: \"\\u5df2\\u6fc0\\u6d3b\",\n      petUnequip: \"\\u5378\\u4e0b\",\n      petOwned: \"\\u5df2\\u62e5\\u6709\",\n      petNone: \"\\u672a\\u6fc0\\u6d3b\\u5ba0\\u7269\",\n      petLumi: \"\\u50cf\\u7d20\\u5c0f\\u72d0 LUMI\",\n      petSparki: \"\\u95ea\\u7535\\u9e1f SPARKI\",\n      petRipple: \"\\u6c34\\u7cbe\\u7075 RIPPLE\",\n      petBruno: \"\\u706b\\u5c71\\u718a BRUNO\",\n      petNova: \"\\u661f\\u51e4\\u51f0 NOVA\",\n      petLumiDesc: \"\\u6bcf 6 \\u79d2\\u751f\\u6210 1 \\u679a\\u91d1\\u5e01\",\n      petSparkiDesc: \"\\u6bcf 14 \\u79d2\\u751f\\u6210 1 \\u4e2a\\u78c1\\u94c1\",\n      petRippleDesc: \"\\u6bcf 10 \\u79d2\\u751f\\u6210 1 \\u4efd\\u6c34\\u6216\\u98df\\u7269\",\n      petBrunoDesc: \"\\u586b\\u5e73\\u4f60\\u9644\\u8fd1\\u7684\\u6df1\\u5751\",\n      petNovaDesc: \"\\u6bcf 30 \\u79d2\\u751f\\u6210 1 \\u9897\\u5fc3 \\u00b7 \\u6bcf 24 \\u79d2\\u751f\\u6210 1 \\u4e2a\\u62a4\\u76fe\",\n      petNotEnough: \"\\u91d1\\u5e01\\u4e0d\\u8db3\",\n      petBought: \"\\u5ba0\\u7269\\u5df2\\u6fc0\\u6d3b\",\n      petLane: \"\\u5ba0\\u7269\",\n      petHintInRun: \"\\u63d0\\u4f9b\",\n      bossTitle: \"\\u9996\\u9886\\u6311\\u6218\",\n      bossTag: \"20000 \\u91d1\\u5e01 \\u00b7 \\u5de8\\u578b\\u9996\\u9886\",\n      bossDesc: \"\\u5954\\u8dd1\\u3001\\u95ea\\u907f\\u3001\\u51b2\\u523a\\u6765\\u51fb\\u8d25\\u5de8\\u578b\\u9996\\u9886\\u3002\\u51fb\\u4e2d\\u5f31\\u70b9 8 \\u6b21\\u5373\\u53ef\\u83b7\\u80dc\\uff01\",\n      bossTwist: \"\\u9996\\u9886\\u6295\\u63b7\\u70b8\\u5f39\\u5e76\\u91ca\\u653e\\u51b2\\u51fb\\u6ce2\\u3002\\u51b2\\u523a\\u649e\\u51fb\\u53d1\\u5149\\u6838\\u5fc3\\u5373\\u53ef\\u9020\\u6210\\u4f24\\u5bb3\\u3002\\u6bcf\\u51fb\\u4e2d\\u4e00\\u6b21\\u5b83\\u90fd\\u4f1a\\u52a0\\u901f\\u3002\",\n      bossHp: \"\\u9996\\u9886\",\n      bossName: \"\\u5de8\\u578b\\u9996\\u9886\",\n      hudBossHp: \"\\u9996\\u9886\",\n      hudBossHit: \"\\u51b2\\u523a\\u649e\\u51fb\\u6838\\u5fc3\\uff01\",\n      hudBossWon: \"\\u9996\\u9886\\u88ab\\u51fb\\u8d25\\uff01\",\n      bossWinText: \"\\u9996\\u9886\\u88ab\\u51fb\\u8d25\\uff01\\u5956\\u52b1 +5000 \\u91d1\\u5e01\",\n      bossDeath: \"\\u5de8\\u578b\\u9996\\u9886\\u628a\\u4f60\\u538b\\u6241\\u4e86\\uff01\",\n      eventBanner: \"\\u6bcf\\u5468\\u6d3b\\u52a8\",\n      eventCoin: \"{WORLD} \\u91d1\\u5e01\\u7ffb\\u500d\",\n      eventNoHoles: \"{WORLD} \\u6ca1\\u6709\\u6df1\\u5751\",\n      eventHearts: \"{WORLD} \\u66f4\\u591a\\u751f\\u547d\",\n      eventEnds: \"\\u7ed3\\u675f\\u5012\\u8ba1\\u65f6\",\n      eventDayUnit: \"\\u5929\",\n      }",
  },
  {
    name: "i18n-keys-es",
    old: "      rarityLabels: {\n        common: \"COM\\xDAN\",\n        rare: \"RARO\",\n        epic: \"\\xC9PICO\",\n        legendary: \"LEGENDARIO\"\n      }",
    new: "      rarityLabels: {\n        common: \"COM\\xDAN\",\n        rare: \"RARO\",\n        epic: \"\\xC9PICO\",\n        legendary: \"LEGENDARIO\",\n      petsTitle: \"MASCOTAS M\\u00c1GICAS\",\n      petsDesc: \"LAS MASCOTAS DAN PODERES EN CADA CARRERA. C\\u00d3MPRALAS CON MONEDAS. SOLO UNA ACTIVA.\",\n      petEquip: \"ACTIVAR\",\n      petEquipped: \"ACTIVO\",\n      petUnequip: \"QUITAR\",\n      petOwned: \"EN POSESI\\u00d3N\",\n      petNone: \"SIN MASCOTA\",\n      petLumi: \"LUMI LA ZORRA PIXEL\",\n      petSparki: \"SPARKI EL P\\u00c1JARO REL\\u00c1MPAGO\",\n      petRipple: \"RIPPLE EL ESP\\u00cdRITU DEL AGUA\",\n      petBruno: \"BRUNO EL OSO VOLC\\u00c1N\",\n      petNova: \"NOVA EL F\\u00c9NIX ESTELAR\",\n      petLumiDesc: \"GENERA 1 MONEDA CADA 6 SEGUNDOS\",\n      petSparkiDesc: \"GENERA 1 IM\\u00c1N CADA 14 SEGUNDOS\",\n      petRippleDesc: \"GENERA AGUA / COMIDA CADA 10 SEGUNDOS\",\n      petBrunoDesc: \"RELLENA LOS AGUJEROS CERCA DE TI\",\n      petNovaDesc: \"GENERA 1 CORAZ\\u00d3N CADA 30 S Y 1 ESCUDO CADA 24 S\",\n      petNotEnough: \"NO HAY MONEDAS SUFICIENTES\",\n      petBought: \"MASCOTA ACTIVADA\",\n      petLane: \"MASCOTAS\",\n      petHintInRun: \"DA\",\n      bossTitle: \"CARRERA DEL JEFE\",\n      bossTag: \"20000 MONEDAS \\u00b7 MEGA JEFE\",\n      bossDesc: \"\\u00a1Corre, esquiva y ataca para romper al Mega Jefe! Golpea su punto d\\u00e9bil 8 veces para ganar.\",\n      bossTwist: \"El jefe lanza bombas y ondas de choque. Choca contra su n\\u00facleo brillante para da\\u00f1arlo. Cada golpe lo acelera.\",\n      bossHp: \"JEFE\",\n      bossName: \"MEGA JEFE\",\n      hudBossHp: \"JEFE\",\n      hudBossHit: \"\\u00a1EMBISTE AL N\\u00daCLEO!\",\n      hudBossWon: \"\\u00a1JEFE DERROTADO!\",\n      bossWinText: \"\\u00a1JEFE DERROTADO! +5000 MONEDAS\",\n      bossDeath: \"\\u00a1EL MEGA JEFE TE APLAST\\u00d3!\",\n      eventBanner: \"EVENTO SEMANAL\",\n      eventCoin: \"MONEDAS DOBLES EN {WORLD}\",\n      eventNoHoles: \"SIN AGUJEROS EN {WORLD}\",\n      eventHearts: \"M\\u00c1S CORAZONES EN {WORLD}\",\n      eventEnds: \"TERMINA EN\",\n      eventDayUnit: \"D\",\n      }",
  },
  {
    name: "i18n-keys-fr",
    old: "      rarityLabels: {\n        common: \"COMMUN\",\n        rare: \"RARE\",\n        epic: \"\\xC9PIQUE\",\n        legendary: \"L\\xC9GENDAIRE\"\n      }",
    new: "      rarityLabels: {\n        common: \"COMMUN\",\n        rare: \"RARE\",\n        epic: \"\\xC9PIQUE\",\n        legendary: \"L\\xC9GENDAIRE\",\n      petsTitle: \"ANIMAUX MAGIQUES\",\n      petsDesc: \"LES ANIMAUX DONNENT DES POUVOIRS \\u00c0 CHAQUE COURSE. ACH\\u00c8TE-LES AVEC DES PI\\u00c8CES. UN SEUL ACTIF.\",\n      petEquip: \"ACTIVER\",\n      petEquipped: \"ACTIF\",\n      petUnequip: \"RETIRER\",\n      petOwned: \"POSS\\u00c9D\\u00c9\",\n      petNone: \"AUCUN ANIMAL\",\n      petLumi: \"LUMI LE RENARD PIXEL\",\n      petSparki: \"SPARKI L\\u2019OISEAU \\u00c9CLAIR\",\n      petRipple: \"RIPPLE L\\u2019ESPRIT DE L\\u2019EAU\",\n      petBruno: \"BRUNO L\\u2019OURS VOLCAN\",\n      petNova: \"NOVA LE PH\\u00c9NIX \\u00c9TOIL\\u00c9\",\n      petLumiDesc: \"FAIT APPARA\\u00ceTRE 1 PI\\u00c8CE TOUTES LES 6 SECONDES\",\n      petSparkiDesc: \"FAIT APPARA\\u00ceTRE 1 AIMANT TOUTES LES 14 SECONDES\",\n      petRippleDesc: \"FAIT APPARA\\u00ceTRE EAU / NOURRITURE TOUTES LES 10 SECONDES\",\n      petBrunoDesc: \"REMPLIT LES TROUS AUTOUR DE TOI\",\n      petNovaDesc: \"FAIT APPARA\\u00ceTRE 1 C\\u0152UR TOUTES LES 30 S ET 1 BOUCLIER TOUTES LES 24 S\",\n      petNotEnough: \"PAS ASSEZ DE PI\\u00c8CES\",\n      petBought: \"ANIMAL ACTIV\\u00c9\",\n      petLane: \"ANIMAUX\",\n      petHintInRun: \"DONNE\",\n      bossTitle: \"COURSE DU BOSS\",\n      bossTag: \"20 000 PI\\u00c8CES \\u00b7 M\\u00c9GA BOSS\",\n      bossDesc: \"Cours, esquive et fonce pour battre le M\\u00e9ga Boss. Touche son point faible 8 fois pour gagner !\",\n      bossTwist: \"Le boss lance des bombes et des ondes de choc. Fonce sur son c\\u0153ur lumineux pour le blesser. Chaque touche l\\u2019acc\\u00e9l\\u00e8re.\",\n      bossHp: \"BOSS\",\n      bossName: \"M\\u00c9GA BOSS\",\n      hudBossHp: \"BOSS\",\n      hudBossHit: \"FONCE SUR LE C\\u0152UR !\",\n      hudBossWon: \"BOSS VAINCU !\",\n      bossWinText: \"BOSS VAINCU ! +5000 PI\\u00c8CES\",\n      bossDeath: \"LE M\\u00c9GA BOSS T\\u2019A \\u00c9CRAS\\u00c9 !\",\n      eventBanner: \"\\u00c9V\\u00c9NEMENT HEBDOMADAIRE\",\n      eventCoin: \"PI\\u00c8CES DOUBL\\u00c9ES DANS {WORLD}\",\n      eventNoHoles: \"SANS TROUS DANS {WORLD}\",\n      eventHearts: \"PLUS DE C\\u0152URS DANS {WORLD}\",\n      eventEnds: \"FIN DANS\",\n      eventDayUnit: \"J\",\n      }",
  },
  {
    name: "i18n-keys-ar",
    old: "      rarityLabels: {\n        common: \"\\u0639\\u0627\\u062F\\u064A\",\n        rare: \"\\u0646\\u0627\\u062F\\u0631\",\n        epic: \"\\u0645\\u0644\\u062D\\u0645\\u064A\",\n        legendary: \"\\u0623\\u0633\\u0637\\u0648\\u0631\\u064A\"\n      }",
    new: "      rarityLabels: {\n        common: \"\\u0639\\u0627\\u062F\\u064A\",\n        rare: \"\\u0646\\u0627\\u062F\\u0631\",\n        epic: \"\\u0645\\u0644\\u062D\\u0645\\u064A\",\n        legendary: \"\\u0623\\u0633\\u0637\\u0648\\u0631\\u064A\",\n      petsTitle: \"\\u0627\\u0644\\u062d\\u064a\\u0648\\u0627\\u0646\\u0627\\u062a \\u0627\\u0644\\u0623\\u0644\\u064a\\u0641\\u0629 \\u0627\\u0644\\u0633\\u062d\\u0631\\u064a\\u0629\",\n      petsDesc: \"\\u062a\\u0645\\u0646\\u062d \\u0627\\u0644\\u062d\\u064a\\u0648\\u0627\\u0646\\u0627\\u062a \\u0642\\u0648\\u0649 \\u0641\\u064a \\u0643\\u0644 \\u062c\\u0648\\u0644\\u0629. \\u0627\\u0634\\u062a\\u0631\\u0647\\u0627 \\u0628\\u0627\\u0644\\u0639\\u0645\\u0644\\u0627\\u062a. \\u0648\\u0627\\u062d\\u062f \\u0641\\u0642\\u0637 \\u064a\\u0643\\u0648\\u0646 \\u0646\\u0634\\u0637\\u0627\\u064b.\",\n      petEquip: \"\\u062a\\u0641\\u0639\\u064a\\u0644\",\n      petEquipped: \"\\u0646\\u0634\\u0637\",\n      petUnequip: \"\\u0625\\u0632\\u0627\\u0644\\u0629\",\n      petOwned: \"\\u0645\\u0645\\u0644\\u0648\\u0643\",\n      petNone: \"\\u0644\\u0627 \\u064a\\u0648\\u062c\\u062f \\u062d\\u064a\\u0648\\u0627\\u0646\",\n      petLumi: \"\\u0644\\u0648\\u0645\\u064a \\u0627\\u0644\\u062b\\u0639\\u0644\\u0628\\u0629 \\u0628\\u0643\\u0633\\u0644\",\n      petSparki: \"\\u0633\\u0628\\u0627\\u0631\\u0643\\u064a \\u0637\\u0627\\u0626\\u0631 \\u0627\\u0644\\u0628\\u0631\\u0642\",\n      petRipple: \"\\u0631\\u064a\\u0628\\u0650\\u0644 \\u0631\\u0648\\u062d \\u0627\\u0644\\u0645\\u0627\\u0621\",\n      petBruno: \"\\u0628\\u0631\\u0648\\u0646\\u0648 \\u062f\\u0628 \\u0627\\u0644\\u0628\\u0631\\u0643\\u0627\\u0646\",\n      petNova: \"\\u0646\\u0648\\u0641\\u0627 \\u0637\\u0627\\u0626\\u0631 \\u0627\\u0644\\u0641\\u064a\\u0646\\u064a\\u0642 \\u0627\\u0644\\u0646\\u062c\\u0645\\u064a\",\n      petLumiDesc: \"\\u062a\\u0646\\u062a\\u062c \\u0639\\u0645\\u0644\\u0629 \\u0643\\u0644 6 \\u062b\\u0648\\u0627\\u0646\\u064d\",\n      petSparkiDesc: \"\\u062a\\u0646\\u062a\\u062c \\u0645\\u063a\\u0646\\u0627\\u0637\\u064a\\u0633\\u0627\\u064b \\u0643\\u0644 14 \\u062b\\u0627\\u0646\\u064a\\u0629\",\n      petRippleDesc: \"\\u062a\\u0646\\u062a\\u062c \\u0645\\u0627\\u0621\\u064b \\u0623\\u0648 \\u0637\\u0639\\u0627\\u0645\\u0627\\u064b \\u0643\\u0644 10 \\u062b\\u0648\\u0627\\u0646\\u064d\",\n      petBrunoDesc: \"\\u064a\\u0645\\u0644\\u0623 \\u0627\\u0644\\u062d\\u0641\\u0631 \\u0627\\u0644\\u0642\\u0631\\u064a\\u0628\\u0629 \\u0645\\u0646\\u0643\",\n      petNovaDesc: \"\\u062a\\u0646\\u062a\\u062c \\u0642\\u0644\\u0628\\u0627\\u064b \\u0643\\u0644 30 \\u062b\\u0627\\u0646\\u064a\\u0629 \\u0648\\u062f\\u0631\\u0639\\u0627\\u064b \\u0643\\u0644 24 \\u062b\\u0627\\u0646\\u064a\\u0629\",\n      petNotEnough: \"\\u0644\\u0627 \\u062a\\u0648\\u062c\\u062f \\u0639\\u0645\\u0644\\u0627\\u062a \\u0643\\u0627\\u0641\\u064a\\u0629\",\n      petBought: \"\\u062a\\u0645 \\u062a\\u0641\\u0639\\u064a\\u0644 \\u0627\\u0644\\u062d\\u064a\\u0648\\u0627\\u0646\",\n      petLane: \"\\u0627\\u0644\\u062d\\u064a\\u0648\\u0627\\u0646\\u0627\\u062a\",\n      petHintInRun: \"\\u064a\\u0645\\u0646\\u062d\",\n      bossTitle: \"\\u0633\\u0628\\u0627\\u0642 \\u0627\\u0644\\u0632\\u0639\\u064a\\u0645\",\n      bossTag: \"20000 \\u0639\\u0645\\u0644\\u0629 \\u00b7 \\u0632\\u0639\\u064a\\u0645 \\u0636\\u062e\\u0645\",\n      bossDesc: \"\\u0627\\u0631\\u0643\\u0636 \\u0648\\u0627\\u0631\\u0627\\u0648\\u063a \\u0648\\u0627\\u0646\\u062f\\u0641\\u0639 \\u0644\\u062a\\u062d\\u0637\\u064a\\u0645 \\u0627\\u0644\\u0632\\u0639\\u064a\\u0645 \\u0627\\u0644\\u0636\\u062e\\u0645. \\u0627\\u0636\\u0631\\u0628 \\u0646\\u0642\\u0637\\u0629 \\u0636\\u0639\\u0641\\u0647 8 \\u0645\\u0631\\u0627\\u062a \\u0644\\u062a\\u0641\\u0648\\u0632!\",\n      bossTwist: \"\\u064a\\u0631\\u0645\\u064a \\u0627\\u0644\\u0632\\u0639\\u064a\\u0645 \\u0627\\u0644\\u0642\\u0646\\u0627\\u0628\\u0644 \\u0648\\u0627\\u0644\\u0645\\u0648\\u062c\\u0627\\u062a. \\u0627\\u0646\\u062f\\u0641\\u0639 \\u0625\\u0644\\u0649 \\u0642\\u0644\\u0628\\u0647 \\u0627\\u0644\\u0645\\u062a\\u0648\\u0647\\u062c \\u0644\\u0625\\u0644\\u062d\\u0627\\u0642 \\u0627\\u0644\\u0636\\u0631\\u0631. \\u0643\\u0644 \\u0636\\u0631\\u0628\\u0629 \\u062a\\u0632\\u064a\\u062f \\u0633\\u0631\\u0639\\u062a\\u0647.\",\n      bossHp: \"\\u0627\\u0644\\u0632\\u0639\\u064a\\u0645\",\n      bossName: \"\\u0627\\u0644\\u0632\\u0639\\u064a\\u0645 \\u0627\\u0644\\u0636\\u062e\\u0645\",\n      hudBossHp: \"\\u0627\\u0644\\u0632\\u0639\\u064a\\u0645\",\n      hudBossHit: \"\\u0627\\u0646\\u062f\\u0641\\u0639 \\u0646\\u062d\\u0648 \\u0627\\u0644\\u0642\\u0644\\u0628!\",\n      hudBossWon: \"\\u062a\\u0645 \\u0647\\u0632\\u064a\\u0645\\u0629 \\u0627\\u0644\\u0632\\u0639\\u064a\\u0645!\",\n      bossWinText: \"\\u062a\\u0645 \\u0647\\u0632\\u064a\\u0645\\u0629 \\u0627\\u0644\\u0632\\u0639\\u064a\\u0645! \\u0645\\u0643\\u0627\\u0641\\u0623\\u0629 +5000 \\u0639\\u0645\\u0644\\u0629\",\n      bossDeath: \"\\u0633\\u062d\\u0642\\u0643 \\u0627\\u0644\\u0632\\u0639\\u064a\\u0645 \\u0627\\u0644\\u0636\\u062e\\u0645!\",\n      eventBanner: \"\\u062d\\u062f\\u062b \\u0627\\u0644\\u0623\\u0633\\u0628\\u0648\\u0639\",\n      eventCoin: \"\\u0639\\u0645\\u0644\\u0627\\u062a \\u0645\\u0636\\u0627\\u0639\\u0641\\u0629 \\u0641\\u064a {WORLD}\",\n      eventNoHoles: \"\\u0644\\u0627 \\u062d\\u0641\\u0631 \\u0641\\u064a {WORLD}\",\n      eventHearts: \"\\u0642\\u0644\\u0648\\u0628 \\u0623\\u0643\\u062b\\u0631 \\u0641\\u064a {WORLD}\",\n      eventEnds: \"\\u062a\\u0646\\u062a\\u0647\\u064a \\u0628\\u0639\\u062f\",\n      eventDayUnit: \"\\u064a\",\n      }",
  },
  {
    name: "boss-catalog",
    old: "      weatherSummary: \"Morphing Virtual Reality atmosphere \\xB7 No coins, score, stamina, or missions \\xB7 Earns Zen Drifter (60s) & Eternal Runner (300s) badges.\"\n    }\n  ];\n  var UNLOCKED_MINIGAMES_STORAGE_KEY",
    new: "      weatherSummary: \"Morphing Virtual Reality atmosphere \\xB7 No coins, score, stamina, or missions \\xB7 Earns Zen Drifter (60s) & Eternal Runner (300s) badges.\"\n    },\n    {\n      id: \"bossRun\",\n      name: \"Boss Run\",\n      tag: \"20000 COINS \\xB7 MEGA BOSS\",\n      description: \"Run, dodge and dash to break the Mega Boss. Hit its glowing core 8 times with a dash to win the fight and earn a big coin bonus!\",\n      cost: 20000,\n      accent: \"#f97316\",\n      baseBiome: \"war\",\n      badgeIds: [],\n      icon: \"\\u{1F479}\",\n      threatTier: 5,\n      twist: \"The Mega Boss chases you down the lane. It throws bombs and sends shockwaves. Dash into its glowing orange core to land a hit. Each hit makes the boss faster and angrier.\",\n      hazardsSummary: \"The Mega Boss itself, its bombs and its shockwaves. Regular lane obstacles still appear, but no holes.\",\n      physicsSummary: \"Normal runner gravity and dash. You need dash charge to hit the core. You win when the boss has 0 HP (8 hits).\",\n      weatherSummary: \"War-torn sky \\xB7 Win bonus: +5000 coins. No badges, no daily missions.\"\n    }\n  ];\n  var UNLOCKED_MINIGAMES_STORAGE_KEY",
  },
  {
    name: "boss-valid-ids",
    old: "      const valid = /* @__PURE__ */ new Set([\"infiniteRunner\", \"randomWorld\", \"crackTheEgg\", \"vrBackwards\", \"iBelieveICanFly\", \"speedChanging\"]);",
    new: "      const valid = /* @__PURE__ */ new Set([\"infiniteRunner\", \"randomWorld\", \"crackTheEgg\", \"vrBackwards\", \"iBelieveICanFly\", \"speedChanging\", \"bossRun\"]);",
  },
  {
    name: "boss-death-messages",
    old: "      \"Even the simulation got dizzy watching that tempo swing.\"\n    ]\n  };\n  function pickMiniGameDeathMessage(id, rng = Math.random) {",
    new: "      \"Even the simulation got dizzy watching that tempo swing.\"\n    ],\n    bossRun: [\n      \"The Mega Boss stepped on your plans!\",\n      \"Bombs away! The boss wins this round.\",\n      \"You dashed, you dodged, you got flattened.\",\n      \"The Mega Boss is still standing. Run it back!\",\n      \"Next time, aim for the glowing core!\",\n      \"That shockwave had your name on it.\",\n      \"The boss says: better luck on the next run.\",\n      \"Core missed by a pixel. So close!\"\n    ]\n  };\n  function pickMiniGameDeathMessage(id, rng = Math.random) {",
  },
  {
    name: "engine-head-new-code",
    old: "  var PixelRunnerEngine = class {\n    constructor(canvas, onHudChange, autostart = false) {",
    new: "  // \u2500\u2500 PRH MAGIC PETS + WEEKLY EVENT + BOSS RUN \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\n  var PRH_PETS = [\n    { id: \"lumi\", nameKey: \"petLumi\", descKey: \"petLumiDesc\", cost: 2500, accent: \"#f59e0b\", icon: \"\\u{1F98A}\", kind: \"coin\", interval: 6, color: \"#fbbf24\" },\n    { id: \"sparki\", nameKey: \"petSparki\", descKey: \"petSparkiDesc\", cost: 6000, accent: \"#38bdf8\", icon: \"\\u{1F426}\", kind: \"magnet\", interval: 14, color: \"#f472b6\" },\n    { id: \"ripple\", nameKey: \"petRipple\", descKey: \"petRippleDesc\", cost: 9000, accent: \"#22d3ee\", icon: \"\\u{1F4A7}\", kind: \"water\", interval: 10, color: \"#38bdf8\" },\n    { id: \"bruno\", nameKey: \"petBruno\", descKey: \"petBrunoDesc\", cost: 14000, accent: \"#fb923c\", icon: \"\\u{1F43B}\", kind: \"holes\", interval: 0, color: \"#fb923c\" },\n    { id: \"nova\", nameKey: \"petNova\", descKey: \"petNovaDesc\", cost: 20000, accent: \"#c084fc\", icon: \"\\u{1F54E}\", kind: \"nova\", interval: 24, color: \"#e879f9\" }\n  ];\n  var PETS_STORAGE_KEY = \"pixel_runner_pets_v1\";\n  function getPetById(id) { return PRH_PETS.find((p) => p.id === id) || null; }\n  function loadPetsState() {\n    try {\n      const raw = safeStorageGet(PETS_STORAGE_KEY);\n      const parsed = raw ? JSON.parse(raw) : null;\n      const owned = parsed && Array.isArray(parsed.owned) ? parsed.owned.filter((id) => PRH_PETS.some((p) => p.id === id)) : [];\n      const active = parsed && PRH_PETS.some((p) => p.id === parsed.active) && owned.includes(parsed.active) ? parsed.active : null;\n      return { owned, active };\n    } catch {\n      return { owned: [], active: null };\n    }\n  }\n  function savePetsState(state) { safeStorageSet(PETS_STORAGE_KEY, JSON.stringify(state)); }\n  // Weekly world event: same for everyone, based on the date. No server needed.\n  var WEEKLY_EVENT_KINDS = [\n    { kind: \"coins\", textKey: \"eventCoin\", accent: \"#facc15\" },\n    { kind: \"noHoles\", textKey: \"eventNoHoles\", accent: \"#34d399\" },\n    { kind: \"hearts\", textKey: \"eventHearts\", accent: \"#fb7185\" }\n  ];\n  function getWeeklyEvent(date) {\n    const d = date instanceof Date ? date : new Date();\n    const utcMid = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());\n    const dayNum = Math.floor(utcMid / 864e5);\n    // The week starts on Monday 00:00 UTC. Day 0 = 1970-01-01 was a Thursday, so shift by 3.\n    const week = Math.floor((dayNum + 3) / 7);\n    const weekStartDay = week * 7 - 3;\n    const pool = [\"desert\", \"city\", \"frost\", \"cyber\", \"jungle\", \"volcano\", \"ocean\", \"outerSpace\", \"park\", \"farm\", \"beach\", \"sakura\", \"candyWorld\", \"steampunk\", \"graveyard\", \"cloudKingdom\", \"mines\", \"autumnWoodlands\", \"dinoIsland\", \"pirateCove\", \"mountains\", \"wildWest\", \"greatWall\"];\n    const worldId = pool[Math.abs(week * 7 + 3) % pool.length];\n    const def = WEEKLY_EVENT_KINDS[Math.abs(week * 5 + 1) % WEEKLY_EVENT_KINDS.length];\n    const msLeft = Math.max(0, (weekStartDay + 7) * 864e5 - utcMid);\n    const daysLeft = Math.min(7, Math.max(1, Math.ceil(msLeft / 864e5)));\n    return { kind: def.kind, textKey: def.textKey, accent: def.accent, worldId, week, daysLeft };\n  }\n  function prhWeeklyEventForBiome(event, biome) { return event && event.worldId === biome ? event : null; }\n  var BOSS_MAX_HP = 8;\n  var BOSS_HIT_DIST = 62;\n  var BOSS_SHOCKWAVE_EVERY = 5.5;\n  var BOSS_BOMB_EVERY = 3.8;\n  function createBossState() {\n    return { hp: BOSS_MAX_HP, maxHp: BOSS_MAX_HP, x: 640, bob: 0, cooldown: 0, invuln: 0, bombTimer: 2.2, waveTimer: 3.4, waves: [], bombs: [], won: false, losing: false, hitFlash: 0, tauntTimer: 0 };\n  }\n  function getBossSpeedMult(boss) { return 1 + (boss.maxHp - boss.hp) * 0.085; }\n\n  var PixelRunnerEngine = class {\n    constructor(canvas, onHudChange, autostart = false) {",
  },
  {
    name: "engine-ctor-fields",
    old: "      this.miniGameInfSec = 0;\n      this.vrSimBiome = \"cyber\";",
    new: "      this.miniGameInfSec = 0;\n      this.prhPets = loadPetsState();\n      this.prhPetTimers = { coin: 3, magnet: 6, water: 5, nova: 10, shield: 16 };\n      this.prhEventNow = getWeeklyEvent();\n      this.boss = null;\n      this.bossHitFromDash = false;\n      this.vrSimBiome = \"cyber\";",
  },
  {
    name: "engine-pet-methods",
    old: "    addCoins(amount) {\n      this.audio.ensureAudio();",
    new: "    buyPet(id) {\n      this.audio.ensureAudio();\n      const def = getPetById(id);\n      if (!def) return false;\n      if (this.prhPets.owned.includes(id)) {\n        // already owned: just activate it\n        return this.equipPet(this.prhPets.active === id ? null : id);\n      }\n      if (this.coins < def.cost) return false;\n      this.coins -= def.cost;\n      this.prhPets = { owned: [...this.prhPets.owned, id], active: id };\n      savePetsState(this.prhPets);\n      saveCoins(this.coins);\n      this.audio.shopBuy();\n      this.audio.powerup();\n      this.emitHud(true);\n      return true;\n    }\n    equipPet(id) {\n      if (id !== null && !this.prhPets.owned.includes(id)) return false;\n      this.prhPets = { owned: [...this.prhPets.owned], active: id };\n      savePetsState(this.prhPets);\n      this.audio.gem(2);\n      this.emitHud(true);\n      return true;\n    }\n    addCoins(amount) {\n      this.audio.ensureAudio();",
  },
  {
    name: "engine-reset-pets-boss",
    old: "      this.oxygenSpawnCooldown = 3.2;\n      this.lowOxygenWarnCooldown = 0;\n      this.maxRadiation = computeMaxRadiation(this.upgrades);",
    new: "      this.oxygenSpawnCooldown = 3.2;\n      this.lowOxygenWarnCooldown = 0;\n      this.prhPetTimers = { coin: 3, magnet: 5, water: 4, nova: 8, shield: 14 };\n      this.prhEventNow = getWeeklyEvent();\n      this.boss = this.activeMiniGame === \"bossRun\" ? createBossState() : null;\n      this.maxRadiation = computeMaxRadiation(this.upgrades);",
  },
  {
    name: "engine-start-boss",
    old: "      } else if (id === \"iBelieveICanFly\") {\n        this.platforms = [];\n        this.jumpY = Math.round(Math.max(48, (this.groundY - 54) * 0.56));\n        this.jumpVy = 45;\n      }\n      if (this.dayNumber > (this.miniGameBestDays[id] || 0)) {",
    new: "      } else if (id === \"iBelieveICanFly\") {\n        this.platforms = [];\n        this.jumpY = Math.round(Math.max(48, (this.groundY - 54) * 0.56));\n        this.jumpVy = 45;\n      } else if (id === \"bossRun\") {\n        this.boss = createBossState();\n        this.floatingPopups.push({ x: 190, y: 70, text: \"MEGA BOSS! DASH THE CORE!\", life: 2.2, color: \"#fb923c\" });\n      }\n      if (this.dayNumber > (this.miniGameBestDays[id] || 0)) {",
  },
  {
    name: "engine-select-boss",
    old: "      } else if (id === \"iBelieveICanFly\") {\n        this.platforms = [];\n        this.jumpY = Math.round(Math.max(48, (this.groundY - 54) * 0.56));\n        this.jumpVy = 0;\n      }\n      this.hasActiveRun = false;",
    new: "      } else if (id === \"iBelieveICanFly\") {\n        this.platforms = [];\n        this.jumpY = Math.round(Math.max(48, (this.groundY - 54) * 0.56));\n        this.jumpVy = 0;\n      } else if (id === \"bossRun\") {\n        this.boss = createBossState();\n      }\n      this.hasActiveRun = false;",
  },
  {
    name: "engine-frame-methods",
    old: "    updateGame(dt) {\n      if (this.mainMenuOpen || this.paused || this.gameOver) return;\n      if (this.dashTimer > 0) this.dashTimer = Math.max(0, this.dashTimer - dt);",
    new: "    prhTickPetsAndBoss(dt) {\n      if (this.activeMiniGame === \"infiniteRunner\") return;\n      const effBiome = this.getEffectiveBiome();\n      // Weekly world event (same for everyone this week).\n      const weekly = prhWeeklyEventForBiome(this.prhEventNow, effBiome);\n      if (weekly && weekly.kind === \"hearts\" && !this.prhEventHeartGiven) {\n        this.prhEventHeartGiven = true;\n        this.maxHearts += 1;\n        this.hearts = Math.min(this.maxHearts, this.hearts + 1);\n      }\n      if (weekly && weekly.kind === \"noHoles\") {\n        for (const o of this.obstacles) {\n          if (o.type === \"hole\" && !o.prhEventSkipped && o.x + o.w > this.getEffectiveRunnerX() - 20) {\n            o.prhEventSkipped = true;\n            o.hitConsumed = true;\n            o.x = -999;\n          }\n        }\n      }\n      // Magic pet powers.\n      const pet = getPetById(this.prhPets.active);\n      const petOn = pet && !this.isMultiplayerActive;\n      this.prhPetTimers = this.prhPetTimers || { coin: 3, magnet: 5, water: 4, nova: 8, shield: 14 };\n      if (petOn && pet.kind === \"coin\") {\n        this.prhPetTimers.coin -= dt;\n        if (this.prhPetTimers.coin <= 0) {\n          this.prhPetTimers.coin = pet.interval;\n          this.prhSpawnPetItem(\"coin\");\n        }\n      } else if (petOn && pet.kind === \"magnet\") {\n        this.prhPetTimers.magnet -= dt;\n        if (this.prhPetTimers.magnet <= 0) {\n          this.prhPetTimers.magnet = pet.interval;\n          this.prhSpawnPetItem(\"powerup\");\n        }\n      } else if (petOn && pet.kind === \"water\") {\n        this.prhPetTimers.water -= dt;\n        if (this.prhPetTimers.water <= 0) {\n          this.prhPetTimers.water = pet.interval;\n          this.prhSpawnPetItem(Math.random() < 0.5 ? \"food\" : \"water\");\n        }\n      } else if (petOn && pet.kind === \"nova\") {\n        this.prhPetTimers.shield -= dt;\n        if (this.prhPetTimers.shield <= 0) {\n          this.prhPetTimers.shield = pet.interval;\n          this.prhSpawnPetItem(\"powerup\");\n        }\n        this.prhPetTimers.nova -= dt;\n        if (this.prhPetTimers.nova <= 0) {\n          this.prhPetTimers.nova = 30;\n          this.prhSpawnPetItem(\"heart\");\n        }\n      } else if (petOn && pet.kind === \"holes\") {\n        // Bruno fills holes near the runner before they arrive.\n        const rx = this.getEffectiveRunnerX();\n        for (const o of this.obstacles) {\n          if (o.type === \"hole\" && !o.prhPetFilled && o.x > rx && o.x - rx < 240) {\n            o.prhPetFilled = true;\n            o.hitConsumed = true;\n            o.x = -999;\n            this.floatingPopups.push({ x: rx + 90, y: this.groundY - 70, text: \"+FILLED!\", life: 0.9, color: \"#fb923c\" });\n          }\n        }\n      }\n      // Boss Run\n      if (this.activeMiniGame === \"bossRun\" && this.boss) {\n        this.prhUpdateBoss(dt);\n      }\n    }\n    prhSpawnPetItem(kind) {\n      const rx = this.getEffectiveRunnerX();\n      const x = Math.min(this.gridW - 24, rx + 150 + Math.random() * 70);\n      const y = this.groundY - 40 - Math.random() * 40;\n      if (kind === \"coin\") {\n        this.coinPickups.push({ x, y, bobPhase: Math.random() * 6.28, value: 1 });\n      } else if (kind === \"powerup\") {\n        this.powerups.push({ kind: this.shieldActive ? \"magnet\" : Math.random() < 0.5 ? \"shield\" : \"magnet\", x, y, bobPhase: 0 });\n      } else if (kind === \"food\") {\n        this.foodPickups.push({ kind: NATIVE_FOOD_BY_BIOME[this.getEffectiveBiome()]?.kind || \"pricklyPear\", biome: this.getEffectiveBiome(), x, y, bobPhase: 0, staminaRestore: NATIVE_FOOD_BY_BIOME[this.getEffectiveBiome()]?.staminaRestore || 24 });\n      } else if (kind === \"heart\") {\n        this.heartPickups.push({ x, y: this.groundY - 48, bobPhase: 0 });\n      } else if (kind === \"water\") {\n        if (this.water < this.maxWater) this.water = Math.min(this.maxWater, this.water + Math.max(12, this.maxWater * 0.22));\n        this.floatingPopups.push({ x: rx + 24, y: this.groundY - Math.round(this.jumpY) - 50, text: \"+WATER\", life: 0.9, color: \"#38bdf8\" });\n      }\n    }\n    prhUpdateBoss(dt) {\n      const b = this.boss;\n      if (b.won || b.losing) return;\n      b.bob += dt * 3.2;\n      b.invuln = Math.max(0, b.invuln - dt);\n      b.hitFlash = Math.max(0, b.hitFlash - dt);\n      if (b.hitFlash > 0) return;\n      const mult = getBossSpeedMult(b);\n      const rx = this.getEffectiveRunnerX();\n      const targetX = rx + BOSS_HIT_DIST;\n      b.x += (targetX - b.x) * Math.min(1, dt * (0.9 + mult * 0.55));\n      b.x = Math.max(90, Math.min(b.x, this.gridW - 54));\n      // bombs\n      b.bombTimer -= dt;\n      if (b.bombTimer <= 0) {\n        b.bombTimer = BOSS_BOMB_EVERY / mult;\n        b.bombs.push({ x: b.x - 10, y: this.groundY - 150, vy: -210, vx: (rx - b.x) / 1.1 });\n        this.audio.heartPickup && 0;\n      }\n      // bombs: arc toward the runner and land on the ground\n      for (let i = b.bombs.length - 1; i >= 0; i--) {\n        const bm = b.bombs[i];\n        bm.vy += 520 * dt;\n        bm.x += bm.vx * dt;\n        bm.y += bm.vy * dt;\n        const floorY = this.groundY - 20;\n        if (bm.y >= floorY) {\n          bm.y = floorY;\n          if (Math.abs(bm.x - rx) < 30 && this.jumpY < 34 && this.invulnTimer <= 0) {\n            b.bombs.splice(i, 1);\n            this.prhBossHurt();\n            return;\n          }\n          b.bombs.splice(i, 1);\n          this.floatingPopups.push({ x: bm.x, y: this.groundY - 30, text: \"BOOM!\", life: 0.6, color: \"#f97316\" });\n        } else if (bm.x < -30) {\n          b.bombs.splice(i, 1);\n        }\n      }\n      // shockwaves (must jump)\n      b.waveTimer -= dt;\n      if (b.waveTimer <= 0) {\n        b.waveTimer = BOSS_SHOCKWAVE_EVERY / mult;\n        b.waves.push({ x: b.x - 40, speed: 250 + (b.maxHp - b.hp) * 18 });\n      }\n      for (let i = b.waves.length - 1; i >= 0; i--) {\n        const w = b.waves[i];\n        w.x -= w.speed * dt;\n        if (w.x < rx - 30) { b.waves.splice(i, 1); continue; }\n        if (Math.abs(w.x - rx) < 26 && this.jumpY < 30 && this.invulnTimer <= 0 && b.invuln <= 0) {\n          b.waves.splice(i, 1);\n          this.prhBossHurt();\n          return;\n        }\n      }\n      // boss contact: hurts unless dashing (then it damages the boss)\n      if (Math.abs(b.x - rx) < 40 && b.invuln <= 0) {\n        if (this.dashTimer > 0) {\n          b.hp -= 1;\n          b.invuln = 1.25;\n          b.hitFlash = 0.5;\n          this.invulnTimer = 1.1;\n          this.trauma = Math.min(1, this.trauma + 0.5);\n          this.audio.powerup();\n          this.floatingPopups.push({ x: b.x, y: this.groundY - 120, text: \"-1 BOSS HP! (\" + Math.max(0, b.hp) + \"/\" + b.maxHp + \")\", life: 1.3, color: \"#fb923c\" });\n          if (b.hp <= 0) {\n            b.won = true;\n            this.coins += 5000;\n            saveCoins(this.coins);\n            this.audio.powerup();\n            this.floatingPopups.push({ x: rx + 60, y: this.groundY - 150, text: \"BOSS DEFEATED! +5000 COINS\", life: 3.2, color: \"#facc15\" });\n          }\n          this.emitHud(true);\n        } else if (this.invulnTimer <= 0 && this.shieldActive) {\n          this.shieldActive = false;\n          this.invulnTimer = 1.3;\n          b.invuln = 0.8;\n          this.floatingPopups.push({ x: b.x, y: this.groundY - 120, text: \"SHIELD BLOCKED!\", life: 1.1, color: \"#7dd3fc\" });\n        } else {\n          b.invuln = 0.8;\n          this.prhBossHurt();\n        }\n      }\n    }\n    prhBossHurt() {\n      if (this.invulnTimer > 0 || this.gameOver) return;\n      if (this.hearts > 1) {\n        this.hearts = Math.max(1, this.hearts - 1);\n        this.invulnTimer = 1.35;\n        this.hitFlashTimer = 0.24;\n        this.trauma = Math.min(1, this.trauma + 0.6);\n        this.audio.loseHeart();\n        this.floatingPopups.push({ x: this.getEffectiveRunnerX(), y: this.groundY - Math.round(this.jumpY) - 40, text: \"-1\", life: 1.0, color: \"#fb7185\" });\n        this.emitHud(true);\n      } else {\n        this.hearts = 0;\n        this.triggerPlayerDeath(null, false);\n      }\n    }\n    updateGame(dt) {\n      if (this.mainMenuOpen || this.paused || this.gameOver) return;\n      this.prhTickPetsAndBoss(dt);",
  },
  {
    name: "engine-boss-no-holes",
    old: "      if (isHole) {\n        if (isVoidPlatformBiome(effBiome, this.dayNumber, this.subBiomeTransition) || this.subBiomeTransition !== null) return;",
    new: "      if (isHole) {\n        if (this.activeMiniGame === \"bossRun\") return;\n        if (isVoidPlatformBiome(effBiome, this.dayNumber, this.subBiomeTransition) || this.subBiomeTransition !== null) return;",
  },
  {
    name: "engine-event-coins",
    old: "            const gainedCoins = computeCoinPickupValue(coin.value, this.upgrades);",
    new: "            const prhEvt = prhWeeklyEventForBiome(this.prhEventNow, this.getEffectiveBiome());\n            const gainedCoins = computeCoinPickupValue(coin.value, this.upgrades) * (prhEvt && prhEvt.kind === \"coins\" ? 2 : 1);",
  },
  {
    name: "hud-boss-fields",
    old: "        miniGameSpeedShifts: this.miniGameSpeedShifts\n      });\n    }\n  };",
    new: "        miniGameSpeedShifts: this.miniGameSpeedShifts,\n        bossActive: this.activeMiniGame === \"bossRun\" && Boolean(this.boss),\n        bossHp: this.boss ? this.boss.hp : 0,\n        bossMaxHp: this.boss ? this.boss.maxHp : BOSS_MAX_HP,\n        bossWon: Boolean(this.boss && this.boss.won),\n        pets: { owned: [...this.prhPets.owned], active: this.prhPets.active },\n        weeklyEvent: this.prhEventNow ? { ...this.prhEventNow } : null\n      });\n    }\n  };",
  },
  {
    name: "boss-draw-call",
    old: "        pickupShadowCtx\n      );\n      const visualPhase = effBiome === \"ocean\" || effBiome === \"underwater\" || effBiome === \"wasteland\" || effBiome === \"volcano\"",
    new: "        pickupShadowCtx\n      );\n      if (this.boss) this.prhDrawBoss(this.bCtx);\n      const visualPhase = effBiome === \"ocean\" || effBiome === \"underwater\" || effBiome === \"wasteland\" || effBiome === \"volcano\"",
  },
  {
    name: "boss-draw-method",
    old: "    renderScene(frameIndex) {\n      this.pendingHighResTags = [];",
    new: "    prhDrawBoss(ctx) {\n      const b = this.boss;\n      if (!b) return;\n      const r = ctx || this.renderer || this.bCtx;\n      if (!r) return;\n      const gy = this.groundY;\n      const bx = b.x;\n      const by = gy - 92 + Math.sin(b.bob) * 7;\n      // shockwaves (ground rings)\n      r.save();\n      for (const w of b.waves) {\n        const a = Math.max(0, 1 - Math.abs(w.x - bx) / 520);\n        r.globalAlpha = 0.35 + a * 0.55;\n        r.strokeStyle = \"#fb923c\";\n        r.lineWidth = 5;\n        r.beginPath();\n        r.ellipse(w.x, gy - 4, 34, 11, 0, 0, Math.PI * 2);\n        r.stroke();\n        r.strokeStyle = \"#fde68a\";\n        r.lineWidth = 2;\n        r.beginPath();\n        r.ellipse(w.x, gy - 4, 22, 7, 0, 0, Math.PI * 2);\n        r.stroke();\n      }\n      r.restore();\n      for (const bm of b.bombs) {\n        r.fillStyle = \"#111827\";\n        r.beginPath();\n        r.arc(bm.x, bm.y + 8, 11, 0, Math.PI * 2);\n        r.fill();\n        r.strokeStyle = \"#f97316\";\n        r.lineWidth = 3;\n        r.beginPath();\n        r.arc(bm.x, bm.y + 8, 11, 0, Math.PI * 2);\n        r.stroke();\n        r.fillStyle = \"#fde047\";\n        r.fillRect(bm.x - 3, bm.y - 8, 6, 6);\n      }\n      // body glow\n      const flash = b.hitFlash > 0 && Math.floor(b.hitFlash * 20) % 2 === 0;\n      r.save();\n      r.globalAlpha = 0.25;\n      r.fillStyle = flash ? \"#fef08a\" : \"#f97316\";\n      r.beginPath();\n      r.ellipse(bx, by, 76, 76, 0, 0, Math.PI * 2);\n      r.fill();\n      r.fillStyle = flash ? \"#fde68a\" : \"#1e1b4b\";\n      r.fillRect(bx - 46, by - 40, 92, 84);\n      r.strokeStyle = flash ? \"#ffffff\" : \"#fb923c\";\n      r.lineWidth = 4;\n      r.strokeRect(bx - 46, by - 40, 92, 84);\n      // horns\n      r.fillStyle = \"#fb923c\";\n      r.beginPath();\n      r.moveTo(bx - 46, by - 40);\n      r.lineTo(bx - 62, by - 76);\n      r.lineTo(bx - 28, by - 52);\n      r.closePath();\n      r.fill();\n      r.beginPath();\n      r.moveTo(bx + 46, by - 40);\n      r.lineTo(bx + 62, by - 76);\n      r.lineTo(bx + 28, by - 52);\n      r.closePath();\n      r.fill();\n      // eyes\n      r.fillStyle = \"#fef08a\";\n      r.fillRect(bx - 28, by - 22, 18, 10);\n      r.fillRect(bx + 10, by - 22, 18, 10);\n      r.fillStyle = \"#111827\";\n      r.fillRect(bx - 20, by - 20, 6, 6);\n      r.fillRect(bx + 14, by - 20, 6, 6);\n      // mouth\n      r.fillStyle = \"#111827\";\n      r.fillRect(bx - 20, by + 2, 40, 12);\n      r.fillStyle = \"#f8fafc\";\n      for (let k = 0; k < 5; k++) r.fillRect(bx - 18 + k * 8, by + 2, 5, 5);\n      // glowing core (the weak point)\n      const pulse = 0.6 + Math.sin(b.bob * 3) * 0.4;\n      r.globalAlpha = 0.5 + pulse * 0.5;\n      r.fillStyle = \"#f97316\";\n      r.beginPath();\n      r.arc(bx, by + 30, 12 + pulse * 3, 0, Math.PI * 2);\n      r.fill();\n      r.globalAlpha = 1;\n      r.fillStyle = \"#fde047\";\n      r.beginPath();\n      r.arc(bx, by + 30, 6, 0, Math.PI * 2);\n      r.fill();\n      r.restore();\n    }\n    renderScene(frameIndex) {\n      this.pendingHighResTags = [];",
  },
  {
    name: "audio-fields",
    old: "      this.muted = false;\n      this.musicOn = true;\n      this.reversedMusic = false;\n    }",
    new: "      this.muted = false;\n      this.musicOn = true;\n      this.reversedMusic = false;\n      this.masterGain = null;\n      this.sfxGain = null;\n      this.musicGain = null;\n      this.masterVolume = 1;\n      this.musicVolume = 0.7;\n      this.sfxVolume = 0.9;\n      this.loadVolumes();\n    }\n    loadVolumes() {\n      try {\n        const raw = safeStorageGet(VOLUME_STORAGE_KEY);\n        if (!raw) return;\n        const v = JSON.parse(raw);\n        if (typeof v.master === \"number\") this.masterVolume = Math.min(1, Math.max(0, v.master));\n        if (typeof v.music === \"number\") this.musicVolume = Math.min(1, Math.max(0, v.music));\n        if (typeof v.sfx === \"number\") this.sfxVolume = Math.min(1, Math.max(0, v.sfx));\n      } catch {\n      }\n    }\n    saveVolumes() {\n      safeStorageSet(VOLUME_STORAGE_KEY, JSON.stringify({ master: this.masterVolume, music: this.musicVolume, sfx: this.sfxVolume }));\n    }\n    applyVolumes() {\n      try {\n        const t = this.ctx ? this.ctx.currentTime : 0;\n        if (this.sfxGain) this.sfxGain.gain.setTargetAtTime(this.masterVolume * this.sfxVolume, t, 0.02);\n        if (this.musicGain) this.musicGain.gain.setTargetAtTime(this.masterVolume * this.musicVolume, t, 0.02);\n      } catch {\n      }\n    }\n    setMasterVolume(v) {\n      this.masterVolume = Math.min(1, Math.max(0, Number(v) || 0));\n      this.applyVolumes();\n      this.saveVolumes();\n      return this.masterVolume;\n    }\n    setMusicVolume(v) {\n      this.musicVolume = Math.min(1, Math.max(0, Number(v) || 0));\n      this.applyVolumes();\n      this.saveVolumes();\n      return this.musicVolume;\n    }\n    setSfxVolume(v) {\n      this.sfxVolume = Math.min(1, Math.max(0, Number(v) || 0));\n      this.applyVolumes();\n      this.saveVolumes();\n      return this.sfxVolume;\n    }\n    ensureGains(audioCtx) {\n      try {\n        if (!audioCtx) return;\n        if (!this.masterGain) {\n          this.masterGain = audioCtx.createGain();\n          this.masterGain.gain.setValueAtTime(this.masterVolume, audioCtx.currentTime);\n          this.masterGain.connect(audioCtx.destination);\n          this.sfxGain = audioCtx.createGain();\n          this.sfxGain.gain.setValueAtTime(this.masterVolume * this.sfxVolume, audioCtx.currentTime);\n          this.sfxGain.connect(this.masterGain);\n          this.musicGain = audioCtx.createGain();\n          this.musicGain.gain.setValueAtTime(this.masterVolume * this.musicVolume, audioCtx.currentTime);\n          this.musicGain.connect(this.masterGain);\n        }\n      } catch {\n      }\n    }",
  },
  {
    name: "audio-ensure-gains",
    old: "        if (this.ctx && !this.weatherInit) {\n          this.initWeatherNodes(this.ctx);\n        }",
    new: "        if (this.ctx) {\n          this.ensureGains(this.ctx);\n        }\n        if (this.ctx && !this.weatherInit) {\n          this.initWeatherNodes(this.ctx);\n        }",
  },
  {
    name: "audio-weather-gains",
    old: "        sandGain.connect(audioCtx.destination);",
    new: "        this.ensureGains(audioCtx);\n        sandGain.connect(this.sfxGain || audioCtx.destination);",
  },
  {
    name: "audio-weather-rain",
    old: "        rainGain.connect(audioCtx.destination);",
    new: "        rainGain.connect(this.sfxGain || audioCtx.destination);",
  },
  {
    name: "audio-weather-quake",
    old: "        quakeGain.connect(audioCtx.destination);",
    new: "        quakeGain.connect(this.sfxGain || audioCtx.destination);",
  },
  {
    name: "audio-weather-holo",
    old: "        holoGain.connect(audioCtx.destination);",
    new: "        holoGain.connect(this.sfxGain || audioCtx.destination);",
  },
  {
    name: "audio-weather-flare",
    old: "        flareGain.connect(audioCtx.destination);",
    new: "        flareGain.connect(this.sfxGain || audioCtx.destination);",
  },
  {
    name: "audio-music-bus",
    old: "        comp.connect(audioCtx.destination);\n        send.connect(delay);",
    new: "        this.ensureGains(audioCtx);\n        comp.connect(this.musicGain || audioCtx.destination);\n        send.connect(delay);",
  },
  {
    name: "audio-playtone",
    old: "        osc.connect(gain);\n        gain.connect(audioCtx.destination);\n        osc.start(now);\n        osc.stop(now + duration + 0.01);",
    new: "        osc.connect(gain);\n        gain.connect(this.sfxGain || audioCtx.destination);\n        osc.start(now);\n        osc.stop(now + duration + 0.01);",
  },
  {
    name: "audio-playnoise",
    old: "        src.connect(filter);\n        filter.connect(gain);\n        gain.connect(audioCtx.destination);\n        src.start(now);",
    new: "        src.connect(filter);\n        filter.connect(gain);\n        gain.connect(this.sfxGain || audioCtx.destination);\n        src.start(now);",
  },
  {
    name: "audio-funny-death",
    old: "      osc.connect(gain);\n      gain.connect(this.musicBus || audioCtx.destination);\n      osc.start(now);\n      osc.stop(now + 0.39);",
    new: "      osc.connect(gain);\n      gain.connect(this.sfxGain || audioCtx.destination);\n      osc.start(now);\n      osc.stop(now + 0.39);",
  },
  {
    name: "audio-funny-death2",
    old: "      osc2.connect(gain2);\n      gain2.connect(this.musicBus || audioCtx.destination);\n      osc2.start(now + 0.15);\n      osc2.stop(now + 0.6);",
    new: "      osc2.connect(gain2);\n      gain2.connect(this.sfxGain || audioCtx.destination);\n      osc2.start(now + 0.15);\n      osc2.stop(now + 0.6);",
  },
  {
    name: "volume-storage-key",
    old: "  var GameAudio = class {\n    constructor() {\n      this.ctx = null;",
    new: "  var VOLUME_STORAGE_KEY = \"pixel_runner_volume_v1\";\n  var GameAudio = class {\n    constructor() {\n      this.ctx = null;",
  },
  {
    name: "engine-volume-setters",
    old: "    toggleMusic() {\n      this.audio.ensureAudio();\n      this.audio.musicOn = !this.audio.musicOn;\n      if (!this.audio.musicOn) this.audio.stopMusicImmediately();\n      return this.audio.musicOn;\n    }",
    new: "    toggleMusic() {\n      this.audio.ensureAudio();\n      this.audio.musicOn = !this.audio.musicOn;\n      if (!this.audio.musicOn) this.audio.stopMusicImmediately();\n      return this.audio.musicOn;\n    }\n    setMasterVolume(v) {\n      this.audio.ensureAudio();\n      return this.audio.setMasterVolume(v);\n    }\n    setMusicVolume(v) {\n      this.audio.ensureAudio();\n      const r = this.audio.setMusicVolume(v);\n      this.audio.gem(1);\n      return r;\n    }\n    setSfxVolume(v) {\n      this.audio.ensureAudio();\n      const r = this.audio.setSfxVolume(v);\n      this.audio.gem(1);\n      return r;\n    }\n    getVolumes() {\n      return { master: this.audio.masterVolume, music: this.audio.musicVolume, sfx: this.audio.sfxVolume };\n    }",
  },
  {
    name: "app-volume-state",
    old: "    const [muted, setMuted] = (0, import_react8.useState)(false);\n    const [musicOn, setMusicOn] = (0, import_react8.useState)(true);",
    new: "    const [muted, setMuted] = (0, import_react8.useState)(false);\n    const [musicOn, setMusicOn] = (0, import_react8.useState)(true);\n    const [volumes, setVolumes] = (0, import_react8.useState)(() => ({ master: 1, music: 0.7, sfx: 0.9 }));",
  },
  {
    name: "app-volume-sync",
    old: "    const [isLightMode, setIsLightMode] = (0, import_react8.useState)(() => safeStorageGet(THEME_STORAGE_KEY) === \"light\");",
    new: "    (0, import_react8.useEffect)(() => {\n      const eng = engineRef.current;\n      if (eng && eng.getVolumes) setVolumes(eng.getVolumes());\n    }, []);\n    const [isLightMode, setIsLightMode] = (0, import_react8.useState)(() => safeStorageGet(THEME_STORAGE_KEY) === \"light\");",
  },
  {
    name: "app-settings-sliders",
    old: "                                  children: muted ? ui.sfxOff : ui.sfxOn\n                                }\n                              )\n                            ] })\n                          ] })\n                        ] }),",
    new: "                                  children: muted ? ui.sfxOff : ui.sfxOn\n                                }\n                              )\n                            ] })\n                          ] }),\n                          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"div\", { className: \"flex flex-col gap-2 mt-2\", children: [\n                            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"label\", { className: \"flex items-center justify-between gap-2 text-slate-300 font-bold\", children: [\n                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"span\", { children: ui.volMaster || \"Master volume\" }),\n                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"span\", { className: \"text-amber-300 tabular-nums\", children: Math.round(volumes.master * 100) + \"%\" })\n                            ] }),\n                            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"input\", {\n                              id: \"slider-volume-master\",\n                              type: \"range\",\n                              min: 0,\n                              max: 100,\n                              step: 5,\n                              value: Math.round(volumes.master * 100),\n                              \"aria-label\": ui.volMaster || \"Master volume\",\n                              onChange: (e) => {\n                                const v = Number(e.target.value) / 100;\n                                engineRef.current?.setMasterVolume(v);\n                                setVolumes((prev) => ({ ...prev, master: v }));\n                              },\n                              className: \"w-full accent-amber-400\"\n                            }),\n                            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"label\", { className: \"flex items-center justify-between gap-2 text-slate-300 font-bold\", children: [\n                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"span\", { children: ui.volMusic || \"Music volume\" }),\n                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"span\", { className: \"text-sky-300 tabular-nums\", children: Math.round(volumes.music * 100) + \"%\" })\n                            ] }),\n                            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"input\", {\n                              id: \"slider-volume-music\",\n                              type: \"range\",\n                              min: 0,\n                              max: 100,\n                              step: 5,\n                              value: Math.round(volumes.music * 100),\n                              \"aria-label\": ui.volMusic || \"Music volume\",\n                              onChange: (e) => {\n                                const v = Number(e.target.value) / 100;\n                                engineRef.current?.setMusicVolume(v);\n                                setVolumes((prev) => ({ ...prev, music: v }));\n                              },\n                              className: \"w-full accent-sky-400\"\n                            }),\n                            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"label\", { className: \"flex items-center justify-between gap-2 text-slate-300 font-bold\", children: [\n                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"span\", { children: ui.volSfx || \"Sound effects volume\" }),\n                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"span\", { className: \"text-emerald-300 tabular-nums\", children: Math.round(volumes.sfx * 100) + \"%\" })\n                            ] }),\n                            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"input\", {\n                              id: \"slider-volume-sfx\",\n                              type: \"range\",\n                              min: 0,\n                              max: 100,\n                              step: 5,\n                              value: Math.round(volumes.sfx * 100),\n                              \"aria-label\": ui.volSfx || \"Sound effects volume\",\n                              onChange: (e) => {\n                                const v = Number(e.target.value) / 100;\n                                engineRef.current?.setSfxVolume(v);\n                                setVolumes((prev) => ({ ...prev, sfx: v }));\n                              },\n                              className: \"w-full accent-emerald-400\"\n                            })\n                          ] })\n                        ] }),",
  },
  {
    name: "app-pets-tabdef",
    old: "                              { id: \"shop\", label: ui.tabUpgrades, topColor: \"#f59e0b\" },",
    new: "                              { id: \"shop\", label: ui.tabUpgrades, topColor: \"#f59e0b\" },\n                              { id: \"pets\", label: (ui.petsTitle || \"Pets\"), topColor: \"#c084fc\", badge: hud.pets?.active ? \"\\u{1F43E}\" : void 0 },",
  },
  {
    name: "app-pets-panel",
    old: "                          customTab === \"missions\" && /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\n                            DailyMissionsView,",
    new: "                          customTab === \"pets\" && /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"div\", { id: \"pets-panel\", className: \"flex flex-col gap-2 text-start\", children: [\n                            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"div\", { className: \"menu-card-panel pixel-box bg-slate-950 border-2 border-purple-500/60 p-3 flex flex-col gap-1\", children: [\n                              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"div\", { className: \"flex flex-wrap items-center justify-between gap-2\", children: [\n                                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"div\", { className: \"text-xs sm:text-sm font-bold text-purple-300 pixel-text\", children: ui.petsTitle || \"Magic Pets\" }),\n                                /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"div\", { className: \"text-[10px] text-amber-300 pixel-text tabular-nums\", id: \"pets-coin-badge\", children: [\"\\u{1FA99} \", hud.coins ?? 0, \" \", ui.coinsUpper || \"COINS\"] })\n                              ] }),\n                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"div\", { className: \"text-[10px] text-slate-400 pixel-text\", children: ui.petsDesc || \"Buy a pet with coins. One pet helps you at a time.\" }),\n                              hud.pets?.active && /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"div\", { className: \"text-[10px] text-emerald-300 pixel-text\", id: \"pets-active-label\", children: [(ui.petEquipped || \"Equipped\") + \": \", (ui[getPetById(hud.pets.active)?.nameKey] || hud.pets.active)] })\n                            ] }),\n                            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"div\", { className: \"grid grid-cols-1 sm:grid-cols-2 gap-2\", children: PRH_PETS.map((pet) => {\n                              const owned = (hud.pets?.owned || []).includes(pet.id);\n                              const active = hud.pets?.active === pet.id;\n                              const canBuy = (hud.coins ?? 0) >= pet.cost;\n                              return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"div\", { id: \"pet-card-\" + pet.id, className: \"pixel-box border-2 bg-slate-950 p-2.5 flex flex-col gap-1.5 \" + (active ? \"border-emerald-400\" : \"border-slate-700\"), children: [\n                                /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"div\", { className: \"flex items-center justify-between gap-2\", children: [\n                                  /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"div\", { className: \"flex items-center gap-2\", children: [\n                                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"span\", { className: \"text-xl\", \"aria-hidden\": \"true\", children: pet.icon }),\n                                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"span\", { className: \"text-[11px] sm:text-xs font-bold pixel-text\", style: { color: pet.accent }, children: ui[pet.nameKey] || pet.id })\n                                  ] }),\n                                  owned && /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"span\", { className: \"text-[9px] text-emerald-300 pixel-text\", children: ui.petOwned || \"OWNED\" })\n                                ] }),\n                                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"div\", { className: \"text-[10px] text-slate-300 pixel-text min-h-[30px]\", children: ui[pet.descKey] || \"\" }),\n                                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"button\", {\n                                  id: \"btn-pet-\" + pet.id,\n                                  type: \"button\",\n                                  onClick: (e) => {\n                                    e.currentTarget.blur();\n                                    engineRef.current?.buyPet(pet.id);\n                                  },\n                                  className: \"game-btn w-full px-2.5 py-1.5 border-2 text-[10px] pixel-text font-bold cursor-pointer \" + (active ? \"bg-emerald-900 border-emerald-400 text-emerald-100\" : owned ? \"bg-sky-900 border-sky-400 text-sky-100\" : canBuy ? \"bg-amber-900 border-amber-400 text-amber-100\" : \"bg-slate-900 border-slate-700 text-slate-400\"),\n                                  children: active ? (ui.petEquipped || \"EQUIPPED (click to remove)\") : owned ? (ui.petEquip || \"EQUIP\") : pet.cost + \" \" + (ui.coinsUpper || \"COINS\")\n                                })\n                              ] }, pet.id);\n                            }) })\n                          ] }),\n                          customTab === \"missions\" && /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\n                            DailyMissionsView,",
  },
  {
    name: "app-boss-chip",
    old: "                              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"span\", { className: \"opacity-80\", children: [\n                                \"SHIFTS: \",\n                                hud.miniGameSpeedShifts ?? 0\n                              ] })\n                            ]\n                          }\n                        ),",
    new: "                              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"span\", { className: \"opacity-80\", children: [\n                                \"SHIFTS: \",\n                                hud.miniGameSpeedShifts ?? 0\n                              ] })\n                            ]\n                          }\n                        ),\n                        hud.bossActive && /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\n                          \"div\",\n                          {\n                            id: \"hud-minigame-boss-run\",\n                            className: \"game-hud-panel px-2 py-0.5 rounded flex items-center gap-1.5 shadow-md text-[8px] sm:text-[10px] font-bold pixel-text tabular-nums border border-orange-400 bg-slate-900 text-orange-200\",\n                            children: [\n                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"span\", { children: \"\\u{1F479} BOSS\" }),\n                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"span\", { className: \"text-rose-300\", children: \"\\u2764\".repeat(Math.max(0, hud.bossHp ?? 0)) + \"\\u{1F5A4}\".repeat(Math.max(0, (hud.bossMaxHp ?? 0) - (hud.bossHp ?? 0))) }),\n                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"span\", { className: \"text-amber-300\", children: hud.bossWon ? ui.hudBossWon || \"BOSS DEFEATED!\" : (hud.bossHp ?? 0) + \"/\" + (hud.bossMaxHp ?? 8) })\n                            ]\n                          }\n                        ),",
  },
  {
    name: "mp-error-reason-map",
    old: "                            const resolvedErrorReasonText = !hasError ? null : rtcSnap?.errorReason === \"timeout\" || rtcSnap?.errorCode === \"CONNECTION_TIMEOUT\" ? ui.mpErrReasonTimeout : rtcSnap?.errorReason === \"closed_tab\" || rtcSnap?.errorCode === \"PEER_CLOSED\" ? ui.mpErrReasonClosedTab : rtcSnap?.errorReason === \"bad_return_code\" || rtcSnap?.errorCode === \"INVALID_RETURN_CODE\" ? ui.mpErrReasonBadReturnCode : rtcSnap?.errorReason === \"bad_host_code\" || rtcSnap?.errorCode === \"INVALID_HOST_CODE\" ? ui.mpErrReasonBadHostCode : rtcSnap?.errorReason === \"version_mismatch\" || rtcSnap?.errorCode === \"VERSION_MISMATCH\" ? `${ui.mpErrVersionMismatch}${rtcSnap?.errorDetail ? ` (${rtcSnap.errorDetail} \\u2260 v${GAME_VERSION})` : \"\"}` : rtcSnap?.errorReason === \"host_not_ready\" || rtcSnap?.errorCode === \"HOST_NOT_READY\" ? ui.mpErrHostNotReady : rtcSnap?.errorReason === \"connection_failed\" || rtcSnap?.errorCode === \"CONNECT_FAILED\" ? ui.mpErrReasonConnectionFailed : rtcSnap?.errorMessage || ui.mpErrConnectFailed;",
    new: "                            const resolvedErrorReasonText = !hasError ? null : prhMpErrorReasonText(ui, rtcSnap, GAME_VERSION);",
  },
  {
    name: "mp-error-helper",
    old: "  function App() {\n    const stageRef = (0, import_react8.useRef)(null);",
    new: "  function prhMpErrorInfo(rtcSnap, gameVersion) {\n    const code = rtcSnap?.errorCode || \"\";\n    const reason = rtcSnap?.errorReason || \"\";\n    const detail = rtcSnap?.errorDetail ? String(rtcSnap.errorDetail) : \"\";\n    const message = rtcSnap?.errorMessage ? String(rtcSnap.errorMessage) : \"\";\n    if (reason === \"timeout\" || code === \"CONNECTION_TIMEOUT\") return { key: \"mpErrReasonTimeout\", hintKey: \"mpHintTimeout\", detail };\n    if (reason === \"closed_tab\" || code === \"PEER_CLOSED\") return { key: \"mpErrReasonClosedTab\", hintKey: \"mpHintClosedTab\", detail };\n    if (reason === \"bad_return_code\" || code === \"INVALID_RETURN_CODE\") return { key: \"mpErrReasonBadReturnCode\", hintKey: \"mpHintBadCode\", detail };\n    if (reason === \"bad_host_code\" || code === \"INVALID_HOST_CODE\") return { key: \"mpErrReasonBadHostCode\", hintKey: \"mpHintBadCode\", detail };\n    if (reason === \"version_mismatch\" || code === \"VERSION_MISMATCH\") return { key: \"mpErrVersionMismatch\", hintKey: \"mpHintVersion\", detail: detail ? detail + \" \\u2260 v\" + gameVersion : \"\" };\n    if (reason === \"host_not_ready\" || code === \"HOST_NOT_READY\") return { key: \"mpErrHostNotReady\", hintKey: \"mpHintHostNotReady\", detail };\n    if (reason === \"offer_failed\" || code === \"OFFER_FAILED\") return { key: \"mpErrReasonOfferFailed\", hintKey: \"mpHintOfferFailed\", detail };\n    if (reason === \"answer_failed\" || code === \"ANSWER_FAILED\") return { key: \"mpErrReasonAnswerFailed\", hintKey: \"mpHintAnswerFailed\", detail };\n    if (reason === \"connection_failed\" || code === \"CONNECT_FAILED\") return { key: \"mpErrReasonConnectionFailed\", hintKey: \"mpHintConnect\", detail };\n    return { key: \"mpErrConnectFailed\", hintKey: \"mpHintGeneric\", detail: message || detail };\n  }\n  function prhMpErrorReasonText(ui, rtcSnap, gameVersion) {\n    const info = prhMpErrorInfo(rtcSnap, gameVersion);\n    const base = ui[info.key] || ui.mpErrConnectFailed;\n    if (info.key === \"mpErrVersionMismatch\" && info.detail) return base + \" (\" + info.detail + \")\";\n    return base;\n  }\n  function prhMpErrorLogLine(rtcSnap, gameVersion) {\n    const info = prhMpErrorInfo(rtcSnap, gameVersion);\n    const parts = [\n      \"code=\" + (rtcSnap?.errorCode || \"UNKNOWN\"),\n      rtcSnap?.errorReason ? \"reason=\" + rtcSnap.errorReason : \"\",\n      rtcSnap?.errorSlot ? \"slot=\" + rtcSnap.errorSlot : \"\",\n      gameVersion ? \"v=\" + gameVersion : \"\",\n      rtcSnap?.errorDetail ? \"detail=\" + rtcSnap.errorDetail : \"\",\n      rtcSnap?.errorMessage ? \"message=\" + rtcSnap.errorMessage : \"\"\n    ].filter(Boolean);\n    return parts.join(\" \u00b7 \");\n  }\n  function App() {\n    const stageRef = (0, import_react8.useRef)(null);",
  },
  {
    name: "mp-error-banner-ui",
    old: "                                        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"div\", { className: \"font-bold leading-snug\", children: [\n                                          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"span\", { className: \"text-amber-300 font-black\", children: [\n                                            errorActorLabel,\n                                            \":\"\n                                          ] }),\n                                          \" \",\n                                          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"span\", { children: resolvedErrorReasonText })\n                                        ] }),",
    new: "                                        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"div\", { className: \"font-bold leading-snug flex flex-col gap-0.5\", children: [\n                                          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"span\", { children: [\n                                            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"span\", { className: \"text-amber-300 font-black\", children: [\n                                              errorActorLabel,\n                                              \":\"\n                                            ] }),\n                                            \" \",\n                                            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"span\", { children: resolvedErrorReasonText })\n                                          ] }),\n                                          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"span\", { id: \"mp-error-hint\", className: \"font-normal text-rose-200/90\", children: ui[prhMpErrorInfo(rtcSnap, GAME_VERSION).hintKey] || \"\" }),\n                                          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"code\", { id: \"mp-error-log\", className: \"font-mono text-[8px] sm:text-[9px] text-rose-300/80 break-all select-all\", title: ui.mpErrorLogTitle || \"Error log\", children: [\"LOG: \", prhMpErrorLogLine(rtcSnap, GAME_VERSION)] })\n                                        ] }),",
  },
  {
    name: "app-weekly-banner",
    old: "                        customTab === \"biomes\" && !isMpConnected && (() => {\n                          const normalWorldPages = Math.ceil(BIOME_OPTIONS.length / 4);",
    new: "                        (() => {\n                          const evt = hud.weeklyEvent;\n                          if (!evt) return null;\n                          const worldOpt = BIOME_OPTIONS.find((b) => b.id === evt.worldId);\n                          const worldName = (BIOME_NAMES_I18N[lang] && BIOME_NAMES_I18N[lang][evt.worldId]) || (BIOME_NAMES_I18N.en && BIOME_NAMES_I18N.en[evt.worldId]) || (worldOpt && worldOpt.name) || evt.worldId;\n                          return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"div\", { id: \"weekly-event-banner\", className: \"weekly-event-banner pixel-box mb-1.5 px-2.5 py-1.5 border-2 flex flex-wrap items-center justify-between gap-2 text-[9px] sm:text-[10px] pixel-text font-bold\", style: { borderColor: evt.accent, background: \"rgba(2,6,23,0.88)\" }, \"data-event-kind\": evt.kind, \"data-event-world\": evt.worldId, children: [\n                            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"span\", { className: \"flex items-center gap-1.5\", children: [\n                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"span\", { \"aria-hidden\": \"true\", children: \"\\u{1F30D}\" }),\n                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"span\", { style: { color: evt.accent }, children: ui.eventBanner || \"WEEKLY WORLD EVENT\" }),\n                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"span\", { className: \"text-slate-200\", children: \"\\xB7\" }),\n                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"span\", { className: \"text-slate-100\", id: \"weekly-event-world\", children: worldName })\n                            ] }),\n                            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"span\", { className: \"flex items-center gap-2\", children: [\n                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(\"span\", { id: \"weekly-event-effect\", style: { color: evt.accent }, children: ui[evt.textKey] || \"\" }),\n                              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(\"span\", { id: \"weekly-event-timer\", className: \"text-slate-300 tabular-nums\", children: [\n                                ui.eventEnds || \"ENDS IN\",\n                                \" \",\n                                evt.daysLeft,\n                                ui.eventDayUnit || \"D\"\n                              ] })\n                            ] })\n                          ] });\n                        })(),\n                        customTab === \"biomes\" && !isMpConnected && (() => {\n                          const normalWorldPages = Math.ceil(BIOME_OPTIONS.length / 4);",
  },
  {
    name: "initial-hud-fields",
    old: "    miniGameSpeedShifts: 0\n  };",
    new: "    miniGameSpeedShifts: 0,\n    bossActive: false,\n    bossHp: 0,\n    bossMaxHp: 8,\n    bossWon: false,\n    pets: { owned: [], active: null },\n    weeklyEvent: getWeeklyEvent()\n  };",
  },
  {
    name: "i18n-extra-en",
    old: "      mpErrReasonConnectionFailed: \"CONNECTION FAILED\",\n      mpSlotConnectedLabel: \"Connected\",\n",
    new: "      mpErrReasonConnectionFailed: \"CONNECTION FAILED\",\n      mpErrReasonOfferFailed: \"COULD NOT CREATE THE HOST CODE\",\n      mpErrReasonAnswerFailed: \"COULD NOT JOIN WITH THIS CODE\",\n      volMaster: \"MASTER VOLUME\",\n      volMusic: \"MUSIC VOLUME\",\n      volSfx: \"SOUND EFFECTS VOLUME\",\n      mpHintTimeout: \"Tip: both players must be online. Check your connection and tap RETRY.\",\n      mpHintClosedTab: \"Tip: the other player closed the game tab. Ask them to open it again, then tap RETRY.\",\n      mpHintBadCode: \"Tip: copy the WHOLE code from the other player (all lines), then paste it again.\",\n      mpHintVersion: \"Tip: both players must use the same game version. Ask the other player to reload the page.\",\n      mpHintHostNotReady: \"Tip: the host has not finished setting up. Wait a moment, then tap RETRY.\",\n      mpHintOfferFailed: \"Tip: check that you are online and allow the browser to use the network. Then tap RETRY.\",\n      mpHintAnswerFailed: \"Tip: the invite code may be old or already used. Ask the host for a fresh code.\",\n      mpHintConnect: \"Tip: both players must be online at the same time. Try again and keep the game tab open.\",\n      mpHintGeneric: \"Tip: tap RETRY. If it fails again, copy the LOG line below and send it to the developer.\",\n      mpSlotConnectedLabel: \"Connected\",\n",
  },
  {
    name: "i18n-extra-zh",
    old: "      mpErrReasonConnectionFailed: \"\\u7F51\\u7EDC\\u8FDE\\u63A5\\u5931\\u8D25\",\n      mpSlotConnectedLabel: \"\\u5DF2\\u8FDE\\u63A5\",\n",
    new: "      mpErrReasonConnectionFailed: \"\\u7F51\\u7EDC\\u8FDE\\u63A5\\u5931\\u8D25\",\n      mpErrReasonOfferFailed: \"\\u65e0\\u6cd5\\u521b\\u5efa\\u4e3b\\u673a\\u7801\",\n      mpErrReasonAnswerFailed: \"\\u65e0\\u6cd5\\u7528\\u6b64\\u4ee3\\u7801\\u52a0\\u5165\",\n      volMaster: \"\\u4e3b\\u97f3\\u91cf\",\n      volMusic: \"\\u97f3\\u4e50\\u97f3\\u91cf\",\n      volSfx: \"\\u97f3\\u6548\\u97f3\\u91cf\",\n      mpHintTimeout: \"\\u63d0\\u793a\\uff1a\\u53cc\\u65b9\\u73a9\\u5bb6\\u90fd\\u5fc5\\u987b\\u5728\\u7ebf\\u3002\\u68c0\\u67e5\\u7f51\\u7edc\\u540e\\u70b9\\u91cd\\u8bd5\\u3002\",\n      mpHintClosedTab: \"\\u63d0\\u793a\\uff1a\\u53e6\\u4e00\\u540d\\u73a9\\u5bb6\\u5173\\u95ed\\u4e86\\u6e38\\u620f\\u6807\\u7b7e\\u9875\\u3002\\u8bf7\\u5bf9\\u65b9\\u91cd\\u65b0\\u6253\\u5f00\\u540e\\u518d\\u70b9\\u91cd\\u8bd5\\u3002\",\n      mpHintBadCode: \"\\u63d0\\u793a\\uff1a\\u8bf7\\u5b8c\\u6574\\u590d\\u5236\\u5bf9\\u65b9\\u7684\\u4ee3\\u7801\\uff08\\u6240\\u6709\\u884c\\uff09\\uff0c\\u7136\\u540e\\u91cd\\u65b0\\u7c98\\u8d34\\u3002\",\n      mpHintVersion: \"\\u63d0\\u793a\\uff1a\\u53cc\\u65b9\\u73a9\\u5bb6\\u5fc5\\u987b\\u4f7f\\u7528\\u76f8\\u540c\\u7684\\u6e38\\u620f\\u7248\\u672c\\u3002\\u8bf7\\u5bf9\\u65b9\\u5237\\u65b0\\u9875\\u9762\\u3002\",\n      mpHintHostNotReady: \"\\u63d0\\u793a\\uff1a\\u4e3b\\u673a\\u5c1a\\u672a\\u51c6\\u5907\\u5b8c\\u6210\\u3002\\u8bf7\\u7a0d\\u7b49\\u7247\\u523b\\u540e\\u70b9\\u91cd\\u8bd5\\u3002\",\n      mpHintOfferFailed: \"\\u63d0\\u793a\\uff1a\\u68c0\\u67e5\\u7f51\\u7edc\\u8fde\\u63a5\\u5e76\\u5141\\u8bb8\\u6d4f\\u89c8\\u5668\\u8054\\u7f51\\uff0c\\u7136\\u540e\\u70b9\\u91cd\\u8bd5\\u3002\",\n      mpHintAnswerFailed: \"\\u63d0\\u793a\\uff1a\\u9080\\u8bf7\\u7801\\u53ef\\u80fd\\u5df2\\u8fc7\\u671f\\u6216\\u5df2\\u88ab\\u4f7f\\u7528\\u3002\\u8bf7\\u4e3b\\u673a\\u63d0\\u4f9b\\u65b0\\u7684\\u9080\\u8bf7\\u7801\\u3002\",\n      mpHintConnect: \"\\u63d0\\u793a\\uff1a\\u53cc\\u65b9\\u73a9\\u5bb6\\u5fc5\\u987b\\u540c\\u65f6\\u5728\\u7ebf\\u3002\\u8bf7\\u91cd\\u8bd5\\u5e76\\u4fdd\\u6301\\u6e38\\u620f\\u6807\\u7b7e\\u9875\\u6253\\u5f00\\u3002\",\n      mpHintGeneric: \"\\u63d0\\u793a\\uff1a\\u70b9\\u91cd\\u8bd5\\u3002\\u5982\\u679c\\u518d\\u6b21\\u5931\\u8d25\\uff0c\\u8bf7\\u590d\\u5236\\u4e0b\\u65b9\\u65e5\\u5fd7\\u884c\\u5e76\\u53d1\\u9001\\u7ed9\\u5f00\\u53d1\\u8005\\u3002\",\n      mpSlotConnectedLabel: \"\\u5DF2\\u8FDE\\u63A5\",\n",
  },
  {
    name: "i18n-extra-es",
    old: "      mpErrReasonConnectionFailed: \"FALL\\xD3 LA CONEXI\\xD3N\",\n      mpSlotConnectedLabel: \"Conectado\",\n",
    new: "      mpErrReasonConnectionFailed: \"FALL\\xD3 LA CONEXI\\xD3N\",\n      mpErrReasonOfferFailed: \"NO SE PUDO CREAR EL C\\u00d3DIGO DE ANFITRI\\u00d3N\",\n      mpErrReasonAnswerFailed: \"NO SE PUDO UNIR CON ESTE C\\u00d3DIGO\",\n      volMaster: \"VOLUMEN GENERAL\",\n      volMusic: \"VOLUMEN DE M\\u00daSICA\",\n      volSfx: \"VOLUMEN DE EFECTOS\",\n      mpHintTimeout: \"Consejo: ambos jugadores deben estar en l\\u00ednea. Revisa tu conexi\\u00f3n y pulsa REINTENTAR.\",\n      mpHintClosedTab: \"Consejo: el otro jugador cerr\\u00f3 la pesta\\u00f1a del juego. P\\u00eddele que la vuelva a abrir y pulsa REINTENTAR.\",\n      mpHintBadCode: \"Consejo: copia TODO el c\\u00f3digo del otro jugador (todas las l\\u00edneas) y p\\u00e9galo otra vez.\",\n      mpHintVersion: \"Consejo: ambos jugadores deben usar la misma versi\\u00f3n del juego. Pide al otro jugador que recargue la p\\u00e1gina.\",\n      mpHintHostNotReady: \"Consejo: el anfitri\\u00f3n a\\u00fan no termin\\u00f3 de configurar. Espera un momento y pulsa REINTENTAR.\",\n      mpHintOfferFailed: \"Consejo: comprueba que est\\u00e1s en l\\u00ednea y permite que el navegador use la red. Luego pulsa REINTENTAR.\",\n      mpHintAnswerFailed: \"Consejo: el c\\u00f3digo puede ser antiguo o ya usado. Pide al anfitri\\u00f3n un c\\u00f3digo nuevo.\",\n      mpHintConnect: \"Consejo: ambos jugadores deben estar en l\\u00ednea al mismo tiempo. Int\\u00e9ntalo de nuevo y mant\\u00e9n la pesta\\u00f1a abierta.\",\n      mpHintGeneric: \"Consejo: pulsa REINTENTAR. Si vuelve a fallar, copia la l\\u00ednea de REGISTRO y env\\u00edala al desarrollador.\",\n      mpSlotConnectedLabel: \"Conectado\",\n",
  },
  {
    name: "i18n-extra-fr",
    old: "      mpErrReasonConnectionFailed: \"\\xC9CHEC DE CONNEXION\",\n      mpSlotConnectedLabel: \"Connect\\xE9\",\n",
    new: "      mpErrReasonConnectionFailed: \"\\xC9CHEC DE CONNEXION\",\n      mpErrReasonOfferFailed: \"IMPOSSIBLE DE CR\\u00c9ER LE CODE H\\u00d4TE\",\n      mpErrReasonAnswerFailed: \"IMPOSSIBLE DE REJOINDRE AVEC CE CODE\",\n      volMaster: \"VOLUME G\\u00c9N\\u00c9RAL\",\n      volMusic: \"VOLUME DE LA MUSIQUE\",\n      volSfx: \"VOLUME DES EFFETS\",\n      mpHintTimeout: \"Astuce : les deux joueurs doivent \\u00eatre en ligne. V\\u00e9rifie ta connexion et appuie sur R\\u00c9ESSAYER.\",\n      mpHintClosedTab: \"Astuce : l'autre joueur a ferm\\u00e9 l'onglet du jeu. Demande-lui de l'ouvrir \\u00e0 nouveau, puis appuie sur R\\u00c9ESSAYER.\",\n      mpHintBadCode: \"Astuce : copie TOUT le code de l'autre joueur (toutes les lignes), puis colle-le \\u00e0 nouveau.\",\n      mpHintVersion: \"Astuce : les deux joueurs doivent utiliser la m\\u00eame version du jeu. Demande \\u00e0 l'autre joueur de recharger la page.\",\n      mpHintHostNotReady: \"Astuce : l'h\\u00f4te n'a pas encore fini de configurer. Attends un instant, puis appuie sur R\\u00c9ESSAYER.\",\n      mpHintOfferFailed: \"Astuce : v\\u00e9rifie que tu es en ligne et autorise le navigateur \\u00e0 utiliser le r\\u00e9seau. Puis appuie sur R\\u00c9ESSAYER.\",\n      mpHintAnswerFailed: \"Astuce : le code est peut-\\u00eatre ancien ou d\\u00e9j\\u00e0 utilis\\u00e9. Demande un nouveau code \\u00e0 l'h\\u00f4te.\",\n      mpHintConnect: \"Astuce : les deux joueurs doivent \\u00eatre en ligne en m\\u00eame temps. R\\u00e9essaie et garde l'onglet ouvert.\",\n      mpHintGeneric: \"Astuce : appuie sur R\\u00c9ESSAYER. Si cela \\u00e9choue encore, copie la ligne JOURNAL ci-dessous et envoie-la au d\\u00e9veloppeur.\",\n      mpSlotConnectedLabel: \"Connect\\xE9\",\n",
  },
  {
    name: "i18n-extra-ar",
    old: "      mpErrReasonConnectionFailed: \"\\u0641\\u0634\\u0644 \\u0627\\u0644\\u0627\\u062A\\u0635\\u0627\\u0644\",\n      mpSlotConnectedLabel: \"\\u0645\\u062A\\u0635\\u0644\",\n",
    new: "      mpErrReasonConnectionFailed: \"\\u0641\\u0634\\u0644 \\u0627\\u0644\\u0627\\u062A\\u0635\\u0627\\u0644\",\n      mpErrReasonOfferFailed: \"\\u062a\\u0639\\u0630\\u0631 \\u0625\\u0646\\u0634\\u0627\\u0621 \\u0631\\u0645\\u0632 \\u0627\\u0644\\u0645\\u0636\\u064a\\u0641\",\n      mpErrReasonAnswerFailed: \"\\u062a\\u0639\\u0630\\u0631 \\u0627\\u0644\\u0627\\u0646\\u0636\\u0645\\u0627\\u0645 \\u0628\\u0647\\u0630\\u0627 \\u0627\\u0644\\u0631\\u0645\\u0632\",\n      volMaster: \"\\u0645\\u0633\\u062a\\u0648\\u0649 \\u0627\\u0644\\u0635\\u0648\\u062a \\u0627\\u0644\\u0639\\u0627\\u0645\",\n      volMusic: \"\\u0645\\u0633\\u062a\\u0648\\u0649 \\u0635\\u0648\\u062a \\u0627\\u0644\\u0645\\u0648\\u0633\\u064a\\u0642\\u0649\",\n      volSfx: \"\\u0645\\u0633\\u062a\\u0648\\u0649 \\u0635\\u0648\\u062a \\u0627\\u0644\\u0645\\u0624\\u062b\\u0631\\u0627\\u062a\",\n      mpHintTimeout: \"\\u0646\\u0635\\u064a\\u062d\\u0629: \\u064a\\u062c\\u0628 \\u0623\\u0646 \\u064a\\u0643\\u0648\\u0646 \\u0627\\u0644\\u0644\\u0627\\u0639\\u0628\\u0627\\u0646 \\u0645\\u062a\\u0635\\u0644\\u064a\\u0646. \\u062a\\u062d\\u0642\\u0642 \\u0645\\u0646 \\u0627\\u062a\\u0635\\u0627\\u0644\\u0643 \\u0648\\u0627\\u0636\\u063a\\u0637 \\u0625\\u0639\\u0627\\u062f\\u0629 \\u0627\\u0644\\u0645\\u062d\\u0627\\u0648\\u0644\\u0629.\",\n      mpHintClosedTab: \"\\u0646\\u0635\\u064a\\u062d\\u0629: \\u0623\\u063a\\u0644\\u0642 \\u0627\\u0644\\u0644\\u0627\\u0639\\u0628 \\u0627\\u0644\\u0622\\u062e\\u0631 \\u062a\\u0628\\u0648\\u064a\\u0628 \\u0627\\u0644\\u0644\\u0639\\u0628\\u0629. \\u0627\\u0637\\u0644\\u0628 \\u0645\\u0646\\u0647 \\u0641\\u062a\\u062d\\u0647 \\u0645\\u0631\\u0629 \\u0623\\u062e\\u0631\\u0649 \\u062b\\u0645 \\u0627\\u0636\\u063a\\u0637 \\u0625\\u0639\\u0627\\u062f\\u0629 \\u0627\\u0644\\u0645\\u062d\\u0627\\u0648\\u0644\\u0629.\",\n      mpHintBadCode: \"\\u0646\\u0635\\u064a\\u062d\\u0629: \\u0627\\u0646\\u0633\\u062e \\u0631\\u0645\\u0632 \\u0627\\u0644\\u0644\\u0627\\u0639\\u0628 \\u0627\\u0644\\u0622\\u062e\\u0631 \\u0628\\u0627\\u0644\\u0643\\u0627\\u0645\\u0644 (\\u0643\\u0644 \\u0627\\u0644\\u0623\\u0633\\u0637\\u0631) \\u062b\\u0645 \\u0627\\u0644\\u0635\\u0642\\u0647 \\u0645\\u0631\\u0629 \\u0623\\u062e\\u0631\\u0649.\",\n      mpHintVersion: \"\\u0646\\u0635\\u064a\\u062d\\u0629: \\u064a\\u062c\\u0628 \\u0623\\u0646 \\u064a\\u0633\\u062a\\u062e\\u062f\\u0645 \\u0627\\u0644\\u0644\\u0627\\u0639\\u0628\\u0627\\u0646 \\u0646\\u0641\\u0633 \\u0625\\u0635\\u062f\\u0627\\u0631 \\u0627\\u0644\\u0644\\u0639\\u0628\\u0629. \\u0627\\u0637\\u0644\\u0628 \\u0645\\u0646 \\u0627\\u0644\\u0644\\u0627\\u0639\\u0628 \\u0627\\u0644\\u0622\\u062e\\u0631 \\u062a\\u062d\\u062f\\u064a\\u062b \\u0627\\u0644\\u0635\\u0641\\u062d\\u0629.\",\n      mpHintHostNotReady: \"\\u0646\\u0635\\u064a\\u062d\\u0629: \\u0644\\u0645 \\u064a\\u0646\\u062a\\u0647\\u0650 \\u0627\\u0644\\u0645\\u0636\\u064a\\u0641 \\u0645\\u0646 \\u0627\\u0644\\u0625\\u0639\\u062f\\u0627\\u062f \\u0628\\u0639\\u062f. \\u0627\\u0646\\u062a\\u0638\\u0631 \\u0642\\u0644\\u064a\\u0644\\u0627\\u064b \\u062b\\u0645 \\u0627\\u0636\\u063a\\u0637 \\u0625\\u0639\\u0627\\u062f\\u0629 \\u0627\\u0644\\u0645\\u062d\\u0627\\u0648\\u0644\\u0629.\",\n      mpHintOfferFailed: \"\\u0646\\u0635\\u064a\\u062d\\u0629: \\u062a\\u062d\\u0642\\u0642 \\u0645\\u0646 \\u0627\\u062a\\u0635\\u0627\\u0644\\u0643 \\u0628\\u0627\\u0644\\u0625\\u0646\\u062a\\u0631\\u0646\\u062a \\u0648\\u0627\\u0633\\u0645\\u062d \\u0644\\u0644\\u0645\\u062a\\u0635\\u0641\\u062d \\u0628\\u0627\\u0633\\u062a\\u062e\\u062f\\u0627\\u0645 \\u0627\\u0644\\u0634\\u0628\\u0643\\u0629 \\u062b\\u0645 \\u0627\\u0636\\u063a\\u0637 \\u0625\\u0639\\u0627\\u062f\\u0629 \\u0627\\u0644\\u0645\\u062d\\u0627\\u0648\\u0644\\u0629.\",\n      mpHintAnswerFailed: \"\\u0646\\u0635\\u064a\\u062d\\u0629: \\u0642\\u062f \\u064a\\u0643\\u0648\\u0646 \\u0631\\u0645\\u0632 \\u0627\\u0644\\u062f\\u0639\\u0648\\u0629 \\u0642\\u062f\\u064a\\u0645\\u0627\\u064b \\u0623\\u0648 \\u0645\\u0633\\u062a\\u062e\\u062f\\u0645\\u0627\\u064b. \\u0627\\u0637\\u0644\\u0628 \\u0645\\u0646 \\u0627\\u0644\\u0645\\u0636\\u064a\\u0641 \\u0631\\u0645\\u0632\\u0627\\u064b \\u062c\\u062f\\u064a\\u062f\\u0627\\u064b.\",\n      mpHintConnect: \"\\u0646\\u0635\\u064a\\u062d\\u0629: \\u064a\\u062c\\u0628 \\u0623\\u0646 \\u064a\\u0643\\u0648\\u0646 \\u0627\\u0644\\u0644\\u0627\\u0639\\u0628\\u0627\\u0646 \\u0645\\u062a\\u0635\\u0644\\u064a\\u0646 \\u0641\\u064a \\u0627\\u0644\\u0648\\u0642\\u062a \\u0646\\u0641\\u0633\\u0647. \\u062d\\u0627\\u0648\\u0644 \\u0645\\u0631\\u0629 \\u0623\\u062e\\u0631\\u0649 \\u0648\\u0623\\u0628\\u0642\\u0650 \\u062a\\u0628\\u0648\\u064a\\u0628 \\u0627\\u0644\\u0644\\u0639\\u0628\\u0629 \\u0645\\u0641\\u062a\\u0648\\u062d\\u0627\\u064b.\",\n      mpHintGeneric: \"\\u0646\\u0635\\u064a\\u062d\\u0629: \\u0627\\u0636\\u063a\\u0637 \\u0625\\u0639\\u0627\\u062f\\u0629 \\u0627\\u0644\\u0645\\u062d\\u0627\\u0648\\u0644\\u0629. \\u0625\\u0630\\u0627 \\u0641\\u0634\\u0644 \\u0645\\u0631\\u0629 \\u0623\\u062e\\u0631\\u0649 \\u0641\\u0627\\u0646\\u0633\\u062e \\u0633\\u0637\\u0631 \\u0627\\u0644\\u0633\\u062c\\u0644 \\u0623\\u062f\\u0646\\u0627\\u0647 \\u0648\\u0623\\u0631\\u0633\\u0644\\u0647 \\u0644\\u0644\\u0645\\u0637\\u0648\\u0631.\",\n      mpSlotConnectedLabel: \"\\u0645\\u062A\\u0635\\u0644\",\n",
  },
];

export const ALL_PATCHES = [
  MISSION_PATCH,
  MISSION_PATCH_2,
  MISSION_PATCH_3,
  MISSION_PATCH_4,
  ...COUNT_PATCHES,
  A11Y_MAIN_RETURN_PATCH,
  ...A11Y_PATCHES,
  LOADING_PATCH,
  ...FEATURE_PATCHES,
];
