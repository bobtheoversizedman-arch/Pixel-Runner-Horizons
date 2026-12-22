# -*- coding: utf-8 -*-
# Build the weekly event v2 patches into build/.px/we_patches.json.
# Run after: node build/build.mjs (so build/.generated/entry.js is fresh).
import json, re
ROOT = '/workspace/chats/5a6373eee207270f3794b09e/'
entry = open(ROOT + 'src/bundle/legacy.js').read()
# Apply the patches that run before the weekly-event v2 patches (the v2 anchors sit in
# text that those patches create). The list is made by node from build/patches.mjs.
import os
if os.path.exists('/tmp/prev_patches.json'):
    for _p in json.load(open('/tmp/prev_patches.json')):
        _at = entry.find(_p['old'])
        assert _at >= 0, ('prev anchor missing: ' + _p['name'])
        entry = entry[:_at] + _p['new'] + entry[_at + len(_p['old']):]
P = []


def add(name, old, new):
    assert old in entry, ('anchor missing: ' + name)
    assert '$' not in new, ('dollar in ' + name)
    P.append({'name': name, 'old': old, 'new': new})


# 1) event data: real world ids, more event kinds, detail text, week checks
add('weekly-event-v2-data',
    '''  var WEEKLY_EVENT_KINDS = [
    { kind: "coins", textKey: "eventCoin", accent: "#facc15" },
    { kind: "noHoles", textKey: "eventNoHoles", accent: "#34d399" },
    { kind: "hearts", textKey: "eventHearts", accent: "#fb7185" }
  ];
  function getWeeklyEvent(date) {
    const d = date instanceof Date ? date : new Date();
    const utcMid = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    const dayNum = Math.floor(utcMid / 864e5);
    // The week starts on Monday 00:00 UTC. Day 0 = 1970-01-01 was a Thursday, so shift by 3.
    const week = Math.floor((dayNum + 3) / 7);
    const weekStartDay = week * 7 - 3;
    const pool = ["desert", "city", "frost", "cyber", "jungle", "volcano", "ocean", "outerSpace", "park", "farm", "beach", "sakura", "candyWorld", "steampunk", "graveyard", "cloudKingdom", "mines", "autumnWoodlands", "dinoIsland", "pirateCove", "mountains", "wildWest", "greatWall"];
    const worldId = pool[Math.abs(week * 7 + 3) % pool.length];
    const def = WEEKLY_EVENT_KINDS[Math.abs(week * 5 + 1) % WEEKLY_EVENT_KINDS.length];
    const msLeft = Math.max(0, (weekStartDay + 7) * 864e5 - utcMid);
    const daysLeft = Math.min(7, Math.max(1, Math.ceil(msLeft / 864e5)));
    return { kind: def.kind, textKey: def.textKey, accent: def.accent, worldId, week, daysLeft };
  }
  function prhWeeklyEventForBiome(event, biome) { return event && event.worldId === biome ? event : null; }''',
    '''  // Weekly world event: the same for every player, from the date (Monday 00:00 UTC). No server is needed.
  var WEEKLY_EVENT_KINDS = [
    { kind: "coins", textKey: "eventCoin", accent: "#facc15" },
    { kind: "noHoles", textKey: "eventNoHoles", accent: "#34d399" },
    { kind: "hearts", textKey: "eventHearts", accent: "#fb7185" },
    { kind: "coinsHearts", textKey: "eventCoinsHearts", accent: "#fde047" },
    { kind: "coinsNoHoles", textKey: "eventCoinsNoHoles", accent: "#fde047" },
    { kind: "score", textKey: "eventScore", accent: "#a78bfa" }
  ];
  // What the event does in the world, in one full line. The banner shows the short form.
  var WEEKLY_EVENT_DETAILS = {
    coins: "Coins are worth x2 in {WORLD} this week.",
    noHoles: "All holes are filled in {WORLD} this week.",
    hearts: "You start with +1 extra heart (max +1) in {WORLD} this week.",
    coinsHearts: "Coins are worth x2 and you start with +1 extra heart (max +1) in {WORLD} this week.",
    coinsNoHoles: "Coins are worth x2 and all holes are filled in {WORLD} this week.",
    score: "All score points are worth x2 in {WORLD} this week."
  };
  // Only real world ids from BIOME_OPTIONS. Each world appears once.
  var WEEKLY_EVENT_WORLDS = ["desert", "city", "frost", "cyber", "jungle", "volcano", "ocean", "outerSpace", "park", "farm", "beach", "sakura", "candyWorld", "steampunk", "graveyard", "cloudKingdom", "mines", "autumnWoodlands", "dinoIsland", "pirateCove", "mountains", "wildWest", "greatWall", "swamp", "crystalCaverns", "sunkenAtlantis", "rooftops", "bambooGrove", "mapleVillage", "lavenderFields", "botanicalGarden", "sunlitCanyon", "constructionSite", "alienHive", "dreamscape"];
  function getWeeklyEvent(date) {
    const d = date instanceof Date ? date : new Date();
    const utcMid = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    const dayNum = Math.floor(utcMid / 864e5);
    // The week starts on Monday 00:00 UTC. Day 0 = 1970-01-01 was a Thursday, so shift by 3.
    const week = Math.floor((dayNum + 3) / 7);
    const weekStartDay = week * 7 - 3;
    // The world and the event use different steps, so the same event does not come back every 3 weeks in one world.
    const worldId = WEEKLY_EVENT_WORLDS[Math.abs(week * 7 + 3) % WEEKLY_EVENT_WORLDS.length];
    const def = WEEKLY_EVENT_KINDS[Math.abs(week * 5 + 1) % WEEKLY_EVENT_KINDS.length];
    const msLeft = Math.max(0, (weekStartDay + 7) * 864e5 - utcMid);
    const daysLeft = Math.min(7, Math.max(1, Math.ceil(msLeft / 864e5)));
    const weekEndDay = weekStartDay + 6;
    return { kind: def.kind, textKey: def.textKey, accent: def.accent, worldId, week, daysLeft, dayNum, weekStartDay, weekEndDay, detail: WEEKLY_EVENT_DETAILS[def.kind] || "" };
  }
  // The event only counts in its own week and its own world.
  function prhWeeklyEventForBiome(event, biome) {
    if (!event || event.worldId !== biome) return null;
    const now = getWeeklyEvent();
    if (now.week !== event.week) return null;
    return event;
  }''')

