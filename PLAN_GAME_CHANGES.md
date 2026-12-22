# Game Changes Plan (Draft)

**Status:** DRAFT — awaiting approval. No runtime changes have been made.

**Date:** 2026-12-22

**Scope:** Plan only. After approval, implement the seven requested changes in the existing game.

## 0. Repository facts and target files

- The game is three static files: `game.js` (about 110,000 lines), `index.html`, and `styles.css`.
- `game.js` contains the bundled source code. Source comments such as `// src/App.tsx` name original modules, but those modules are not separate files in this repository.
- `index.html` only loads the stylesheet and `game.js`.
- `styles.css` is generated utility CSS. The UI uses utility classes in `game.js`.
- There is no `package.json`, build step, or test suite. The smallest useful checks are `node --check game.js` and manual browser tests.

### Target file map

| Work item | Target file | Main anchors in current `game.js` |
| --- | --- | --- |
| 1. Aurora UI removal | `game.js` | `UI_STRINGS` aurora keys (lines 82577, 83012, 83447, 83882, 84317); HUD badge (105916–105927); HUD payload/key (97433, 97468) |
| 2. Aurora variation | `game.js` | `computeAuroraIntensity` (30243); aurora call sites (89410, 92799); `drawFrostBackground` (63015–63047); background draw call (95735) |
| 3. Badges audit and fixes | `game.js` | storage (32987–33001); catalog/compute/reconcile (33003–33195); reconcile effect (105235–105312); toast (105623–105700); world page (107190–107235); badges panel (108650–108710) |
| 4. Backwards VR coin popups | `game.js` | coin popup push (94863–94893); popup update (95035–95041); final mirror blit (96951–96966); popup overlay (97027–97069) |
| 5. Backwards VR day counter | `game.js` | `computeDayCycleState` (30158–30174); VR init/start (88439–88490); reset (89386, 89474); update (92745–92800); start option (88779–88782) |
| 6. Day/night speed | `game.js` | same clock helpers and update sites as item 5 |
| 7. Random World minigame | `game.js` | catalog/unlock (33280–33387); selection parsing (33457–33480); engine select/start (88430–88520); multiplayer client (100376–101750); launch flow (104680–105160); picker and results (106650–106685, 107190–107235, 108987–109035) |

**No planned changes to `index.html` or `styles.css`.** Use existing utility classes for any new labels or buttons. All runtime edits go into `game.js`.

## 1. Frost Peaks aurora UI: remove strength and intensity readouts

### Current behavior

- A Frost Peaks HUD chip shows `AURORA: OFF/WEAK/STRONG/MAX`.
- The level is also in the HUD cache key and HUD payload.
- Five language tables contain `auroraLabel` and `auroraLevels`.
- The current file has no separate aurora debug panel or title tooltip. The HUD chip and its localized strings are the only player-facing aurora strength readouts found.

### Planned changes

1. Remove the `hud-aurora-badge` block from the HUD render.
2. Remove `auroraLabel` and `auroraLevels` from all five `UI_STRINGS` tables (English, Chinese, Spanish, French, Arabic).
3. Remove `auroraIntensity` from the HUD cache key and HUD payload. It is only used for display, so it does not need to cross the HUD boundary.
4. Keep the engine's aurora profile and `drawFrostBackground` behavior. Do not remove the visual aurora.
5. Remove any aurora readout found in debug text or tooltip attributes during implementation. Do not add a replacement readout.
6. Leave biome descriptions such as "clear aurora skies" unchanged. They describe the world, not the aurora level.

### Non-goals and safeguards

- Do not change `BIOME_SKY_THEMES`, `computeBlendedSkyPalette`, snow colors, mountain colors, or Frost Peaks ground colors.
- Do not change the Arctic Lake sub-biome or its transition.
- Do not remove the `auroraIntensity` field from HUD snapshot fixtures unless all readers are removed first.

### Edge cases

- The badge must stay hidden for Frost Peaks, Arctic Lake, and Frost Peaks reached through Virtual Reality simulation.
- Check all five languages. No visible `AURORA: OFF`, `WEAK`, `STRONG`, `MAX` text may remain.
- Check narrow screens and both themes. Removing the chip must not leave an empty flex item or shift nearby HUD chips.
- Check that HUD updates still run when only the aurora profile changes; the visual is on the canvas, not in React HUD state.

### Verification

- Start Frost Peaks in clear weather, blizzard, and hail. Confirm no aurora level chip, tooltip, or debug readout.
- Inspect the HUD panel and language switcher for each locale.
- Compare sky, mountain, snow, and ground colors with the pre-change build at the same day phase.
- Check the Frost Peaks world preview and Arctic Lake transition.

## 2. Frost Peaks aurora variation

### Root cause

`computeAuroraIntensity` is deterministic:

