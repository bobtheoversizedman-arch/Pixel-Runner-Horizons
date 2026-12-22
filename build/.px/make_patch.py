# -*- coding: utf-8 -*-
import json
ROOT='/workspace/chats/5a6373eee207270f3794b09e/'
runtime=json.load(open(ROOT+'build/.px/pixel_emoji_runtime.json'))
pix=open(ROOT+'build/.px/pixelizer.js').read()
data=json.dumps(runtime,ensure_ascii=True,separators=(',',':'))
assert '$' not in data
pix=pix.replace('__PRH_PIXEL_EMOJI_DATA__', data)
# no dollar signs allowed in replacement text (build check)
assert '$' not in pix, '$ in pixelizer'
P=[]
P.append({
 "name":"pixel-emoji-runtime",
 "old":"  function pickMiniGameDeathMessage(id, rng = Math.random) {",
 "new":pix+"\n  function pickMiniGameDeathMessage(id, rng = Math.random) {"
})
# pet faces 50x50 + rank in pets panel
P.append({
 "name":"app-pets-panel-face-rank",
 "old":'/* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "text-xl", "aria-hidden": "true", children: pet.icon }),',
 "new":'/* @__PURE__ */ (0, import_jsx_runtime10.jsx)("img", { className: "prh-px-emoji-face shrink-0", src: prhPixelUrl(pet.face), width: 50, height: 50, alt: "", "aria-hidden": "true", draggable: false, style: { width: "50px", height: "50px", imageRendering: "pixelated" } }),'
})
print(len(pix), len(data))
json.dump(P,open(ROOT+'build/.px/p_pix.json','w'))
