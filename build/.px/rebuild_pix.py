# -*- coding: utf-8 -*-
import json
ROOT='/workspace/chats/5a6373eee207270f3794b09e/'
newpix=json.load(open(ROOT+'build/.px/p_pix.json'))
s=open(ROOT+'build/patches.mjs').read()
a=s.index('const PET_EMOJI_PATCHES = [')
b=s.index('export const ALL_PATCHES = [')
lines=s[a:b].split('\n')
out=[]
for l in lines:
    st=l.strip()
    if st.endswith(','):
        try:
            d=json.loads(st[:-1])
            if isinstance(d,dict) and d.get('name') in ('pixel-emoji-runtime','app-pets-panel-face-rank'):
                d={k:p[k] for p in newpix if p['name']==d['name'] for k in ('name','old','new')}
                l='  '+json.dumps(d,ensure_ascii=True)+','
        except Exception: pass
    out.append(l)
s=s[:a]+'\n'.join(out)+s[b:]
open(ROOT+'build/patches.mjs','w').write(s)
print('rebuilt')