- Blizzard or hail always gives level 1.
- Clear weather gives `(dayNumber % 4 === 0) ? 3 : (dayNumber % 4 === 2) ? 2 : 1`.

Every session follows the same cycle. There is no per-session or per-cycle seed.

### Planned design

1. Add a small seeded random helper for aurora only. Do not use `Math.random()` inside the draw loop.
2. Store an aurora cycle profile on the engine:
   - `seed`: an integer rolled when a Frost Peaks run or Frost Peaks cycle starts.
   - `level`: 0 to 3 for the current day cycle.
   - `variant`: a small integer that changes curtain phase offset, curtain spacing, and ray height within safe limits.
   - `cycleKey`: biome, day number, and weather-clear state used to detect a new roll.
3. Add a pure function such as `rollAuroraProfile(seed, biome, dayNumber, weather)`.
   - Roll once at run start and once at each new day boundary.
   - Roll again when the player enters Frost Peaks or when Virtual Reality simulates Frost Peaks.
   - Do not reroll on every frame, resize, pause, or weather change. If weather becomes blizzard or hail, clamp the existing profile to level 1.
   - Use a weighted level roll rather than a fixed sequence. Keep all four visual levels possible in clear weather.
4. Pass the profile to `drawFrostBackground` instead of only an integer. Keep a default profile for preview callers.
5. Keep lighting independent:
   - `computeBlendedSkyPalette("frost", cycleProgress)` remains the only source of sky, star, snow, and mountain lighting.
   - `nightBlend`, `pal.starAlpha`, and all color choices remain unchanged in meaning.
   - Aurora variation changes only aurora curtains: level, phase offset, height, spacing, and color order. Do not let it brighten the whole sky or change ground visibility.
6. Use the seeded profile in the Virtual Reality transition buffer too, so the aurora does not jump at the end of a transition.
7. In multiplayer, the host includes the aurora seed/profile in the existing environment sync and launch data. Guests use the host profile. Guests do not roll their own aurora.

### Edge cases

- Daytime: a high aurora level must still be invisible or faint through the existing `nightBlend` rule. Do not override `nightBlend`.
- Blizzard or hail: cap at level 1. When clear weather returns, recompute from the stored cycle seed and do not create a new seed.
- Day rollover: roll once at the wrap boundary. Avoid a double roll from both the day check and the weather check.
- Backwards VR or Virtual Reality simulation entering Frost Peaks: use the effective biome and the active run mode.
- Pause, resize, or returning from the menu: keep the same profile.
- Two clients in one run: same host seed and profile. Two separate single-player sessions: different seeds.
- Very small viewport or large `scrollDist`: keep all curtain coordinates finite and inside the drawable band.

### Verification

- Run Frost Peaks several times on the same day number. Confirm that clear-weather aurora shape or strength changes between sessions.
- Run through at least three day boundaries in one Frost Peaks session. Confirm a new profile at each boundary, not every frame.
- Test clear, blizzard, and hail. Confirm weather clamping and recovery.
- Compare sky, snow, mountains, and ground colors across aurora levels at the same night phase. They must match the lighting baseline.
- Test Frost Peaks through Virtual Reality simulation and as an Arctic Lake sub-biome.
- In multiplayer, compare host and guest at the same phase.

## 3. Badges system audit

### Trigger audit

The catalog has 40 badges (`b1`–`b40`). All are evaluated in one React effect that calls `reconcileBadges`.

| Badges | Metric | Audit result |
| --- | --- | --- |
| b1 | Total runs | Source is valid. |
| b2–b4 | Best run distance | Source is valid, but the effect depends on a changing overall record instead of the run distance itself. |
| b5–b7 | Total coins collected | Career counter is valid. |
| b8 | Total dashes | **Stale trigger:** career counter updates, but the effect has no dash dependency. |
| b9 | Total ducks | **Stale trigger:** career counter updates, but the effect has no duck dependency. |
| b10–b12 | Unlocked worlds | Source is valid. The catalog has 48 worlds, matching the badge cap. |
| b13–b14 | Daily login streak | Reads current streak on each reconcile. Can be stale until another trigger runs. |
| b15–b16 | Completed missions | Mission state is present. Valid when the effect runs. |
| b17 | Spinner jackpot | Career counter is read in the effect, but no dedicated trigger exists. |
| b18 | Underwater meters | Career counter updates, but it is not in the effect dependencies. |
| b19 | High radiation survived | Career counter updates outside the effect dependencies. |
| b20 | Dino escapes | Career counter updates outside the effect dependencies. |
| b21 | Multiplayer connected | Valid. Current connection state is also merged in. |
| b22 | Multiplayer wins | Valid when career state refreshes. |
| b23–b24 | Unlocked cosmetics | Reconcile effect uses real counts. The toast uses zero counts. |
| b25 | Upgrade level 5+ | Reconcile effect uses the real maximum. Toast and world page pass zero. |
| b26 | Powerups collected | Has a run-count dependency. Valid. |
| b27 | Heart regenerations | Has a heal-count dependency. Valid. |
| b28 | Nights survived | Uses the day number as a trigger. Valid. |
| b29 | Hazards dodged | Career counter updates, but no dedicated dependency exists. |
| b30 | Combined score | **Stale trigger:** `hud.combinedScore` is read but is not a dependency. |
| b31–b32 | Egg-cracking record | Has a run-count dependency. Valid. |
| b33–b34 | Backwards VR Day 0 and negative days | Trigger depends on the broken day counter in item 5. |
| b35–b36 | Flying time and coins | Has run-count dependencies. Valid. |
| b37–b38 | Speed shifts | Has a shift-count dependency. Valid. Description b37 says "survive 5 speed shifts"; code uses the best single-run shift count. |
| b39–b40 | Infinite Runner time | Has a run-count dependency. Valid. |

