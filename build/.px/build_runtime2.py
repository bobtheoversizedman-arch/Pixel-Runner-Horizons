# -*- coding: utf-8 -*-
import json
ROOT='/workspace/chats/5a6373eee207270f3794b09e/'
S=json.load(open(ROOT+'build/.px/sprites.json'))
MP={
0x2600:'sun',0x2601:'cloud',0x2604:'leaves',0x2605:'star',0x2620:'skull',0x2622:'recycle',0x2665:'heart',0x267E:'infinite',0x2693:'pin',0x2699:'gear',0x26A0:'warning',0x26A1:'lightning',0x26CF:'trident',0x26F0:'mountain',0x2713:'check',0x2715:'cross',0x2728:'sparkle',0x2744:'ice',0x2764:'heart',0x27BF:'infinite',0x2B50:'star',
0x1F300:'tornado',0x1F308:'umbrella',0x1F30B:'tornado',0x1F30D:'globe',0x1F310:'globe',0x1F315:'moon',0x1F319:'moon',0x1F31F:'sparkle',0x1F32A:'tornado',0x1F333:'tree',0x1F334:'tree',0x1F337:'tulip',0x1F338:'flower',0x1F33E:'wheat',0x1F342:'leaves',0x1F34E:'apple',0x1F36D:'lolly',0x1F36F:'honey',0x1F373:'egg',0x1F388:'balloon',0x1F389:'party',0x1F38B:'bamboo',0x1F392:'bag',0x1F396:'trophy',0x1F3A1:'party',0x1F3AF:'target',0x1F3B2:'dice',0x1F3C3:'dash',0x1F3C6:'trophy',0x1F3D6:'beach',0x1F3D8:'village',0x1F3D9:'city',0x1F3DC:'beach',0x1F3E2:'mall',0x1F3EF:'castle',0x1F3F4:'mall',0x1F400:'rat',0x1F40A:'croc',0x1F41D:'bee',0x1F420:'fish',0x1F422:'turtle',0x1F44B:'wave',0x1F44D:'thumbs',0x1F451:'crown',0x1F455:'shirt',0x1F45F:'shoe',0x1F47B:'ghost',0x1F480:'skull',0x1F48E:'gem',0x1F4A8:'dash',0x1F4B0:'money',0x1F4C5:'calendar',0x1F4C8:'chart',0x1F4CB:'clipboard',0x1F4CF:'ruler',0x1F512:'lock',0x1F525:'fire',0x1F531:'trident',0x1F576:'glasses',0x1F5D3:'calendar',0x1F5FA:'map',0x1F602:'laugh',0x1F60E:'cool',0x1F621:'angry',0x1F631:'scream',0x1F680:'rocket',0x1F69C:'tractor',0x1F6A7:'dash',0x1F6A8:'siren',0x1F6CD:'bag',0x1F6E1:'shield',0x1F916:'robot',0x1F91D:'handshake',0x1F920:'cowboy',0x1F95A:'egg',0x1F985:'eagle',0x1F986:'duck',0x1F996:'dino',0x1F998:'kangaroo',0x1F9CA:'ice',0x1F9EA:'flask',0x1FA96:'helmet',0x1FA99:'coin',0x1FAA6:'gravestone',0x1FABB:'lavender',0x1FAE7:'dizzy',0x1FAFF:'sun',
0x1F98A:'pet_lumi',0x1F426:'pet_sparki',0x1F4A7:'pet_ripple',0x1F43B:'pet_bruno',0x1F54E:'pet_nova',0x1F989:'pet_sparki',0x1F425:'pet_sparki',0x1F407:'pet_bruno',0x1F9A1:'pet_lumi',0x1F99A:'pet_sparki',0x1F413:'pet_sparki',0x1F41F:'pet_ripple',0x1F479:'boss',0x1F47E:'boss',0x1F47F:'boss',0x1F43E:'paw',0x1F431:'pet_mochi',0x1F409:'pet_blaze',
}
missing={v for v in MP.values() if v not in S}
assert not missing, missing
runtime={}; cord={}
for cp,name in sorted(MP.items()):
    d=S[name]
    runtime['U+%04x'%cp]={'n':name,'s':d['size'],'p':d['p'],'c':d['cols'],'r':d['r']}
    cord['U+%04x'%cp]=d
json.dump(runtime,open(ROOT+'build/.px/pixel_emoji_runtime.json','w'),separators=(',',':'))
json.dump(cord,open(ROOT+'build/.px/pixel_emoji_def.json','w'),separators=(',',':'))
print('runtime',len(runtime),'defs',len(cord), runtime['U+1fa99']['c'], runtime['U+1f98a']['s'])
