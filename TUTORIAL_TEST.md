# How to Play Tutorial — Play-Test Report and Improvements

Date: 2026-12-25
Game: Pixel Runner Horizons (`https://bobtheoversizedman-arch.github.io/Pixel-Runner-Horizons/`)

This report covers the new pixel-art **How to Play** tutorial, the 5 independent
sub-agent play tests that used **only** the tutorial as their guide, and the fixes
made from their feedback.

---

## 1. What was added

A standalone "How to Play" overlay (`#prh-tutorial-overlay`) with real pictures of
the game. Every picture was captured from the running game itself (the real
runner, worlds, HUD, menus and Boss Run) and saved in `tutorial-art/`. It does not
use React state or the game loop, so it is safe during reset.

- **When it opens**
  - **First visit:** opens by itself after the loading screen, when the main menu is
    ready (seen flag `pixel_runner_tutorial_seen_v1` is missing). Badge: "FIRST TIME HERE!".
  - **Reset progress:** `resetAllProgress()` removes the seen flag, closes the Settings
    dialog, and opens the tutorial again. Badge: "FRESH START!".
  - **Any time:** new "? HOW TO PLAY" button in the menu utility bar (top of the menu).
    Badge: "QUICK GUIDE". It also opens from the last page button "START RUNNING!".
  - Closing (Skip, Esc, or the last page button) sets the seen flag, so a normal reload
    does not show it again.
- **8 pages:** welcome, moves, hazards, meters, shop, rewards, boss run, recap.
  Every page has a real 960x540 picture of the game, a heading, an intro,
  a bullet list with 16x16 pixel icons and keycaps, and a tip box.
- **Pictures (real game captures, `tutorial-art/`):**
  - `01-first-run.png` - real Park run screen with the HUD (3 hearts, ENERGY, WATER).
  - `02-moves.png` - 2x2 collage of real runner frames: JUMP, DUCK, DASH, RUN.
  - `03-hazards.png` - real Desert run: runner, cactus cluster, pink fruit, mesas.
  - `04-meters.png` - real Ocean run screen: HEARTS, ENERGY, WATER and AIR 17S.
  - `05-upgrades.png` - real Upgrades tab (16 upgrade cards with real prices).
  - `06-missions.png` - real Missions tab (Daily Rewards day 1-7, Daily Missions).
  - `07-boss-run.png` - real Boss Run frame: giant red angry T-Rex boss spitting a fire bomb, 6 HP bar, glowing core.
  - `08-ready.png` - real Park run screen with the runner jumping.
  - `runner.png` - real runner crop used as the logo in the tutorial top bar.
- **Controls:** Back / Next buttons, 8 clickable page dots, keyboard arrows, Enter,
  Space, Tab focus trap, Esc to close. ARIA dialog, live region, focus restore.
- **Languages:** English, Chinese, Spanish, French, Arabic (RTL layout).
- **Mobile:** single-column layout, larger text and 44 px buttons, plus a
  "SCROLL FOR MORE" cue when the page continues below the fold.

Source files: `build/.px/tutorial_text.mjs`, `build/.px/tutorial_art.mjs` (icons),
`build/.px/tutorial_runtime.js`, `build/.px/make_v5.mjs` (generates
`build/v5_patches.mjs`), `build/.px/make_v6.mjs` (generates `build/v6_patches.mjs`:
T-Rex boss and Crack the Egg speed), `tutorial-art/*.png` (real pictures); tutorial CSS is
appended to `src/addon.css`.

---

## 2. Test method

- Local build served at `http://localhost:3000/index.html` (208 patches, `game.js` 2.31 MB).
- **5 sub-agents** ran in parallel, each with its own fresh headless Chromium
  (Playwright) and empty storage. Each got one role and a different viewport.
- **Rule for every agent:** do not read any game source, data or other agents' files.
  The only guidance allowed was the tutorial shown on screen. Agents used visible
  DOM text and screenshots to play.
- Each agent had to read all 8 tutorial pages, then play for a long time
  (target 12-15 minutes), make several runs, and report confusions, wrong/missing
  tutorial facts, and concrete improvements.