### Root causes

1. **Missing triggers.** Several career counters change without causing the reconcile effect to run. Unlocks arrive late, or not until an unrelated action.
2. **Four copies of the stats builder.** The reconcile effect, unlock toast, world page, and badges panel each build their own stats object. The toast passes `unlockedCosmeticsCount: 0` and `maxUpgradeLevel: 0`; the world page also passes `maxUpgradeLevel: 0`. The same badge can show different progress or lock state on different screens.
3. **Unlock status is computed in the UI.** Persisting is a side effect of one render path. A badge earned before the effect runs, or on a screen where only `computeArcadeBadgesStatus` runs, is not persisted until that effect fires.
4. **Unsafe load.** `loadUnlockedBadgeIds` accepts any string, keeps duplicates, and keeps IDs that are not in the catalog. Unknown IDs survive repeated saves because saving only happens on a new unlock.
5. **Overwrite save.** `saveUnlockedBadgeIds` writes only the array from the current tab. A second tab can overwrite a newer union and cause the badge to unlock again.
6. **Stale memory cache across tabs.** `safeStorageGet` returns `memoryStorage` before reading `localStorage`. A tab does not see badge IDs written by another tab after its first read.
7. **Queue dedupe is too narrow.** `setBadgeUnlockQueue` prevents duplicates only inside the current queue. After the first toast leaves the queue, a repeated "newly unlocked" result can enqueue it again.
8. **Reset does not clear all announcement state.** Reset clears storage and the queue, but there is no separate announced-ID set to clear. This matters once one is added.
9. **Dependent on the clock fix:** `b33`/`b34` depend on a day number that currently has two clocks. Item 5 is required before these triggers are reliable.

### Fix design

1. **One stats selector.**
   - Add a pure `buildBadgeStats({ careerStats, hud, unlockedWorlds, unlockedCosmetics, upgrades, loginStreak, completedMissions, multiplayerConnected })`.
   - Compute one badge list in `App` from that selector and pass it to the panel, world page, and toast.
   - The toast looks up badge metadata by ID from the catalog and uses the shared status. It must not recompute with zero counts.
2. **Reliable change signal.**
   - Add a small monotonic revision value that changes on every `saveCareerStats` or `bumpCareerStats`, and expose it in the HUD snapshot.
   - Include that revision and the remaining relevant HUD values in the reconcile effect dependencies.
   - This replaces a fragile list of dozens of counters. It also covers dashes, ducks, jackpots, radiation, escapes, hazards, and combined score.
3. **Validated load.**
   - Keep only IDs that exist in `ARCADE_BADGES_CATALOG`.
   - Remove duplicate IDs and preserve first-seen order.
   - Treat non-array, malformed, or unknown data as an empty or reduced valid set. Do not crash.
   - Keep storage key `pixel_runner_badges_unlocked_v1`; the stored format is still a string array.
4. **Union save from fresh storage.**
   - Before saving, read the latest persisted IDs directly from `localStorage` when available, then merge: latest disk IDs + current in-memory IDs + newly unlocked IDs.
   - Deduplicate and filter again, then write.
   - Do not trust the tab's cached memory copy for this merge.
   - On boot, reconcile once. A player who already meets a condition gets one unlock and one saved ID.
5. **Separate announcement tracking.**
   - Keep an in-memory `announcedBadgeIds` set.
   - Enqueue only IDs returned by reconcile that are not in that set.
   - Mark them announced when queued. A storage write failure must not create a second toast in the same session.
   - Clear this set on full progress reset.
6. **Clean reset.**
   - `resetAllProgress` clears badge storage, cached badge memory, announced IDs, the toast queue, and the React career state in the same flow. It must not immediately reconcile old stats back into unlocks.
