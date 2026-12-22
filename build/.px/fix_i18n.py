# -*- coding: utf-8 -*-
import json,re
ROOT='/workspace/chats/5a6373eee207270f3794b09e/'
entry=open(ROOT+'build/.generated/entry.js',encoding='utf-8').read()
# locate UI_STRINGS language blocks
start=entry.index('  var UI_STRINGS = {')
L={}
for lang in ['en','zh','es','fr','ar']:
    m=re.search(r'\n    '+lang+r': \{\n', entry[start:])
    i=start+m.end()
    j=entry.index('\n    }', i)
    blk=entry[i:j]
    m2=re.search(r'\n      mpSlotConnectedLabel: "[^"\n]*",\n', blk)
    assert m2, lang
    anchor='      mpSlotConnectedLabel: '+m2.group(0).split('mpSlotConnectedLabel: ')[1].rstrip('\n')+'\n'
    assert entry.count(anchor)==1, (lang, entry.count(anchor), anchor)
    L[lang]=anchor
P=json.load(open(ROOT+'build/.px/p_pix.json'))
for p in P:
    if p['name'].startswith('i18n-pets-'):
        lang=p['name'].split('-')[-1]
        p['old']=L[lang]
        p['new']=L[lang]+p['new']
        assert p['new'].count('petRank: ')==1 and p['new'].count('petNovaLong: ')==1
s=open(ROOT+'build/patches.mjs').read()
a=s.index('const PET_EMOJI_PATCHES = [')
b=s.index('export const ALL_PATCHES = [')
tail="const PET_EMOJI_PATCHES = [\n"+''.join('  '+json.dumps({k:p[k] for k in ('name','old','new')},ensure_ascii=True)+',\n' for p in P)+"];\n\n"
s=s[:a]+tail+s[b:]
open(ROOT+'build/patches.mjs','w').write(s)
print("ok", [len(l) for l in L.values()])