| Agent | Role | Viewport | Play volume | Best run |
|---|---|---|---|---|
| 1 | First-Timer | 1366x820 | 80 runs, ~12.6 min in-run | 404 m / 815 pts |
| 2 | Mobile | 390x844, touch | 90 auto-runs in 780 s + ~7 min hands-on | 433 m |
| 3 | Explorer (menus, shop, reset) | 1280x800 | 58 runs, 891 coins, 9 badges | 294 m / 581 pts |
| 4 | Skilled Runner (controls, hazards) | 1366x820 | 25 logged runs + lab measurements | 435 m |
| 5 | Skeptic Proofreader (fact-check) | 1024x768 | 77 session runs (690 s) + pilots | 452 m / 1,073 pts |

No agent reported a console error or page error. All 5 read every page and finished
with the "START RUNNING!" button.

---

## 3. What the sub-agents found

### 3.1 Wrong facts in the tutorial (fixed)

| # | Tutorial said (before) | Game reality (observed by agents and checked in code) | Fixed to |
|---|---|---|---|
| 1 | "15 worlds are open at the start. Unlock 33 more with coins." | **16** free worlds (cost 0), **32** coin worlds; STATS shows "WORLDS 16/48". Found by all 5 agents. | "16 worlds are open at the start. Unlock 32 more with coins." (pages 5 and 1) |
| 2 | Minigames: "Unlock them with coins." | **Random World** and **Infinite Runner** are free/READY. The other 5 cost 1,500 / 5,500 / 10,000 / 15,000 / 20,000. "VR Backwards" is "Virtual Reality (Backwards)" in the UI. | Lists the 2 free modes and the price range 1,500-15,000; Boss Run stays 20,000. |
| 3 | Upgrades: "more energy ... faster dash" | The Upgrades tab calls energy **MORE STAMINA** (+25) and the dash upgrade **DASH COOLDOWN** (-20% cooldown). "STAMINA SAVER" cuts jump and run cost. | Uses the real tab names; names Stamina Saver and More Hearts prices. |
| 4 | "Each jump uses a little energy." / "It uses energy." (dash) | Jump costs **4** energy, dash **22**, running drains **3.8/s**, food gives **38-44**, at 0 stamina you lose 1 heart every **2.5 s**. Non-stop hopping empties the bar in ~10 s. | Numbers added on pages 2, 4 and 8; tips warn about non-stop hopping. |
| 5 | Dash limited to "uses energy" (no recharge info) | Cooldown is 1.15 s at level 0 (0.28 s at max); in Boss Run dash costs **0** energy. | "costs 22 energy and needs about 1 second to recharge"; "dash is free here" on page 7. |
| 6 | "MORE HEARTS AND COIN MULTIPLIER ARE GREAT FIRST BUYS." | Coin Multiplier costs **350**; More Hearts is 80, More Stamina 65, Stamina Saver 75. | Tip: "GREAT FIRST BUYS: STAMINA SAVER (75 COINS) AND MORE HEARTS (80 COINS). COIN MULTIPLIER COSTS 350 COINS." |
| 7 | "FIRST GOAL: Run 500 meters and collect some coins." | New players died at 70-100 m most often; best scripted run was 435-452 m after many tries. The menu also starts on **Desert (T2)**, not on the easy #01 Park (T1). | "Run 150 meters and collect 10 coins" + tip to pick a T1 world like #01; page 8 tip explains the Desert default and where START RUN is. |
| 8 | Ground hazards: "rocks, spikes, carts, wire"; air: "birds, drones, bombs". | Most deaths were **cacti** (49/78, 60/90), **pigeons/hawks**, Park benches/bins/hydrants, farm animals. Nothing warned "do not jump into a flyer". | Page 3 lists the real hazard examples and says "do not jump into them". |
| 9 | "Boss hit takes 2 hearts", "DUCK to block" bombs | Body hit takes 2 hearts; bombs can be jumped or ducked; core needs 6 hits; reward +5,000. | Clearer wording: "A boss body hit costs 2 hearts!", "LAND on its glowing core to remove 1 HP", "Bring 3 or more hearts". |
| 10 | "LUCKY SPINNER: Pay 1,000 coins to spin. Win up to 20,000." | It has its own **SPINNER** tab; 6% of spins pay 0 and many pay less than 1,000. | Adds "(SPINNER TAB)" and "some spins pay less than 1,000, so you can lose coins". |
| 11 | Pickups / food / air / pets wording | Water refills itself underwater; stay upright (not ducking) to pop bubbles; Ripple drops "water or a snack"; pets cost 2,500-20,000. | Page 4 and page 5 updated to match. |
| 12 | Style tab: "Unlock new looks" | You buy a look, then press USE to wear it. | "Buy a new look, then press USE to wear it." |
| 13 | Daily rewards not tied to a tab; recap lacked W key. | Daily rewards are claimed in the MISSIONS tab. | Tab names added; W key added to page 8. |