7. **Keep badge rules unchanged.**
   - Do not change thresholds or catalog names in this work.
   - Do not add badges for Random World. It was not requested.
   - Leave the b37 wording alone or change only its wording to "best single-run shift count"; this is a text decision for approval, not a rule change.

### Edge cases

- Fresh profile with no storage.
- Existing profile that already meets several thresholds. It must unlock each once on the first boot after this fix.
- Missing, corrupt, duplicate, or unknown IDs in storage.
- Storage unavailable or quota full. Unlock remains visible in this session; do not repeat the toast in the same session.
- Two tabs: tab A unlocks, tab B saves another badge. Neither save may erase the other tab's IDs.
- Retry reset: no badge returns from stale React state or memory cache.
- Progress past a threshold must not unlock again after reload, after switching tabs, or after the toast drains.
- A badge persisted at an earlier version stays unlocked after the player's current stat is reset by a game rule.
- Negative Backwards VR day numbers must not unlock b33/b34 twice after item 5.
- Progress cannot be negative, `NaN`, or above the badge maximum.

### Verification

- Unit-check the pure normalizer and reconciler from a browser console or a small temporary Node harness that loads only the pure functions. Test duplicate IDs, unknown IDs, malformed JSON, and already-met thresholds.
- Seed a profile just below a threshold, perform the action, and confirm exactly one toast.
- Reload immediately, reload twice, and open a second tab. Confirm no duplicate toast and no lost ID.
- Check badge counts and progress on all three surfaces: toast, badges panel, and world page. b23–b25 are the key cases.
- Trigger b8, b9, b18–b20, b29, and b30 without collecting a coin. They must unlock from their own action.
- Reset progress. Confirm zero unlocked and no immediate re-unlock.
- Confirm all 40 catalog IDs render an icon and title.

## 4. Backwards VR coin popups

### Root cause

- In the `vrBackwards` minigame, the finished buffer is drawn with a horizontal mirror: translate to the right edge, then `scale(-1, 1)` (lines 96953–96961).
- Coin pickups are drawn inside that buffer, so their visual X is mirrored.
- Coin popups are queued with the unmirrored pickup X and Y (lines 94883–94889).
- Popups are drawn later in the high-resolution overlay pass, after the mirror is restored (lines 97027–97069). Their X is therefore on the wrong side of the screen in this mode.
- The popup text itself is already drawn upright. The defect is the coordinate space, and the popup follows the coin, not the player.

### Fix design

1. Add an explicit popup anchor contract:
   - Existing world-space popups keep their current behavior.
   - Coin popups in `vrBackwards` use `space: "player-local"` with a vertical offset from the head.
   - Store no buffer X for this type. Resolve the position at draw time from the current player's visual position.
2. Add a helper that converts a buffer X to the final viewport X for the active mode:
   - Normal modes: `x`.
   - `vrBackwards`: mirrored buffer X, `gridW - x`.
   - Use it only for popups that are truly world-anchored. The new coin popup is player-anchored, so it uses the player's visual head X directly.
3. Resolve the local anchor every frame:
   - X: center of the visible runner, using the runner's current width and camera lead.
   - Y: top of the runner's current visual bounds, with a margin above the head. Use the ducking height while ducking and include `jumpY` while jumping.
   - Add a small per-popup stack offset when several coin popups are active at once.
4. Keep "up" as screen-up. Do not apply the horizontal mirror, a vertical flip, a 180-degree rotation, or a canvas transform to the popup. The text and coin icon must read normally to the viewer.
5. The popup stays above the player's head while it fades and rises. It follows the player if the player jumps or ducks during the short life. It stays above the correct side even when the magnet pulls a coin in from the left or right.
6. Use the same overlay draw path `drawPixelBitmapText` and icon drawing. Do not move popups back into the mirrored buffer.
7. Do not alter the world mirror or the `vrBackwards` world-card preview mirror (lines 98471–98486). Both are intentional visuals.

### Edge cases

- Coin collected at the left or right edge; the icon and text must stay on screen without crossing to the opposite side of the player.
- Player at maximum jump height near the top. Keep the popup fully visible. Do not place it below the head just to satisfy top clamping.
- Ducking under a flying obstacle.
- Magnet pickup and several coins collected in the same frame.
- Localized coin words have different widths. Center by measured text plus icon width.
- High-DPI canvas, narrow phone viewport, browser resize, camera shake, and pause. Coordinates must be recalculated from the current canvas size.
- Game over while a popup is fading.
- Other pickups still use their existing world-space popup code. Their behavior is outside this requested change; note them for a possible follow-up if the same mirror offset is observed.

### Verification

