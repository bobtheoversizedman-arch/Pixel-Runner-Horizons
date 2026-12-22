# Pixel Runner Horizons — 2 More Ideas

These ideas make the game more fun and easier to play. They are for an HTML canvas game. They need no TURN server, no backend, and no network. Everything runs in the browser.

## 1. Ghost races (race your best run)

**Idea:** Save the player's best run as a small "ghost" and show it on the next run. The ghost is a simple trail of the runner's jump and dash times and position, saved in `localStorage`. The player races their own best time or distance.

**How it plays:**
- After a personal best, save a short replay: for each ~100 ms, store distance, lane height, and a jump/dash flag. A 3-minute run is about 10 KB of JSON.
- On the next run, draw the ghost as a semi-transparent runner that repeats the same path.
- Show a "Ghost: +12 m" badge that tells the player if they are ahead or behind.
- Add a small "Ghost on/off" button.

**Why it is fun:** It adds a clear goal to every run and gives no stress about a live opponent.

**Why no TURN server:** The ghost is local data only. To race a friend, export the ghost as a short code (base64 JSON, about 1–2 KB, shown as text or QR) and the friend imports it. This works through the existing copy/paste or QR flow, with no peer connection at all.

**Files to change:** the engine loop (record and play back), the renderer (draw the ghost), the HUD (ghost toggle and gap badge), and storage helpers. Add one new page or panel for "Import ghost code".

## 2. Daily challenge of the day (same seed for everyone, no server)

**Idea:** A new "Daily Run" mode uses the date as the random seed. Every player gets the same world order, obstacles, and coins on that day. It is a single-run score chase, so it needs no connection.

**How it plays:**
- The seed is `YYYY-MM-DD`, so all players see the same run today.
- The run uses normal controls; only the layout is fixed. Show the day number and a small "Today's run" label.
- Keep a local list of the last 7 daily scores and a "best streak" counter.
- Add a "Share result" button that makes a short text summary (for example `PRH Daily 2026-12-22: 1,420 m, 38 coins, 2 dashes left`) and copies it to the clipboard. The player can paste it in a chat or forum.
- Optional: paste a friend's result to compare locally. No server is needed.

**Why it is fun:** A shared daily goal gives a reason to come back. A seed makes it fair. The streak gives a reason to play every day.

**Why no TURN server:** All data stays on the device, and sharing is plain text. There is no live connection between players.

**Files to change:** the engine's random setup (seed from date), the menu (Daily Run button), the local storage helpers, and a small result-share panel.

## Notes

- Both ideas also work offline (after the first load) and fit the current "one HTML game, no server" design.
- For sharing ghosts or results without a server, the existing QR code and copy buttons can be reused.
- Keep these optional: the game must still work when the player ignores them.