### 3.2 Usability and UX issues found (fixed)

- **Reset flow bug (agents 1, 3, 5):** after RESET PROGRESS the Settings dialog stayed
  open behind the tutorial. After Skip, the user was back in Settings and "START RUN"
  was blocked by the modal. **Fix:** the reset hook now clicks `#btn-close-settings`
  before opening the tutorial. Verified: Settings is closed while the tutorial is open
  and after Skip, and `#btn-start-run` is the top element at its centre.
- **Mobile hidden content (agent 2):** pages 4 and 7 needed 74-107 px of scrolling
  with no indicator, so boss damage and reward lines were unseen. **Fix:** a
  "▼ SCROLL FOR MORE ▼" gradient cue appears whenever the body has more content below
  and disappears at the bottom (all 5 languages, also on short desktop windows). Page 7
  text was tightened.
- **Mobile top bar wrapping:** the title wrapped to two lines and Skip dropped to its
  own row after the 44 px tap-target change. **Fix:** on phones the brand line is
  hidden, the title stays on one line, badge and Skip share the row; at ≤380 px the
  small logo is hidden. Checked at 390 px and 360 px in all 5 languages: no horizontal
  overflow (`scrollWidth == innerWidth`).
- **Tap targets and text size (agent 2):** Skip and Back/Next are now 44 px high on
  phones; dots have a 28 px hit area; phone body text is 12 px, tip 11 px, heading 18 px.
- **Phone recap (agent 2):** page 8 was keyboard-only. Added a phone bullet (tap
  JUMP/DUCK/DASH at the bottom; PAUSE/SETTINGS/MENU at the top right) and phone
  instructions in the page 2 bullet (swipe up to jump, swipe down and hold to duck,
  swipe right to dash - matches the swipe handler in the code).
- **Swipe down:** the code ducks while the finger stays down after a downward swipe
  and stands up on release; the tutorial now says "swipe down and hold to duck".
- **Spinner risk, tab names, world hint:** see table above.
- **Arabic counter:** "1 / 8" rendered as "8 / 1" in RTL. **Fix:** the counter is
  LTR-isolated (`direction: ltr; unicode-bidi: isolate`).
- **Bold lead-ins in French and Chinese:** the lead splitter only knew ASCII ": ".
  It now also handles " : " (French) and the full-width "：" (Chinese), so the lead
  phrases are bold in all 5 languages.

### 3.3 Not changed (game-side findings, outside the tutorial)

These were seen by agents but are not part of the tutorial and were left unchanged:

- Badges tab header shows "x / 42" while its subtitle says "UNLOCK ALL 30 BADGES".
- The first run starts under three "NEW BADGE!" toasts (WORLD TOURIST, GLOBETROTTER,
  STYLE ICON) that cover the HUD for a few seconds; "FIRST STRIDE" pops before the run ends.
- Unaffordable pet buttons give no feedback (Spinner shows "NEED 1,000 COINS").
- Death screen has only "TO MENU" (no retry) and its ticker starts mid-word.
- Pause overlay on phones says "PRESS P TO RESUME OR OPEN MENU".
- The menu opens on Desert (T2) for new players; the tutorial now warns about this.

---

## 4. Verification after the changes

Build and browser checks on the final build:

- `node build/build.mjs` -> "game.js built: 2.30 MB, 208 patches applied, 87478 source lines";
  `node --check game.js` passes. The generator checks 8 pages and icon names in all
  5 languages, and the build asserts the tutorial markers in `game.js` (including `prh-tut-art`,
  `tutorial-art/01-first-run.png`, `tutorial-art/07-boss-run.png`, `tutorial-art/runner.png`).
- **First visit (1366x820):** overlay opens by itself, source `first`,
  badge "FIRST TIME HERE!", focus on Next, 8 pages, last button "START RUNNING! ▶".
  All 8 pages fit without scrolling; the new tip and text are shown.
- **Closing and flags:** last-page button and Skip both set `pixel_runner_tutorial_seen_v1`;
  reload does not show the tutorial again; the menu "? HOW TO PLAY" button reopens it
  with badge "QUICK GUIDE".