- Start Backwards VR and collect a coin while standing still. The popup must sit directly above the visible runner, on the same side as the mirrored runner, and read upright.
- Repeat while jumping, ducking, and collecting a magnet-pulled coin.
- Repeat at both screen edges and on a narrow viewport.
- Confirm text and coin icon are not mirrored and the popup rises upward.
- Confirm normal worlds, Virtual Reality simulation, and the other four minigames are unchanged.
- Pause the game or resize during the popup life and confirm no jump to the wrong side.

## 5. Backwards VR day counter

### Root causes

1. **Two clocks.** `elapsedDayUnits` advances forward for the sky and phase. `miniGameVrDaysElapsed` advances a second time for the Backwards VR day number. They are unrelated.
2. **Derived value overwritten.** `computeDayCycleState` derives a day number from forward units, then Backwards VR replaces `this.dayNumber` with `2 - floor(miniGameVrDaysElapsed)`. The HUD day, phase, and sky can describe different times.
3. **Inconsistent initialization.** `resetGameState` sets day 1 and units 0. `selectMiniGame` and `startMiniGame` then separately set day 2 and units 1. The phase remains DUSK while the day is forced to 2. `startMultiplayerRun` separately overwrites day after reset.
4. **No lower bound.** The reverse formula keeps producing large negative days for as long as a run lasts. It has no safe clamp and no shared wrap rule.
5. **Negative-number modulo.** `computeDayCycleState` already wraps phase with a positive modulo, but its day formula assumes non-negative units. A signed clock needs floor division, not truncation.

### Fix design

Use one signed clock, `elapsedDayUnits`, as the only source of truth.

1. **Define cycle constants in one place:**
   - `DAY_PHASE_COUNT = BG_PHASES.length` (currently 4).
   - `DAY_UNITS_PER_DAY = DAY_PHASE_COUNT` (4).
   - One phase lasts 1 unit. One full day wrap happens every 4 units.
2. **Make `computeDayCycleState(units)` safe for signed values:**
   - Reject non-finite input.
   - Clamp units to a finite safe range before math, for example `±4 × 100000`.
   - `cycleProgress = ((units % 4) + 4) % 4`.
   - `phaseIndex = Math.floor(cycleProgress) % 4`.
   - `dayNumber = Math.floor(units / 4) + 1`.
   - This gives: 4 → Day 2, 0 → Day 1, −4 → Day 0, −8 → Day −1.
   - Positive and negative wrap use the same code.
3. **Select the clock direction and rate by run mode:**
   - Normal run starts at units 0 (Day 1, DAY).
   - Backwards VR starts at units 5 (Day 2, DUSK). This keeps the current opening sky phase while making day 2 a real clock value. After 4 units backward it becomes Day 1, DUSK.
   - Backwards VR advances units at a negative rate. Normal runs advance at a positive rate.
   - Remove `miniGameVrDaysElapsed`, its resets, and its special day branch.
4. **Initialize through one helper.**
   - Add `initDayClock(mode, options)` and call it from one place after `resetGameState`, or pass the mode into `resetGameState`.
   - Do not assign `dayNumber`, `elapsedDayUnits`, and `cycleProgress` in separate patches.
   - Backwards VR run start sets the clock to units 5 before the first HUD emit.
   - Normal single-player and multiplayer starts set units 0, or the synced host units.
5. **Clamp load and init input.**
   - `normalizeDayUnits(value, mode)`: non-finite → mode default; clamp to the safe range; normal mode clamps below 0 to 0; Backwards VR clamps to its start maximum.
   - A host-supplied multiplayer day or units value is normalized before use. Never let a packet inject `Infinity`, `NaN`, or an unsafe integer.
   - Keep `dayNumber = dayState.dayNumber` as the only update in the frame loop.
6. **Keep side effects tied to the one clock:**
   - Update `bgIdx`, `phaseName`, `cycleProgress`, and `totalCycleProgress` from the same state object.
   - Update b33/b34 career flags when the computed day number reaches 0 or below 0. Run them once per threshold crossing, not on every frame.
   - Advance lunar days only in forward normal runs, as today.
   - Update Backwards VR best day with `Math.min`, not with the forward "greater than" rule.
   - Do not write negative Backwards VR days into normal-world record fields.

### Edge cases

- Backwards VR launch must show Day 2 on the first frame. There must be no one-frame Day 1 flash.
- Pausing or being frozen by the multiplayer countdown must not advance the clock.
- Time steps with large `dt` must cross at most the correct number of boundaries; repeated badge counts must not fire per frame.
- Normal run: 0 → Day 1; 3.999 → Day 1; 4 → Day 2. Backwards: 5 → Day 2 DUSK; 1 → Day 1 DUSK; −3 → Day 0 DUSK; −7 → Day −1 DUSK.
- Reload starts a fresh run at the mode default. No day number is loaded from storage.
- A malformed or huge host day is clamped, not propagated to HUD, records, or badges.
- Two clocks must not remain. Searches for `miniGameVrDaysElapsed` should return zero code references after implementation.
- Virtual Reality simulation can change biomes, but it must not change the Backwards VR clock direction.

