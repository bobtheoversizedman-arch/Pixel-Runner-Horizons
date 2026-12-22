# -*- coding: utf-8 -*-
import json
exec(open('/workspace/chats/5a6373eee207270f3794b09e/build/.px/gen_sprites.py').read())
for f in ["sp1.py","sp2.py","sp3.py","sp4.py","sp5.py","sp6.py"]:
    exec(open('/workspace/chats/5a6373eee207270f3794b09e/build/.px/'+f).read())
json.dump(S, open('/workspace/chats/5a6373eee207270f3794b09e/build/.px/sprites.json','w'))
print("sprites:", len(S))
