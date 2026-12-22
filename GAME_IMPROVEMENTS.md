# Pixel Runner Horizons — 10 Improvement Points

These points come from reading `game.js`, `index.html`, and `styles.css` at commit `a2a470f`. I did not play every world end to end. Each point lists the current issue, the change to make, and the files to change.

## 1. Make the game description match the real content

**Issue:** `index.html` says “20-Biome” and its meta description says “20 handcrafted worlds”. The menu says “48 WORLDS”, and the worlds page has 54 cards: 48 worlds plus 6 minigames.

**Fix:** Use one number everywhere. Use “48 worlds + 6 minigames” in the page title, meta description, and menu subtitle. Read the total from `BIOME_OPTIONS.length` and `MINI_GAMES_CATALOG.length` when possible.

**Files:** `index.html`, `game.js` (`UI_STRINGS` in all five languages).

## 2. Split `game.js` into source files and a build step

**Issue:** `game.js` is one 110,733-line file. It mixes React, the engine, renderers, storage, and UI. Comments like `// src/game/biomes/frost.ts` show the original source is gone. A small edit can break any part of the game, and merges are hard.

**Fix:** Move the code back into small modules, for example `engine/`, `render/`, `ui/`, and `data/`. Add a small bundler with `npm run build` to make the old single `game.js`. Keep the old file out of Git after the split. Add a `package.json` with `check` and `build` scripts.

**Files:** new `src/`, `package.json`, `game.js` (generated).

## 3. Stop autosounding and `window.__engine` in production

**Issue:** Line 104515 sets `window.__engine = engine` in every load. Any page script or browser extension can read or change coins, unlocks, and game state. This was useful for testing, but it is a cheat and a security risk.

**Fix:** Wrap it in `if (import.meta.env.DEV)` or a URL flag that is disabled in production. Add a small `window.gameDebug` only in a test build.

**Files:** `game.js` (React root setup near line 104515), build config.

## 4. Add a working mobile input test and fix pointer handling

**Issue:** The page sets `user-scalable=no` in `index.html`. That blocks zoom for users who need it. The game also hides double-tap zoom by CSS and uses many small HUD buttons. On phones, a tap can miss the jump or dash area.

**Fix:** Remove `user-scalable=no` and set a sensible minimum zoom. Make the jump and dash touch zones large, show them only on touch devices, and test on a portrait phone and a landscape tablet. Keep the keyboard controls unchanged.

**Files:** `index.html`, `styles.css`, `game.js` (HUD and pointer handlers).

## 5. Make multiplayer connect without copying codes when possible

**Issue:** In the current flow, the host and guest must copy and paste long codes by hand. My browser test stayed at “CONNECTING...”. There is no TURN server, so players behind strict routers may never connect. There is also no host migration; when the host leaves, the room returns to the lobby.

**Fix:** Add a simple room code with a small relay server, or use a WebRTC library that includes TURN. Show clear errors for “network blocked”, “host left”, and “version mismatch”. Add a host-migration option later, after the basic connection is reliable.

**Files:** `game.js` (`WebRtcMultiplayerClient` and multiplayer UI), new server code if a relay is used.

## 6. Add a save backup and restore option

**Issue:** Progress lives only in `localStorage`. A user who clears site data, changes browser, or plays on another device loses coins, worlds, badges, and mission progress. There is no export or import button.

**Fix:** Add “Export save” and “Import save” buttons in Settings. Use a small JSON file with a version number. Check the file before loading it and show a message if it is invalid. Do not put personal data in the file.

**Files:** `game.js` (storage helpers and settings UI).

## 7. Add keyboard and screen-reader support to the menus

**Issue:** The game has good `aria-label`s on some HUD controls, but the world cards and many menu controls are plain `div` or `button` elements with little context. Keyboard users cannot always tell which card is selected, and screen readers may not announce progress changes.

**Fix:** Use real buttons for every selectable card, add `aria-pressed` or `aria-current` for the selected card, and move focus to the dialog when it opens. Announce coin and unlock changes with a live region. Test with the keyboard only and with a screen reader.

**Files:** `game.js` (world, style, upgrades, badges, and multiplayer panels).

## 8. Reduce the number of daily tasks that need a specific world

**Issue:** Daily missions can ask for a world the player has not unlocked. The missions page then shows a task that cannot be completed today. This is worse for new players with few coins.

**Fix:** Pick daily missions from the worlds the player has unlocked, or add a “reroll one mission” option. Keep one general mission, such as “collect 240 coins”, so every player can always make progress.

**Files:** `game.js` (mission generation and missions UI).

## 9. Improve the loading and startup state

**Issue:** The HTML body starts with `data-state="title"` and an empty `#root`. On a slow connection the page is blank until `game.js` loads. If `game.js` fails, users see nothing and get no error.

**Fix:** Add a small static loading message inside `#root`. Add a timeout that shows “Could not load the game” and a reload button. Keep the message out of the way once React starts.

**Files:** `index.html`, `styles.css`.

## 10. Add a small automated test set and a clear release checklist

**Issue:** The project has no `package.json`, no tests, and no build check. Today the only checks are `node --check game.js` and manual browser tests. Regressions in clocks, badges, storage, and the new multiplayer packets are easy to miss.

**Fix:** Add a small test runner. Test these pure functions: day clock speed and Backwards VR day math, aurora profile variation, badge merge and reset, Random World selection, and world unlock costs. Add one smoke test that loads the page and checks for console errors. Keep a `CHECKS.md` with the exact commands for each change.

**Files:** new `package.json`, `tests/`, `CHECKS.md`.