# 2) engine tick: hearts cap + take back, holes removal for both hole kinds
add('weekly-event-v2-hearts',
    '''      if (weekly && weekly.kind === "hearts" && !this.prhEventHeartGiven) {
        this.prhEventHeartGiven = true;
        this.maxHearts += 1;
        this.hearts = Math.min(this.maxHearts, this.hearts + 1);
      }
      if (weekly && weekly.kind === "noHoles") {
        for (const o of this.obstacles) {
          if (o.type === "hole" && !o.prhEventSkipped && o.x + o.w > this.getEffectiveRunnerX() - 20) {
            o.prhEventSkipped = true;
            o.hitConsumed = true;
            o.x = -999;
          }
        }
      }''',
    '''      // Event: extra heart. The +1 is fixed to the base max, so the hearts never grow without a limit.
      const heartsUp = Boolean(weekly && (weekly.kind === "hearts" || weekly.kind === "coinsHearts"));
      if (heartsUp && !this.prhEventHeartGiven) {
        this.prhEventHeartGiven = true;
        this.prhEventBaseMax = this.maxHearts;
        this.prhEventMaxHearts = this.maxHearts + 1;
        this.maxHearts = this.prhEventMaxHearts;
        this.hearts = Math.min(this.maxHearts, this.hearts + 1);
        this.floatingPopups.push({ x: this.getEffectiveRunnerX(), y: this.groundY - Math.round(this.jumpY) - 88, text: "+1 HEART!", life: 1.6, color: "#fb7185" });
        this.emitHud(true);
      } else if (!heartsUp && this.prhEventHeartGiven) {
        // The week ended or the world changed: take the extra heart back.
        this.prhEventHeartGiven = false;
        if (typeof this.prhEventBaseMax === "number") {
          this.maxHearts = this.prhEventBaseMax;
          this.hearts = Math.min(this.hearts, this.maxHearts);
        }
        this.emitHud(true);
      }
      // Event: no holes. Every hole in this world is removed.
      if (weekly && (weekly.kind === "noHoles" || weekly.kind === "coinsNoHoles")) {
        const prhEvtRx = this.getEffectiveRunnerX();
        for (const o of this.obstacles) {
          if (o.type === "hole" && !o.prhEventSkipped && (o.x + o.w > prhEvtRx - 20 || o.x + o.w < 0)) {
            o.prhEventSkipped = true;
            o.hitConsumed = true;
            o.x = -999;
          }
        }
      }''')

