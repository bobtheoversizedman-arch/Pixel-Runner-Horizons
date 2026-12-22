# -*- coding: utf-8 -*-
import json
ROOT='/workspace/chats/5a6373eee207270f3794b09e/'
P=json.load(open(ROOT+'build/.px/p_pix.json'))
P=[p for p in P if not p['name'].startswith('i18n-pets-')]
def js(s):
    # escape a python string into a JS double-quoted string, ASCII only
    out='"'
    for ch in s:
        o=ord(ch)
        if ch=='"': out+='\\"'
        elif ch=='\\': out+='\\\\'
        elif o<32 or o>126: out+='\\u%04x'%o if o<=0xffff else '\\u{%X}'%o
        else: out+=ch
    return out+'"'
L={
'en':{
 'petRank':'RANK','petRankS':'S','petRankA':'A','petRankB':'B','petRankC':'C',
 'petLumiLong':'Every 6 seconds it drops a coin on the track in front of you. Earn +1 coin every 6 seconds.',
 'petSparkiLong':'Every 14 seconds it drops a magnet that pulls all nearby coins to you for 8 seconds.',
 'petRippleLong':'Every 10 seconds it drops a water refill or a snack that restores your air and stamina.',
 'petBrunoLong':'It fills every hole near you so you never fall in. It works all the time, with no cooldown.',
 'petNovaLong':'Every 30 seconds it drops a heart (+1 life). Every 24 seconds it gives you a shield that blocks one hit. The best pet in the game.',
},
'zh':{
 'petRank':'等级','petRankS':'S','petRankA':'A','petRankB':'B','petRankC':'C',
 'petLumiLong':'每6秒在你前方的赛道上掉落一枚金币，每6秒获得1枚金币。',
 'petSparkiLong':'每14秒掉落一块磁铁，持续8秒把附近所有金币吸向你。',
 'petRippleLong':'每10秒掉落一瓶水或一个零食，恢复氧气和体力。',
 'petBrunoLong':'填平你身边的所有坑洞，让你永远不会掉进去。全程生效，没有冷却时间。',
 'petNovaLong':'每30秒掉落一颗爱心（+1条命）。每24秒给你一个可挡一次伤害的护盾。游戏中最强的宠物。',
},
'es':{
 'petRank':'RANGO','petRankS':'S','petRankA':'A','petRankB':'B','petRankC':'C',
 'petLumiLong':'Cada 6 segundos suelta una moneda en la pista delante de ti. Ganas +1 moneda cada 6 segundos.',
 'petSparkiLong':'Cada 14 segundos suelta un imán que atrae todas las monedas cercanas durante 8 segundos.',
 'petRippleLong':'Cada 10 segundos suelta una recarga de agua o un tentempié que restaura tu aire y tu aguante.',
 'petBrunoLong':'Rellena todos los agujeros cercanos para que nunca caigas en uno. Funciona siempre, sin espera.',
 'petNovaLong':'Cada 30 segundos suelta un corazón (+1 vida). Cada 24 segundos te da un escudo que bloquea un golpe. La mejor mascota del juego.',
},
'fr':{
 'petRank':'RANG','petRankS':'S','petRankA':'A','petRankB':'B','petRankC':'C',
 'petLumiLong':'Toutes les 6 secondes, il dépose une pièce sur la piste devant toi. Tu gagnes +1 pièce toutes les 6 secondes.',
 'petSparkiLong':'Toutes les 14 secondes, il dépose un aimant qui attire toutes les pièces proches pendant 8 secondes.',
 'petRippleLong':'Toutes les 10 secondes, il dépose une recharge d\'eau ou un en-cas qui rend ton air et ton endurance.',
 'petBrunoLong':'Il rebouche tous les trous autour de toi pour que tu ne tombes jamais dedans. Il agit en permanence, sans attente.',
 'petNovaLong':'Toutes les 30 secondes, il dépose un cœur (+1 vie). Toutes les 24 secondes, il te donne un bouclier qui bloque un coup. Le meilleur animal du jeu.',
},
'ar':{
 'petRank':'الرتبة','petRankS':'S','petRankA':'A','petRankB':'B','petRankC':'C',
 'petLumiLong':'كل 6 ثوانٍ يُسقط عملة على المسار أمامك، فتكسب عملة واحدة كل 6 ثوانٍ.',
 'petSparkiLong':'كل 14 ثانية يُسقط مغناطيسًا يجذب كل العملات القريبة إليك لمدة 8 ثوانٍ.',
 'petRippleLong':'كل 10 ثوانٍ يُسقط عبوة ماء أو وجبة خفيفة تعيد لك الأكسجين والتحمّل.',
 'petBrunoLong':'يردم كل الحفر القريبة منك حتى لا تسقط فيها أبدًا. يعمل طوال الوقت دون انتظار.',
 'petNovaLong':'كل 30 ثانية يُسقط قلبًا (+1 حياة). وكل 24 ثانية يمنحك درعًا يصد ضربة واحدة. أفضل حيوان أليف في اللعبة.',
},
}
patches=[]
for lang,d in L.items():
    body=''.join('      %s: %s,\n'%(k, js(v)) for k,v in d.items())
    patches.append({"name":"i18n-pets-%s"%lang,"old":"/*__prh-pets-i18n-%s__*/"%lang,"new":body})
P.extend(patches)
json.dump(P,open(ROOT+'build/.px/p_pix.json','w'))
print(len(P),[p['name'] for p in P])
