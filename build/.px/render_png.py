# -*- coding: utf-8 -*-
import json,zlib,struct,sys
ROOT='/workspace/chats/5a6373eee207270f3794b09e/'
S=json.load(open(ROOT+'build/.px/sprites.json'))
def png(w,h,rgba):
    raw=b''.join(b'\x00'+bytes(rgba[y*w*4:(y+1)*w*4]) for y in range(h))
    def chunk(t,d): return struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(raw,9))+chunk(b'IEND',b'')
def render(name,scale):
    d=S[name]; size=d['size']; pal=d['p']; out=[]
    W=size*scale; H=size*scale; img=[0]*(W*H*4)
    for y in range(size):
        row=d['r'][y]
        for x in range(size):
            ch=row[x]
            if ch=='.' or ch not in pal: continue
            hx=pal[ch].lstrip('#'); r,g,b=int(hx[0:2],16),int(hx[2:4],16),int(hx[4:6],16)
            for dy in range(scale):
                for dx in range(scale):
                    i=((y*scale+dy)*W+(x*scale+dx))*4
                    img[i:i+4]=[r,g,b,255]
    return png(W,H,img)
# contact sheet of all 16 sprites *4, and the 5 faces at 1x
names=sorted(k for k,v in S.items() if v['size']==16)
cols=12; cell=64+8; rows=(len(names)+cols-1)//cols
W=cols*cell; H=rows*cell
sheet=[20,20,30,255]*(W*H)
for idx,n in enumerate(names):
    p=render(n,4); # decode not needed; re-render direct into sheet
    d=S[n]; pal=d['p']
    ox=(idx%cols)*cell+4; oy=(idx//cols)*cell+4
    for y in range(16):
        for x in range(16):
            ch=d['r'][y][x]
            if ch=='.' or ch not in pal: continue
            hx=pal[ch].lstrip('#'); r,g,b=int(hx[0:2],16),int(hx[2:4],16),int(hx[4:6],16)
            for dy in range(4):
                for dx in range(4):
                    i=((oy+y*4+dy)*W+(ox+x*4+dx))*4
                    sheet[i:i+4]=[r,g,b,255]
open(ROOT+'build/.px/sheet.png','wb').write(png(W,H,sheet))
# faces 50x50 in one row
fn=['pet_lumi','pet_sparki','pet_ripple','pet_bruno','pet_nova']
FW=len(fn)*58+8; FH=58
fs=[20,20,30,255]*(FW*FH)
for idx,n in enumerate(fn):
    d=S[n]; pal=d['p']; ox=8+idx*58; oy=4
    for y in range(50):
        for x in range(50):
            ch=d['r'][y][x]
            if ch=='.' or ch not in pal: continue
            hx=pal[ch].lstrip('#'); r,g,b=int(hx[0:2],16),int(hx[2:4],16),int(hx[4:6],16)
            i=((oy+y)*FW+(ox+x))*4
            fs[i:i+4]=[r,g,b,255]
open(ROOT+'build/.px/faces.png','wb').write(png(FW,FH,fs))
print('ok', W, H, len(names))