# 3) coins x2 for all coin kinds
add('weekly-event-v2-coins',
    '''            const prhEvt = prhWeeklyEventForBiome(this.prhEventNow, this.getEffectiveBiome());
            const gainedCoins = computeCoinPickupValue(coin.value, this.upgrades) * (prhEvt && prhEvt.kind === "coins" ? 2 : 1);''',
    '''            const prhEvt = prhWeeklyEventForBiome(this.prhEventNow, this.getEffectiveBiome());
            const gainedCoins = computeCoinPickupValue(coin.value, this.upgrades) * (prhEvt && (prhEvt.kind === "coins" || prhEvt.kind === "coinsHearts" || prhEvt.kind === "coinsNoHoles") ? 2 : 1);''')

# 4) score x2: distance score in the run loop (main score source)
add('weekly-event-v2-score',
    '''        this.score += dt * 8.5 * speedScale * computeScoreMultiplier(this.upgrades);''',
    '''        const prhScEvt = prhWeeklyEventForBiome(this.prhEventNow, this.getEffectiveBiome());
        this.score += dt * 8.5 * speedScale * computeScoreMultiplier(this.upgrades) * (prhScEvt && prhScEvt.kind === "score" ? 2 : 1);''')

# 5) reset event fields on run start
add('weekly-event-v2-reset',
    '''      this.prhEventNow = getWeeklyEvent();
      this.boss = this.activeMiniGame === "bossRun" ? createBossState() : null;''',
    '''      this.prhEventNow = getWeeklyEvent();
      this.prhEventHeartGiven = false;
      this.prhEventBaseMax = undefined;
      this.prhEventMaxHearts = undefined;
      this.boss = this.activeMiniGame === "bossRun" ? createBossState() : null;''')

# 6) banner: title chip, full detail line, day dots
old_banner = '''                        (() => {
                          const evt = hud.weeklyEvent;
                          if (!evt) return null;
                          const worldOpt = BIOME_OPTIONS.find((b) => b.id === evt.worldId);
                          const worldName = (BIOME_NAMES_I18N[lang] && BIOME_NAMES_I18N[lang][evt.worldId]) || (BIOME_NAMES_I18N.en && BIOME_NAMES_I18N.en[evt.worldId]) || (worldOpt && worldOpt.name) || evt.worldId;
                          return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { id: "weekly-event-banner", className: "weekly-event-banner pixel-box mb-1.5 px-2.5 py-1.5 border-2 flex flex-wrap items-center justify-between gap-2 text-[9px] sm:text-[10px] pixel-text font-bold", style: { borderColor: evt.accent, background: "rgba(2,6,23,0.88)" }, "data-event-kind": evt.kind, "data-event-world": evt.worldId, children: [
                            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "flex items-center gap-1.5", children: [
                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { "aria-hidden": "true", children: "\\u{1F30D}" }),
                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { style: { color: evt.accent }, children: ui.eventBanner || "WEEKLY WORLD EVENT" }),
                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "text-slate-200", children: "\\xB7" }),
                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "text-slate-100", id: "weekly-event-world", children: worldName })
                            ] }),
                            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "flex items-center gap-2", children: [
                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { id: "weekly-event-effect", style: { color: evt.accent }, children: ui[evt.textKey] || "" }),
                              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { id: "weekly-event-timer", className: "text-slate-300 tabular-nums", children: [
                                ui.eventEnds || "ENDS IN",
                                " ",
                                evt.daysLeft,
                                ui.eventDayUnit || "D"
                              ] })
                            ] })
                          ] });
                        })(),'''