- **Navigation:** dots, ArrowRight/ArrowLeft, Escape close all work; focus stays trapped.
- **Reset progress:** Settings -> RESET PROGRESS -> confirm opens the tutorial with
  source `reset`, badge "FRESH START!", and **Settings is closed** (`settingsOpen: false`).
  After Skip the tutorial is gone, Settings stays closed and START RUN is clickable.
- **Languages:** zh, es, fr, ar all open, navigate to pages 4 and 8 and close with no
  errors; Arabic is RTL with the counter "1 / 8"; bold leads appear in zh/fr/ar.
- **Desktop:** no page in any language shows the scroll cue at 1366x820.
- **Mobile 390x844:** no horizontal overflow; Skip = Next = 44 px high; the scroll cue
  appears on pages 1, 2, 4, 7, 8 and hides when the page is scrolled to the bottom;
  pages fit after scrolling and "START RUNNING!" closes the overlay.
- **Mobile 390 and 360, all 5 languages:** top bar is one row, title is one line,
  footer either one row (en/zh/ar at 390) or two tidy rows, zero page errors.
- **Console/page errors:** none in any run.
- Screenshots from these checks are in `out/` (untracked, not committed), for example
  `out/v2-p1-desktop.png` ... `out/v2-p8-desktop.png`, `out/v2-ar-p1.png`,
  `out/v2-reset-desktop.png`, `out/v3-m390-en.png`, `out/v3-m360-fr.png`.

Not verified after the final text changes:

- Full gameplay was not re-played after the text/CSS edits. The gameplay code is
  unchanged except the reset hook that closes Settings, which was tested.
- Boss Run gameplay, underwater/wasteland meter behaviour and the spinner odds were
  checked against the game code and the game's own dossier/tab text, not by playing
  them (Boss Run costs 20,000 coins; agents reached at most ~2,500).
- Multiplayer, other themes, and the game-side items in section 3.3.

### 4.1 Real game pictures (later change)

The tutorial pictures were replaced: the hand-drawn hero scenes are gone. Each page
now shows a real capture of the running game from `tutorial-art/`.

- The 9 PNGs were composed from real frames captured with Playwright on the local
  build (Park, Desert, Ocean, Upgrades tab, Missions tab, Boss Run), downloaded from
  the canvas / full page without editing game content. `02-moves.png` is a 2x2
  collage of real runner frames (JUMP, DUCK, DASH, RUN). `runner.png` is a real
  runner crop used as the top-bar logo.
- Build: `game.js` 2.30 MB, 208 patches applied, `node --check game.js` passes.
  `grep` for the old fake-hero and scene markers (`hero_run1`, `hero_run2`,
  `hero_jump`, `hero_duck`, `hero_dash`, `prhTutScene`, `PRH_TUT_SCENES`,
  `prhTutPaintArt`, `prhTutStartAnim`) in `game.js` gives 0 matches.
- Browser (Chromium, local server): on all 8 pages `#prh-tut-art` is an `<img>`
  with `naturalWidth 960`, `naturalHeight 540`, `complete`, and the expected file
  (`01-first-run.png` ... `08-ready.png`); the caption matches the page; the logo is
  an `<img>` with `naturalWidth 128`, shown at 34x34. All `tutorial-art/` requests
  returned 200. No console or page errors on desktop, Arabic (RTL) pages 1-2, or
  mobile page 1, 2 and 5. Mobile 390x844: `scrollWidth == innerWidth` (390).
- Screenshots of the 8 desktop pages, Arabic page 1-2 and mobile pages 1, 2, 5:
  `out/v4-p1.png` ... `out/v4-p8.png`, `out/v4-ar-p1.png`, `out/v4-ar-p2.png`,
  `out/v4-m-p1.png`, `out/v4-m-p2.png`, `out/v4-m-p5.png` (untracked).
- Not repeated after the picture swap: the full 5-agent play test, the other
  languages, and the reset/navigation checks. The page text, controls, reset hook and
  menu button were not changed by this swap (only the image element and CSS).

### 4.2 T-Rex boss, fire bombs and Crack the Egg speed (later change)