### Verification

- Start Backwards VR. Confirm the HUD shows Day 2 immediately and that sky phase and day wrap together.
- Wait for Day 1, Day 0, and a negative day. Confirm b33 unlocks at Day 0 and b34 unlocks at the first negative day, each once.
- Check the sky phase and day label at each boundary in the same frame.
- Check normal worlds at the 4-unit boundary. They must still start at Day 1 and wrap to Day 2.
- Test pause and the multiplayer countdown freeze.
- Test with an injected large step and malformed init value in the console. Confirm a clamped finite result and no repeated badge bump.

## 6. Day/night speed: 2x progression

### Current rates

- Normal update: `elapsedDayUnits += dt * 0.045 / 4`.
- Backwards VR update: `miniGameVrDaysElapsed += dt * 0.095`.
- At the current normal rate, one unit takes about 88.9 seconds and one full four-unit day takes about 355.6 seconds.
- At the current Backwards VR rate, its separate day number changes about every 10.5 seconds.

### Planned change

1. Add one explicit `DAY_SPEED_MULT = 2` next to the cycle constants.
2. Apply the multiplier once inside the single clock update helper:
   - Normal rate: `0.045 / 4 × 2 = 0.0225` units per second, direction positive.
   - Backwards VR rate: `0.095 × 4 × 2 = 0.76` units per second, direction negative. The `× 4` converts its old one-day-per-unit counter to the canonical four-units-per-day clock, so its current cadence is kept and then doubled.
3. Do not change:
   - units per day (4),
   - phase count or phase order,
   - wrap boundary at every 4 units,
   - day formula,
   - badge thresholds,
   - sub-biome day checks beyond reaching days sooner,
   - random aurora seed changes beyond reaching a new day sooner.
4. Do not multiply `dt` at multiple call sites. A single multiplier prevents double-speed bugs such as 4x.
5. Existing weather roll thresholds stay at their unit boundaries. They will be reached twice as fast, as part of the same 2x clock.

### Expected timing after the change

| Clock | Before | After 2x |
| --- | --- | --- |
| Normal, one phase (1 unit) | about 88.9 s | about 44.4 s |
| Normal, one full day (4 units) | about 355.6 s | about 177.8 s |
| Backwards VR, one counted day | about 10.5 s | about 5.3 s |

These are nominal values. Pause, countdown freeze, and page suspension must not count as progression.

### Edge cases

- Do not double-advance during Virtual Reality biome transitions, pause, or menu preview.
- Do not use wall-clock timestamps for the clock. Keep using game `dt` so pause remains correct.
- Big frame gaps should cause one wrapped jump, not an unbounded loop or repeated badge writes.
- Existing players' saved best-day records keep their meaning. Day numbers still increment by exactly 1 at each wrap.
- Backwards VR and normal runs use different cadence constants by design. The direction and unit math are shared.

### Verification

- Measure normal phase and wrap times with a stopwatch at fixed speed. Expect about 44.4 s per phase and 177.8 s per full day.
- Confirm day increments and phase order are unchanged at wrap. Use the same test at a boundary close to 3.999 and 4.000 units.
- Confirm Backwards VR day changes near 5.3 s and still counts 2, 1, 0, negative.
- Pause for 10 seconds. Confirm the phase does not advance while paused.
- Check Frost Peaks aurora reroll and weather rolls happen only at their existing unit boundaries, now sooner.

## 7. “Random World” minigame

### Definition

Random World is a launcher card in the minigame catalog. It selects one normal playable world at random, avoids the immediately previous random selection, and starts a normal run in that world.

**Important rule:** once the world is chosen, the run is a normal world run. Do not keep `activeMiniGame = "randomWorld"` during play. Doing so would suppress normal coin, mission, badge, and record paths that check `!activeMiniGame`.

### 7.1 Catalog and availability

1. Add a `randomWorld` entry to `MINI_GAMES_CATALOG`:
   - name: `Random World`
   - `cost: 0`
   - `baseBiome: "desert"` for card preview and fallback food only
   - `badgeIds: []`
   - icon and short tag using existing UI conventions
2. Add `randomWorld` to the free defaults and valid IDs in `loadUnlockedMiniGames`.
   - Existing saves get it automatically; no paid unlock and no new storage key.
   - `saveUnlockedMiniGames` must keep it when it saves other IDs.
3. The picker already pages four cards at a time. With six catalog entries there will be two minigame pages. Check pagination, inspected card, and tier labels.
4. Update every switch or fallback that assumes the fifth catalog entry is `speedChanging`, especially the world-card best label and play count helpers. Unknown IDs must show a neutral label, not `SHIFTS`.

### 7.2 Single-player flow