new_banner = '''                        (() => {
                          const evt = hud.weeklyEvent;
                          if (!evt) return null;
                          const worldOpt = BIOME_OPTIONS.find((b) => b.id === evt.worldId);
                          const worldName = (BIOME_NAMES_I18N[lang] && BIOME_NAMES_I18N[lang][evt.worldId]) || (BIOME_NAMES_I18N.en && BIOME_NAMES_I18N.en[evt.worldId]) || (worldOpt && worldOpt.name) || evt.worldId;
                          const evtEffectText = String(ui[evt.textKey] || "").replace("{WORLD}", worldName);
                          const evtDetailRaw = (ui.eventDetail && ui.eventDetail[evt.kind]) || evt.detail || "";
                          const evtDetail = String(evtDetailRaw).replace("{WORLD}", worldName);
                          return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { id: "weekly-event-banner", className: "weekly-event-banner pixel-box mb-1.5 px-2.5 py-1.5 border-2 flex flex-col gap-1 text-[9px] sm:text-[10px] pixel-text font-bold", style: { borderColor: evt.accent, background: "rgba(2,6,23,0.88)" }, "data-event-kind": evt.kind, "data-event-world": evt.worldId, "data-event-week": String(evt.week), children: [
                            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "flex flex-wrap items-center justify-between gap-2 w-full", children: [
                              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "flex items-center gap-1.5", children: [
                                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { "aria-hidden": "true", children: "\\u{1F30D}" }),
                                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { style: { color: evt.accent }, children: ui.eventBanner || "WEEKLY WORLD EVENT" }),
                                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "text-slate-200", children: "\\xB7" }),
                                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "text-slate-100", id: "weekly-event-world", children: worldName })
                              ] }),
                              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "flex items-center gap-2", children: [
                                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { id: "weekly-event-effect", style: { color: evt.accent }, children: evtEffectText }),
                                /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { id: "weekly-event-timer", className: "text-slate-300 tabular-nums", children: [
                                  ui.eventEnds || "ENDS IN",
                                  " ",
                                  evt.daysLeft,
                                  ui.eventDayUnit || "D"
                                ] })
                              ] })
                            ] }),
                            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "flex flex-wrap items-center gap-2 w-full pt-1 border-t border-slate-700/70", children: [
                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "text-[9px] text-slate-400 pixel-text", children: ui.eventWeekLabel || "THIS WEEK" }),
                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { id: "weekly-event-detail", className: "text-slate-100 font-normal", children: evtDetail }),
                              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { id: "weekly-event-dots", className: "flex items-center gap-0.5 ml-auto shrink-0", "aria-hidden": "true", children: [1, 2, 3, 4, 5, 6, 7].map((d) => /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "inline-block w-1.5 h-1.5 border border-black/50", style: { backgroundColor: d <= evt.daysLeft ? evt.accent : "rgba(100,116,139,0.45)" } }, d)) })
                            ] })
                          ] });
                        })(),'''
add('weekly-event-v2-banner', old_banner, new_banner)

# 7) i18n: new keys in all 5 languages after eventDayUnit
ui_start = entry.index('  var UI_STRINGS = {')
langs = {
    'en': {'eventCoinsHearts': 'DOUBLE COINS + EXTRA HEART IN {WORLD}', 'eventCoinsNoHoles': 'DOUBLE COINS + NO HOLES IN {WORLD}', 'eventScore': 'DOUBLE SCORE IN {WORLD}', 'eventWeekLabel': 'THIS WEEK',
           'eventDetail': {'coins': 'Coins are worth x2 in {WORLD} this week.', 'noHoles': 'All holes are filled in {WORLD} this week.', 'hearts': 'You start with +1 extra heart (max +1) in {WORLD} this week.', 'coinsHearts': 'Coins are worth x2 and you start with +1 extra heart (max +1) in {WORLD} this week.', 'coinsNoHoles': 'Coins are worth x2 and all holes are filled in {WORLD} this week.', 'score': 'All score points are worth x2 in {WORLD} this week.'}},
    'zh': {'eventCoinsHearts': '{WORLD} 金币翻倍 + 多一颗心', 'eventCoinsNoHoles': '{WORLD} 金币翻倍 + 没有深坑', 'eventScore': '{WORLD} 得分翻倍', 'eventWeekLabel': '本周',
           'eventDetail': {'coins': '本周 {WORLD} 的金币价值翻倍。', 'noHoles': '本周 {WORLD} 的所有深坑都被填平。', 'hearts': '本周在 {WORLD} 开局多一颗心（最多 +1）。', 'coinsHearts': '本周在 {WORLD} 金币翻倍，并开局多一颗心（最多 +1）。', 'coinsNoHoles': '本周在 {WORLD} 金币翻倍，且所有深坑都被填平。', 'score': '本周在 {WORLD} 所有得分翻倍。'}},
    'es': {'eventCoinsHearts': 'MONEDAS DOBLES + CORAZÓN EXTRA EN {WORLD}', 'eventCoinsNoHoles': 'MONEDAS DOBLES + SIN AGUJEROS EN {WORLD}', 'eventScore': 'PUNTUACIÓN DOBLE EN {WORLD}', 'eventWeekLabel': 'ESTA SEMANA',
           'eventDetail': {'coins': 'Las monedas valen x2 en {WORLD} esta semana.', 'noHoles': 'Todos los agujeros están tapados en {WORLD} esta semana.', 'hearts': 'Empiezas con +1 corazón extra (máx. +1) en {WORLD} esta semana.', 'coinsHearts': 'Las monedas valen x2 y empiezas con +1 corazón extra (máx. +1) en {WORLD} esta semana.', 'coinsNoHoles': 'Las monedas valen x2 y todos los agujeros están tapados en {WORLD} esta semana.', 'score': 'Todos los puntos de puntuación valen x2 en {WORLD} esta semana.'}},
    'fr': {'eventCoinsHearts': 'PIÈCES DOUBLÉES + CŒUR EN PLUS DANS {WORLD}', 'eventCoinsNoHoles': 'PIÈCES DOUBLÉES + SANS TROUS DANS {WORLD}', 'eventScore': 'SCORE DOUBLÉ DANS {WORLD}', 'eventWeekLabel': 'CETTE SEMAINE',
           'eventDetail': {'coins': 'Les pièces valent x2 dans {WORLD} cette semaine.', 'noHoles': 'Tous les trous sont bouchés dans {WORLD} cette semaine.', 'hearts': 'Tu commences avec +1 cœur en plus (max +1) dans {WORLD} cette semaine.', 'coinsHearts': 'Les pièces valent x2 et tu commences avec +1 cœur en plus (max +1) dans {WORLD} cette semaine.', 'coinsNoHoles': 'Les pièces valent x2 et tous les trous sont bouchés dans {WORLD} cette semaine.', 'score': 'Tous les points de score valent x2 dans {WORLD} cette semaine.'}},
    'ar': {'eventCoinsHearts': 'عملات مضاعفة + قلب إضافي في {WORLD}', 'eventCoinsNoHoles': 'عملات مضاعفة + لا حفر في {WORLD}', 'eventScore': 'نتيجة مضاعفة في {WORLD}', 'eventWeekLabel': 'هذا الأسبوع',
           'eventDetail': {'coins': 'قيمة العملات x2 في {WORLD} هذا الأسبوع.', 'noHoles': 'كل الحفر مغلقة في {WORLD} هذا الأسبوع.', 'hearts': 'تبدأ بقلب إضافي +1 (الحد الأقصى +1) في {WORLD} هذا الأسبوع.', 'coinsHearts': 'قيمة العملات x2 وتبدأ بقلب إضافي +1 (الحد الأقصى +1) في {WORLD} هذا الأسبوع.', 'coinsNoHoles': 'قيمة العملات x2 وكل الحفر مغلقة في {WORLD} هذا الأسبوع.', 'score': 'كل نقاط النتيجة x2 في {WORLD} هذا الأسبوع.'}},
}