- **Crack the Egg / Dino Island:** the chasing T-Rex now follows the game speed ramp.
  In `stepDinoChaseState` a speed-ramp bonus (`(naturalScale - 1) * 0.12`, max +0.086)
  is added to the T-Rex speed multiplier, and the T-Rex run animation phase is
  multiplied by `1 + min(1.2, lastSpeedScale - 1) * 0.9` so the legs move faster as
  the game speeds up (up to 2.08x at the 1.2 speed scale and above).
  Browser probe (Chromium, local build, `window.__engine`): speed scale rose from
  1.004 to 1.193 (score 5 to 223); the measured T-Rex closing speed rose from about
  9 px/s to about 15 px/s (formula: 9.05 px/s at 1.004, 15.6 px/s at 1.19; without
  the ramp bonus it would be 10.6 px/s at 1.19). No page errors; frames captured
  (`out/cap/raw/eg-*.png`). Not checked: catching the runner with the T-Rex (the test
  runner hit an obstacle first).
- **Boss Run:** the old robot boss drawing is replaced by a giant red angry T-Rex built
  from 1-px `fillRect` blocks at the game's own resolution (768x384 buffer, same pixel
  grid as the runner and the world): big skull and snout, teeth, yellow eye with a black
  slit pupil and an orange eye when hurt, heavy black angry brow, orange anger spark
  when hurt or spitting, dark red stripes, orange dorsal spikes, pale belly plates,
  tiny arms, near/far legs with a walk/run stride, steam puffs, 6 HP pips; the glowing
  core, the aim ring and the hurt flash are kept at the old core position.
- **Fire bombs:** the T-Rex opens its jaw, a flame breath jet shoots from its mouth and
  it spits an orange/yellow fireball from the mouth (first version: `bx - 106`, `gy - 148`;
  after the fix in 4.3: `bx - 50`, `gy - 140`). The fireball
  arcs to the runner's ground position in about 1.2 s and is drawn with a flame tail, a
  ground target ring and embers. Damage and dodge rules are unchanged (jump over or
  duck). Bomb graphics: the black round bomb drawing is gone.
- **Texts:** tutorial page 7 bullet now says "FIRE BOMBS SHOOT FROM ITS MOUTH AND LAND
  WHERE YOU STAND" (all 5 languages); the Boss Run tip and the first boss death line also
  say "fire bombs" in English, Chinese, Spanish, French and Arabic (checked in the live
  engine with `prhBossText()`).
- **Build:** `node build/build.mjs` -> "game.js built: 2.30 MB, 224 patches applied,
  87326 source lines" (after the fixes in 4.3: 242 patches, 87330 source lines);
  `node --check game.js` passes; new `mustContain` markers for the
  speed ramp, the run animation speed, the spit timer, the fire bomb spawn and the fire
  bomb texts are present.
- **Browser (Chromium, local server, seeded save):** Boss Run started from the Worlds
  tab; canvas captures show the red T-Rex, open jaw and flame jet, the fireball in flight,
  the core, the HP pips, the shield/hurt states and the runner; the probe log shows the
  fire bomb created at the mouth and landing at the runner's x; after the third heart
  hit the normal Boss Run death screen appears. Tutorial page 7 shows the new
  `tutorial-art/07-boss-run.png` (960x540, loaded) and the new fire bomb bullet. No page
  or console errors (`out/boss-probe.mjs`, `out/final-check.mjs`, `out/v6-tut-p7.png`).
- **Not checked:** beating the boss in the browser without a test guard (the victory flow
  was checked later in 4.3 with an invulnerability guard), and the full 5-agent play test
  was not repeated.

### 4.3 Bug fixes after the T-Rex change (dev server restart)

- **Dev server:** the local `python3 -m http.server 3000` was stopped and started again in
  the background (`/tmp/devserver.pid`, log `/tmp/devserver.log`). `index.html`,
  `game.js` and `styles.css` answer 200 over HTTP, also with the preview Host header,
  and the preview was shown again.
- **The T-Rex no longer covers the runner:** the body was drawn around the boss x (bx),
  so with the hover gap of 18..130 px the runner stood inside the T-Rex belly and head
  (seen in `out/cap/raw/p-04.png`, `out/zoom-overlap.png`). The body is now drawn with
  `r.translate(56, 0)` and translated back before the core, so the glowing core (still at
  bx) sits at the front of the T-Rex chest and the runner stands in front of the T-Rex.
  The shadow, the scurry speed lines, the fire-breath jet and the steam follow the body.
  Fire bombs now leave the mouth at `bx - 50`, `gy - 140 + sin(bob) * 6` (was `bx - 106`,
  `gy - 148`). Core hit rules, reach and damage are unchanged. Frames: new
  `out/cap/raw/c-00.png`, `c-01.png`, `out/cap/raw/close-stomp-*.png`.