1. Add a pure `pickRandomWorld({ pool, seed, previousWorldId })`:
   - `pool` is the sorted list of playable non-minigame world IDs currently unlocked for this player.
   - `seed` is an unsigned 32-bit integer from `crypto.getRandomValues` when available, with a safe fallback for older browsers.
   - Choose from the pool with seeded selection.
   - If the result equals `previousWorldId` and the pool has more than one entry, move to the next pool entry using a deterministic rule. This avoids repeats without rejecting a forced repeat when the pool has one world.
   - Save the chosen ID as `lastRandomWorldId` for the next random launch.
2. On Play from the Random World card:
   - Resolve the world before starting.
   - Set `activeMiniGame = null`, `biome = chosenWorld`.
   - Use the normal world start path, including normal records, missions, coins, badges, weather, and lunar day.
   - Keep a separate `randomWorldLaunch` marker only for HUD text such as `RANDOM WORLD → FROST PEAKS`, or show the normal world name.
3. Avoid re-rolling when the player only selects or inspects the card. Roll once when Play is pressed.
4. Do not allow the RNG to pick a minigame, Random World itself, or a locked world in single-player.
5. Immediate repeat rule is per session and per selector owner. Do not persist the last random world across reloads unless later requested.

### 7.3 Multiplayer ownership and sync

The host is the only authority for multiplayer selection. Guests must never roll a world from their own pool.

1. Add a canonical selection object:
   - `roundId` (host monotonic ID)
   - `mode`: `"world"` or `"randomWorld"`
   - `worldId`: the final real world ID
   - `seed`: unsigned 32-bit integer for Random World, otherwise `null`
2. **Host selection pool:** host's unlocked normal worlds only. The guest does not need that world unlocked. A guest may race in a host-selected locked world without permanently unlocking it.
3. **Sync before launch:**
   - When the host presses Start for Random World, the host rolls the world and seed once, then stores the selection.
   - The host sends `worldSelect { roundId, mode, worldId, seed }` to all connected guests.
   - Each guest validates the world ID and round ID, stores the selection, shows `Host picked: <World>`, and replies `worldSelectAck { roundId, worldId }`.
   - The host waits for an ack from every guest that will race. Only then does it compute `startAtEpochMs` and allow the existing countdown.
   - The host sends `start` with `roundId`, the same `worldId`, `seed`, and `mode`.
   - A guest launches only from a validated selection with matching `roundId`. It never falls back to its own random pick or to desert when validation fails.
4. **Reliability:** the existing data channel is unordered with zero retransmits. Control messages can be lost. Put launch-critical `worldSelect`, its ack, and `start` on a reliable ordered control path, or add ack plus timed retransmit on the existing path. Do not send the countdown start until the selection is acknowledged.
5. **Timeout:** if any required ack is missing at the deadline, the host cancels the launch and returns everyone to the lobby. No player starts a race. A retry creates a new `roundId`.
6. **Rematch:** generate a new `roundId`, seed, and world. Exclude the previous random world. Send a new `worldSelect`; do not reuse an old start packet.
7. **Duplicate packets:** each client applies one launch per `roundId`. Repeated `start` packets are ignored.
8. **Protocol:** adding Random World to multiplayer needs a protocol bump (`MULTIPLAYER_PROTOCOL_VERSION` 3 → 4, and `GAME_VERSION` 5.8 → 5.9). Old clients would ignore Random World or launch desert. Reject old clients at the existing version check with the normal version-mismatch message.
9. Include `mode` and `worldId` in the roster/lobby snapshot so a guest sees the host's current choice. For an ordinary world, the same launch handshake still sends a `worldId` so one code path handles both.

### Multiplayer UI changes

- **Host lobby select:** keep normal worlds and add `Random World` from the minigame list. Other minigames stay single-player only.
- **Host results select:** add Random World when the host is allowed to choose the next race/world. It must show the final world after launch, or "Random World" before launch, and never crash on the mini-game prefix.
- **Guest lobby/results:** show a read-only label for the host's selection, including `Random World → <World>` after the host rolls.
- **Guards:** replace blanket `parsed.isMiniGame → desert` rules with an explicit allowlist of `randomWorld`. Keep the existing block for the other minigames in connected multiplayer.
- **Connected state:** do not force `mpBiome` to desert while connected. Only normalize invalid or unavailable choices.
- **HUD:** show the actual resolved world name. The normal `biome-label` should be the real world, not "Random World". An optional small tag can show that the launch came from Random World.

### Edge cases

