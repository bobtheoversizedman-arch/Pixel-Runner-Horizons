# -*- coding: utf-8 -*-
import json,re,glob
ROOT='/workspace/chats/5a6373eee207270f3794b09e/'
# one colour for each palette letter, used by all sprites
COL={'.':None,'a':'#92400e','A':'#fde68a','b':'#b45309','B':'#fcd34d','c':'#0e7490','C':'#bae6fd','d':'#1e3a8a',
'r':'#b91c1c','R':'#ef4444','p':'#ec4899','P':'#fbcfe8','y':'#b45309','Y':'#facc15','w':'#cbd5e1','W':'#ffffff','k':'#111827','K':'#374151',
'o':'#c2410c','O':'#fb923c','g':'#15803d','G':'#4ade80','s':'#d97706','S':'#fde047','m':'#7e22ce','M':'#d8b4fe',
'n':'#0c4a6e','N':'#7dd3fc','t':'#78350f','T':'#d6b98c','e':'#374151','E':'#9ca3af','h':'#3b82f6','H':'#93c5fd','f':'#db2777','F':'#f9a8d4','l':'#14532d','L':'#86efac','u':'#5b21b6','U':'#c4b5fd','i':'#0f766e','I':'#5eead4','j':'#a16207','J':'#fef08a','v':'#be123c','V':'#fda4af','x':'#1e293b','X':'#64748b','z':'#4d7c0f','Z':'#bef264'}
txt=''.join(open(f).read() for f in sorted(glob.glob(ROOT+'build/.px/sp*.py')))
PAL={}
for m in re.finditer(r'add(?:50)?\("(\w+)",\s*"([^"]+)"', txt): PAL[m.group(1)]=m.group(2)
S={}
exec(open(ROOT+'build/.px/gen_sprites.py').read())
for f in ['sp1.py','sp2.py','sp3.py','sp4.py','sp5.py','sp6.py']:
    exec(open(ROOT+'build/.px/'+f).read())
out={}
for k,v in S.items():
    p=v['p']; head=p[0]; rest=p[1:]
    cols=re.findall(r'#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3}',rest)
    letters=re.sub(r'#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3}','',rest)
    if not cols: cols=[COL.get(ch,'#888888') for ch in letters]
    assert len(letters)==len(cols), (k,letters,cols)
    used=set(''.join(v['r']))-{'.'}
    assert used<=set(letters), (k,used-set(letters))
    out[k]={'p':letters,'cols':[('#'+''.join(c*2 for c in h[1:])) if len(h)==4 else h for h in cols],'r':v['r'],'size':v['size']}
json.dump(out,open(ROOT+'build/.px/sprites.json','w'))
print('sprites',len(out),out['coin']['cols'],out['pet_lumi']['cols'])