- **No air-raid bomber in Boss Run:** the war-biome bomber ("DUCK! BOMBER!") dropped a
  5-heart shell during the boss fight. With 3 hearts that is an instant death, also while
  the runner is in the air to stomp the core, and it ignores `invulnTimer` (reproduced in
  `out/boss-win.mjs --guard`: jump for the core at 12.37 s, death at 12.41 s from 3
  hearts). The bomber spawn now also checks `this.activeMiniGame !== "bossRun"`. War
  shooter bullets, burning tanks, barbed wire and birds stay: a 22 s probe shows bomber 0,
  bomber popup 0, and lane obstacle types `barbedWire,burningTank,bird,soldierBullet`
  (`out/verify-fixes.mjs`).
- **Boss Run card texts:** the minigame card (twist, hazards summary) and the UI boss twist
  in 5 languages said the boss "throws bombs"; they now say it spits fire bombs (en
  "spits fire bombs", zh "喷出火焰炸弹", es "escupe bombas de fuego", fr "crache des bombes
  de feu", ar "ينفث الزعيم ... قنابل نارية"). Checked in the menu: the English card shows
  SPITS FIRE BOMBS and no THROWS BOMBS; the Chinese card shows 喷出火焰炸弹 and no 投掷炸弹.
  `game.js` has no "throws bombs", "lanza bombas", "lance des bombes" or "يرمي الزعيم" left.
- **Tutorial picture 07:** re-captured from the fixed build (`out/cap-shot.mjs`, clean frame
  `out/cap/raw/c-01.png`: clear weather, 6 HP pips, 3 hearts, fireball in flight) and
  composed again with `out/compose-art.mjs`. Only `tutorial-art/07-boss-run.png` changed
  (sha256 dd384549044b09b87e14e3c53d4154690d0bce520b0c318fbaa6547626eb0178); the other 8
  pictures are byte-identical.
- **Autopilot check (`out/boss-win.mjs --guard`, invulnerability guard for the test only):**
  6 core stomps in a row (HP 6->5->4->3->2->1->0) at 1.24, 5.91, 10.03, 14.56, 19.11 and
  23.57 s; victory screen "BOSS DEFEATED! THE MEGA BOSS IS DOWN!", +5000 coins (60000 to
  65222 with pickups), `won: true`, no errors. Without the guard the runner can still be
  hit by lane hazards and by the boss (normal).
- **Build:** `PRH_V6_SRC=/tmp/entry_base_208.js node build/.px/make_v6.mjs` -> 34 patches;
  `node build/build.mjs` -> "game.js built: 2.30 MB, 242 patches applied, 87330 source
  lines"; `node --check game.js` passes; new `mustContain` markers
  `score>40&&this.activeMiniGame!=="bossRun"` and "spits fire bombs and sends shockwaves".
- **Smoke tests after the fix:** `out/smoke.mjs` (8 tutorial pages with all pictures
  loaded, 11 menu tabs, main run, 7 minigames, tutorial in 5 languages), the earlier
  `out/final-check.mjs` (fire bomb text in 5 languages, fire bomb spawn, tutorial first
  visit) and `out/verify-fixes.mjs`: no page or console errors.
- **Not checked:** a full human play-through of Boss Run without the test guard, and the
  Spanish, French and Arabic cards in the browser (their strings were only checked in
  `game.js`). The full 5-agent play test was not repeated.

### 4.4 Phone landscape (sideways) compact layout (later change)

- **Request:** make the UI better for phones held sideways, with no scrolling.
- **Approach:** CSS only, in `src/addon.css` (section 14), inside
  `@media (orientation: landscape) and (max-height: 480px)`. Menu, HUD, settings, pause
  and death screen rules use the `main[data-device-mode="phone"]` prefix, so PC mode is
  not touched; the tutorial overlay (outside `main`) uses the media query only. Portrait
  phones and desktop windows keep the old layout.
- **What changed:**
  - Menu shell: header in one row (37 px, brand line and subtitle hidden), the 11 tabs
    wrap and are all visible without sideways scroll (28 px, 8 px text), checker divider
    hidden, frame padding 3 px, footer button 26-32 px.
  - Each tab has its own compact layout: Worlds (14 page buttons in 3 rows, 4 cards in
    one row without art, 2-column detail card, START RUN footer visible), Style, Upgrades
    (4x4 cards), Magic Pets (5 columns), Missions (2 columns), Spinner (176 px wheel +
    odds), Stats (career tiles in one row, biome records 4 columns), Controls,
    Multiplayer (2 columns), Badges (7 columns), Credits.
  - Tutorial overlay: full-screen card, top bar 20 px, art left / text right, 7.5 px
    items, footer 26 px buttons, scroll cue hidden.
  - Settings: 2-column card (193 px high), no inner scroll.
  - In-game HUD: top bar 57 px (was 150 px), touch buttons at the bottom, 224 px free
    play area between them.
  - Death screen: card 560x204 px, pose stage 86x58 px next to the pose badge.
- **Checks (Playwright, iPhone 13 UA, `hasTouch`, `isMobile`; real built `styles.css`):**
  - 750x342, 667x375, 844x390 (en) and 750x342 (zh, es, fr, ar): `out/land-fit.mjs` ->
    all 11 tabs `ok`, 0 clipped, doc = viewport (`out/land/final-*.png`).
  - 750x342: `out/land-check2.mjs` -> tutorial 8 pages `over=0` (content 141..196 px in
    a 262 px body; fr max 205, es 196, ar 187, zh 156); settings 742x193, scroll 189 =
    client 189; HUD top 57 px, touch y 281..338, gap 224 px; pause 317x206; death 560x204
    at y 69, `over=-69`; no page errors.
  - Boss Run and Crack the Egg HUD (750x342, `out/land-hud.mjs`): top 57 px, gap 224 px.
  - Unchanged layouts (`out/land-reg.mjs`): desktop 1366x768 (`mq=false`, `mode=pc`),
    portrait phone 390x844 and 375x667 (`mq=false`, `mode=phone`, tabs scroll as before).
  - `out/smoke.mjs` (desktop): 8 tutorial pages, 11 tabs, main run, 7 minigames, tutorial
    in 5 languages, no errors.
- **Build:** `node build/build.mjs` -> "game.js built: 2.30 MB, 242 patches applied, 87330
  source lines"; `node --check game.js` passes; `game.js` unchanged (sha256 2323dd9a...);
  `styles.css` sha256 8cd7d379...; new `mustContainCss` markers in `build/build.mjs`
  check that the landscape block is in `styles.css`.
- **Not checked:** a real phone or tablet (only the Playwright emulation), and screens
  smaller than 667x375.

---

## 5. Files changed

- `build/.px/tutorial_text.mjs` (new) - 5-language tutorial text, updated from feedback.
- `build/.px/tutorial_art.mjs` (new) - custom pixel icons and icon map (the hand-drawn hero sprites were removed).
- `tutorial-art/` (new) - 8 real game pictures (960x540 PNG) + `runner.png` logo.
- `build/.px/tutorial_runtime.js` (new) - overlay, real page pictures (`<img>`), input, scroll cue.
- `build/.px/make_v5.mjs` (new) - builds the 3 v5 patches from the 205-patch state, embeds `PRH_TUT_IMAGES`.
- `build/v5_patches.mjs` (new, generated) - runtime block, reset hook, menu button.
- `build/patches.mjs`, `build/build.mjs` - include V5 and V6 patches and check markers.
- `build/.px/make_v6.mjs` (new) - builds the 34 V6 patches from the 208-patch state (Crack the Egg speed ramp and run animation, Boss Run fire bombs, boss texts, T-Rex boss draw, T-Rex body anchored right of the core, no war bomber in Boss Run, card texts say fire bombs).
- `build/v6_patches.mjs` (new, generated) - V6 patches.
- `src/addon.css`, `styles.css` (generated) - tutorial styles.
- `src/addon.css`, `styles.css` (generated) - phone landscape compact layout (section 14: menu, HUD, settings, pause, death screen, tutorial).
- `build/build.mjs` - `mustContainCss` check for the phone landscape block.
- `game.js` (generated) - rebuilt bundle.
- `TUTORIAL_TEST.md` - this report.

Play-test artifacts (scripts, logs, 500+ screenshots) are in `out/agents/`
(`first/`, `mobile/`, `explorer/`, `runner/`, `skeptic/`), untracked and not committed.