| Case | Required behavior |
| --- | --- |
| Only one eligible world | Pick it; the no-repeat rule cannot be satisfied. Do not loop forever. Include the seed in sync. |
| Guest has fewer unlocked worlds than host | Guest uses the host's resolved ID. No local eligibility check and no permanent unlock. |
| Host selects Random World, then changes to a normal world | Host sends a new selection with a new `roundId`. Guests discard the old unlaunched draft. |
| Late joiner in lobby | Receives the current host selection and normal readiness flow. |
| Late joiner during countdown or race | Joins as waiting for the next round. Do not inject the player into an active race or start a local countdown. |
| Guest disconnects before launch | Host cancels or recomputes the ack set before sending `start`. If `start` was not sent, the remaining players do not launch into a broken countdown. |
| Guest disconnects during countdown | Host aborts the pending launch, clears the countdown, and returns remaining players to lobby. |
| Guest disconnects during race | Race continues for remaining players. Mark the peer as left so results and wager settlement cannot wait forever for its final packet. |
| Host disconnects | No host migration in this change. Guests abort any countdown, clear the launch draft, clear remote peers, and return to the menu/lobby with a clear message. |
| Ack missing or malformed | Abort launch. Keep all players in lobby. Never silently substitute a world. |
| Duplicate or late old-round packets | Ignore packets whose `roundId` is not the active draft. Apply each launch once. |
| Old client joins new host | Version mismatch at handshake. Do not launch. |
| Random result is a world with a sub-biome or Virtual Reality | Use normal world start. Let existing day, sub-biome, and VR simulation rules run. |
| Page reload during launch | In-memory draft is gone. Return to lobby; no automatic resume. |

### Host migration decision

The current multiplayer topology is a star: the host holds all guest connections, and guests do not have channels to each other. Safe host migration would require building a new connection mesh or promoting a guest and reconnecting everyone. That is a separate networking change.

**Decision for this plan:** do not add host migration. On host loss, abort the round and return connected guests to a clean lobby state. This is safer than continuing with two different seeds or worlds.

### Verification

- Single-player: select Random World repeatedly. Each launch must pick an unlocked normal world and must not pick the same world twice in a row while two or more worlds are eligible.
- With only one unlocked world, launch twice. It must start that world both times.
- Confirm the resolved run uses normal coins, missions, badges, and records. Confirm `activeMiniGame` is `null` during play.
- Host-only worlds: host unlocks a world the guest does not have, then rolls it. Guest must launch the same world. Guest's single-player unlock list must remain unchanged.
- Two-client and three-client host tests: both/all guests start the countdown only after the host has their acks. All show the same resolved world.
- Force a lost first `worldSelect` or ack. Confirm retry or a clean cancel. No client may launch alone.
- Rematch three times. Each round must use a new seed and must not repeat the prior random world.
- Join a fourth client during a race. Confirm it waits for the next round.
- Close a guest during countdown and during a race. Confirm clean cancel or clean solo continuation.
- Close the host. Confirm guests do not continue with stale world data.
- Try a guest with the old protocol version. Confirm a version-mismatch error.
- Test a very narrow viewport for the card, selection labels, and results controls.

## 8. Suggested implementation order (after approval)

1. Add shared day-clock constants, signed `computeDayCycleState`, init helper, and clamping.
2. Apply the 2x multiplier and remove the Backwards VR second clock.
3. Add the popup space/anchor contract and fix Backwards VR coin popups.
4. Add the aurora profile seed, reroll rules, draw integration, then remove all aurora UI strings and HUD data.
5. Refactor badge stats selectors, normalization, union save, announcement tracking, and UI readers.
6. Add Random World catalog/pick helpers, single-player launch, multiplayer selection messages, reliable control delivery, UI guards, and protocol bump.
7. Run the focused browser checks for each item.

Keep commits small if commits are requested later: clock/popup/aurora/badges/random-world should be separable. Do not commit or push as part of this plan unless asked.

## 9. Overall verification checklist

### Static checks

- `node --check game.js` passes after all edits.
- Search for removed HUD hooks and dead clocks: no `hud-aurora-badge`, no `auroraLabel`, no `auroraLevels`, no `miniGameVrDaysElapsed` code references.
- Search every `dayNumber =` assignment. Only the canonical init helper or `computeDayCycleState` consumer may set it in live code.
- Search every `isMiniGame` guard. Random World is allowed where specified; the other four minigames remain blocked in connected multiplayer.

### Browser checks

- Load the page through a local static server and check the console for errors after each feature.
- Run one desktop viewport and one narrow phone viewport.
- Verify each feature in its own section above, then run one combined smoke pass: Frost Peaks normal run, Backwards VR run, badge reload, single-player Random World, then a two-client Random World race and rematch.
- For multiplayer, use two separate browser profiles or devices. Incognito windows that share storage can hide the unlock-list mismatch.
- Do not treat a build or syntax check as proof of visual behavior. The VR popup placement, aurora visuals, HUD removal, day labels, and Random World race need direct observation.

## 10. Approval gate

Please reply with approval or change requests. This draft does not start implementation until you give the go-ahead.