def js(s):
    out = '"'
    for ch in s:
        o = ord(ch)
        if ch == '"':
            out += '\\"'
        elif ch == '\\':
            out += '\\\\'
        elif o < 32 or o > 126:
            out += '\\u%04x' % o if o <= 0xffff else '\\u{%x}' % o
        else:
            out += ch
    return out + '"'


# Top-level anchor per language: the mpSlotConnectedLabel line sits directly inside the
# language object (the event* lines from i18n-keys-* are nested inside rarityLabels, so they
# are not a safe anchor for new top-level keys).
anchors = {
    'en': '      mpSlotConnectedLabel: "Connected",',
    'zh': '      mpSlotConnectedLabel: "' + chr(92) + 'u5DF2' + chr(92) + 'u8FDE' + chr(92) + 'u63A5",',
    'es': '      mpSlotConnectedLabel: "Conectado",',
    'fr': '      mpSlotConnectedLabel: "Connect' + chr(92) + 'xE9",',
    'ar': '      mpSlotConnectedLabel: "' + chr(92) + 'u0645' + chr(92) + 'u062A' + chr(92) + 'u0635' + chr(92) + 'u0644",',
}
for lang, d in langs.items():
    m = re.search(r'\n    ' + lang + r': \{\n', entry[ui_start:ui_start + 300000])
    assert m, lang
    base = ui_start + m.start()
    anc = anchors[lang]
    assert entry.count(anc) == 1, (lang, entry.count(anc))
    detail = ''.join('\n        %s: %s,' % (k, js(v)) for k, v in d['eventDetail'].items())
    new_block = ('\n      eventCoinsHearts: %s,\n      eventCoinsNoHoles: %s,\n      eventScore: %s,\n      eventWeekLabel: %s,\n      eventDetail: {%s\n      },' % (
        js(d['eventCoinsHearts']), js(d['eventCoinsNoHoles']), js(d['eventScore']), js(d['eventWeekLabel']), detail))
    P.append({'name': 'weekly-event-v2-i18n-' + lang, 'old': anc + '\n', 'new': anc + new_block + '\n'})

json.dump(P, open(ROOT + 'build/.px/we_patches.json', 'w'))
print('weekly event patches', len(P), [p['name'] for p in P])
