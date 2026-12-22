# -*- coding: utf-8 -*-
import json
ROOT='/workspace/chats/5a6373eee207270f3794b09e/'
P=json.load(open(ROOT+'build/.px/p_pix.json'))
# 1) pets data: add face (50x50 sprite), rank, long description keys
old='  var PRH_PETS = [\n    { id: "lumi", nameKey: "petLumi", descKey: "petLumiDesc", cost: 2500, accent: "#f59e0b", icon: "\\u{1F98A}", kind: "coin", interval: 6, color: "#fbbf24" },\n    { id: "sparki", nameKey: "petSparki", descKey: "petSparkiDesc", cost: 6000, accent: "#38bdf8", icon: "\\u{1F426}", kind: "magnet", interval: 14, color: "#f472b6" },\n    { id: "ripple", nameKey: "petRipple", descKey: "petRippleDesc", cost: 9000, accent: "#22d3ee", icon: "\\u{1F4A7}", kind: "water", interval: 10, color: "#38bdf8" },\n    { id: "bruno", nameKey: "petBruno", descKey: "petBrunoDesc", cost: 14000, accent: "#fb923c", icon: "\\u{1F43B}", kind: "holes", interval: 0, color: "#fb923c" },\n    { id: "nova", nameKey: "petNova", descKey: "petNovaDesc", cost: 20000, accent: "#c084fc", icon: "\\u{1F54E}", kind: "nova", interval: 24, color: "#e879f9" }\n  ];'
new='  // rank: S = best power, C = starter. longDescKey = what the pet does (one full sentence).\n  var PRH_PETS = [\n    { id: "lumi", nameKey: "petLumi", descKey: "petLumiDesc", longDescKey: "petLumiLong", rank: "C", rankKey: "petRankC", cost: 2500, accent: "#f59e0b", icon: "\\u{1F98A}", face: 0x1F98A, kind: "coin", interval: 6, color: "#fbbf24" },\n    { id: "sparki", nameKey: "petSparki", descKey: "petSparkiDesc", longDescKey: "petSparkiLong", rank: "B", rankKey: "petRankB", cost: 6000, accent: "#38bdf8", icon: "\\u{1F426}", face: 0x1F426, kind: "magnet", interval: 14, color: "#f472b6" },\n    { id: "ripple", nameKey: "petRipple", descKey: "petRippleDesc", longDescKey: "petRippleLong", rank: "A", rankKey: "petRankA", cost: 9000, accent: "#22d3ee", icon: "\\u{1F4A7}", face: 0x1F4A7, kind: "water", interval: 10, color: "#38bdf8" },\n    { id: "bruno", nameKey: "petBruno", descKey: "petBrunoDesc", longDescKey: "petBrunoLong", rank: "A", rankKey: "petRankA", cost: 14000, accent: "#fb923c", icon: "\\u{1F43B}", face: 0x1F43B, kind: "holes", interval: 0, color: "#fb923c" },\n    { id: "nova", nameKey: "petNova", descKey: "petNovaDesc", longDescKey: "petNovaLong", rank: "S", rankKey: "petRankS", cost: 20000, accent: "#c084fc", icon: "\\u{1F54E}", face: 0x1F54E, kind: "nova", interval: 24, color: "#e879f9" }\n  ];'
P.append({"name":"pets-rank-data","old":old,"new":new})
# 2) pets panel card: rank badge, long description
old2='''                                  owned && /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "text-[9px] text-emerald-300 pixel-text", children: ui.petOwned || "OWNED" })
                                ] }),
                                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "text-[10px] text-slate-300 pixel-text min-h-[30px]", children: ui[pet.descKey] || "" }),'''
new2='''                                  /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "flex items-center gap-1.5", children: [
                                    owned && /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "text-[9px] text-emerald-300 pixel-text", children: ui.petOwned || "OWNED" }),
                                    /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { id: "pet-rank-" + pet.id, title: ui.petRank || "RANK", className: "text-[9px] font-bold px-1.5 py-0.5 border-2 pixel-text " + (pet.rank === "S" ? "bg-fuchsia-900 border-fuchsia-400 text-fuchsia-100" : pet.rank === "A" ? "bg-amber-900 border-amber-400 text-amber-100" : pet.rank === "B" ? "bg-sky-900 border-sky-400 text-sky-100" : "bg-slate-800 border-slate-500 text-slate-200"), children: [(ui.petRank || "RANK") + " ", pet.rank] })
                                  ] })
                                ] }),
                                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "text-[10px] text-amber-200 pixel-text min-h-[14px]", children: ui[pet.descKey] || "" }),
                                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "text-[10px] text-slate-300 pixel-text min-h-[30px]", children: ui[pet.longDescKey] || "" }),'''
P.append({"name":"app-pets-panel-rank-desc","old":old2,"new":new2})
# 3) i18n: add keys for the 5 languages after the i18n-extra-<lang> patch: anchor to the mpSlotConnectedLabel line of each language
langs={
'en':(
"      mpSlotConnectedLabel: \"CONNECTED\",\n",
"      mpSlotConnectedLabel: \"CONNECTED\",\n      petRank: \"RANK\",\n      petRankS: \"S\",\n      petRankA: \"A\",\n      petRankB: \"B\",\n      petRankC: \"C\",\n      petLumiLong: \"Every 6 seconds it drops a coin on the track in front of you. +1 coin every 6 seconds.\",\n      petSparkiLong: \"Every 14 seconds it drops a magnet that pulls all coins to you for 8 seconds.\",\n      petRippleLong: \"Every 10 seconds it drops a water refill or a snack that restores your air and stamina.\",\n      petBrunoLong: \"It fills every hole near you so you never fall in. Works all the time, no cooldown.\",\n      petNovaLong: \"Every 30 seconds it drops a heart (+1 life). Every 24 seconds it gives you a shield that blocks one hit. Best pet in the game.\",\n"),
'zh':(
"      mpSlotConnectedLabel: \"\\u0645\\u062a\\u0635\\u0644\",\n", None),
}
# zh/es/fr/ar: find each block's mpSlotConnectedLabel text
blocks={}
import re
for m in re.finditer(r'name: "i18n-extra-(en|zh|es|fr|ar)"', open(ROOT+'build/patches.mjs').read() if False else open(ROOT+'build/patches.mjs').read()):
    pass
json.dump(P,open(ROOT+'build/.px/p_pix.json','w'))
print("patches", len(P))
