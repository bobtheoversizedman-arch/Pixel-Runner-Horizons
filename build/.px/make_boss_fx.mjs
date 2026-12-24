// Generates build/boss_fx_patches.mjs (Boss Run v3: funny death sound, boss sounds,
// victory music + fireworks, boss damage 2, localized Boss Run text in 5 languages).
// Run when build/.generated/entry.js has all Boss Run v2 + victory patches applied (99 patches).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SRC = fs.readFileSync(path.join(root, "build/.generated/entry.js"), "utf8");

function one(text, label) {
  const n = SRC.split(text).length - 1;
  if (n !== 1) throw new Error("anchor " + label + " matches " + n + " times");
  return text;
}
// JS string literal with non-ASCII chars written as \uXXXX (same style as the bundle).
function S(text) {
  return (
    '"' +
    text
      .replace(/\\/g, "\\\\")
      .replace(/"/g, '\\"')
      .replace(/[^\x00-\x7F]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")) +
    '"'
  );
}
function lines(re) {
  return SRC.split("\n").filter((l) => re.test(l));
}

// ── Boss Run text in 5 languages ───────────────────────────────────────────────
const LANGS = ["en", "zh", "es", "fr", "ar"];

const BOSS_I18N = {
  en: {
    badge: "BOSS RUN",
    start: "MEGA BOSS! DASH THE CORE!",
    coreHit: "CORE HIT!",
    stomp: "STOMP!",
    slam: "SLAM!",
    defeated: "BOSS DEFEATED! +5000 COINS",
    shieldBlocked: "SHIELD BLOCKED!",
    backToCore: "BACK TO THE CORE!",
    boom: "BOOM!",
    hurt: "-2 HEARTS!",
    tip: "BOSS HITS TAKE 2 HEARTS. DASH OR STOMP THE CORE. JUMP OVER BOMBS AND SHOCKWAVES.",
    deathMessages: [
      "The Mega Boss stepped on your plans!",
      "Bombs away! The boss wins this round.",
      "You dashed, you dodged, you got flattened.",
      "The Mega Boss is still standing. Run it back!",
      "Next time, aim for the glowing core!",
      "Two hearts gone in one hit. Ouch!",
      "The boss says: better luck on the next run.",
      "Core missed by a pixel. So close!"
    ]
  },
  zh: {
    badge: "首领挑战",
    start: "巨型首领！冲刺撞击核心！",
    coreHit: "核心命中！",
    stomp: "踩踏！",
    slam: "重砸！",
    defeated: "首领被击败！+5000 金币",
    shieldBlocked: "护盾挡下！",
    backToCore: "回到核心！",
    boom: "轰！",
    hurt: "-2 颗心！",
    tip: "首领攻击每次扣 2 颗心。冲刺或踩踏核心，跳过炸弹和冲击波。",
    deathMessages: [
      "巨型首领把你的计划踩扁了！",
      "炸弹来袭！这一局首领赢了。",
      "你冲刺、你闪避，最后还是被压扁。",
      "巨型首领还站着，再来一局！",
      "下次瞄准发光的核心！",
      "一下就没了两颗心，好痛！",
      "首领说：下一局运气会更好。",
      "差一个像素就命中核心，太可惜了！"
    ]
  },
  es: {
    badge: "CARRERA DEL JEFE",
    start: "¡MEGA JEFE! ¡EMBISTE AL NÚCLEO!",
    coreHit: "¡GOLPE AL NÚCLEO!",
    stomp: "¡PISOTÓN!",
    slam: "¡GOLPE SECO!",
    defeated: "¡JEFE DERROTADO! +5000 MONEDAS",
    shieldBlocked: "¡ESCUDO BLOQUEÓ!",
    backToCore: "¡VUELVE AL NÚCLEO!",
    boom: "¡BOOM!",
    hurt: "¡-2 CORAZONES!",
    tip: "EL JEFE QUITA 2 CORAZONES POR GOLPE. EMBISTE O PISA EL NÚCLEO. SALTA BOMBAS Y ONDAS.",
    deathMessages: [
      "¡El Mega Jefe pisó tus planes!",
      "¡Bombas fuera! El jefe gana esta ronda.",
      "Esquivaste, embestiste... y te aplastaron.",
      "El Mega Jefe sigue en pie. ¡Otra vez!",
      "¡La próxima vez apunta al núcleo brillante!",
      "Dos corazones menos de un golpe. ¡Ay!",
      "El jefe dice: suerte en la próxima carrera.",
      "Fallaste el núcleo por un píxel. ¡Casi!"
    ]
  },
  fr: {
    badge: "COURSE DU BOSS",
    start: "MÉGA BOSS ! FONCE SUR LE CŒUR !",
    coreHit: "COUP AU CŒUR !",
    stomp: "ÉCRASEMENT !",
    slam: "FRAPPE !",
    defeated: "BOSS VAINCU ! +5000 PIÈCES",
    shieldBlocked: "BOUCLIER BLOQUÉ !",
    backToCore: "RETOUR AU CŒUR !",
    boom: "BOOM !",
    hurt: "-2 CŒURS !",
    tip: "LE BOSS ENLÈVE 2 CŒURS PAR COUP. FONCE OU SAUTE SUR LE CŒUR. SAUTE LES BOMBES ET LES ONDES.",
    deathMessages: [
      "Le Méga Boss a piétiné tes plans !",
      "Bombes dehors ! Le boss gagne ce round.",
      "Tu as foncé, esquivé... et tu t’es fait aplatir.",
      "Le Méga Boss tient toujours debout. Retente !",
      "La prochaine fois, vise le cœur lumineux !",
      "Deux cœurs perdus d’un coup. Aïe !",
      "Le boss dit : bonne chance pour la prochaine course.",
      "Cœur raté d’un pixel. Presque !"
    ]
  },
  ar: {
    badge: "سباق الزعيم",
    start: "الزعيم الضخم! اندفع نحو القلب!",
    coreHit: "إصابة القلب!",
    stomp: "دوسة!",
    slam: "ضربة قاضية!",
    defeated: "تمت هزيمة الزعيم! +5000 عملة",
    shieldBlocked: "الدرع صد الضربة!",
    backToCore: "عد إلى القلب!",
    boom: "انفجار!",
    hurt: "خسرت قلبين!",
    tip: "ضربات الزعيم تنقص قلبين. اندفع أو اقفز على القلب. اقفز فوق القنابل والموجات.",
    deathMessages: [
      "الزعيم الضخم داس على خططك!",
      "القنابل تنهمر! الزعيم يفوز هذه الجولة.",
      "اندفعت وراوغت ثم سُحقت.",
      "الزعيم الضخم ما زال واقفاً. أعد المحاولة!",
      "في المرة القادمة استهدف القلب المتوهج!",
      "قلبان في ضربة واحدة. آخ!",
      "يقول الزعيم: حظاً أوفر في الجولة القادمة.",
      "أخطأت القلب ببكسل واحد. كدت تنجح!"
    ]
  }
};

const CATALOG_I18N = {
  en: {
    name: "Boss Run",
    tag: "20000 COINS · MEGA BOSS",
    description: "Run, dodge and fight the Mega Boss! Hit its glowing core 6 times with a dash or a stomp to win +5000 coins!",
    twist: "The Mega Boss throws bombs and sends shockwaves. Each hit takes 2 hearts! Hit the open core, then the boss scurries away. Every hit makes it faster.",
    hazardsSummary: "The Mega Boss itself, its bombs and its shockwaves. Regular lane obstacles still appear, but no holes.",
    physicsSummary: "Dash is free in Boss Run and goes further. Dash into the open core or land on it from above (stomp or air slam). You win when the boss has 0 HP (6 hits).",
    weatherSummary: "War-torn sky · Win bonus: +5000 coins, victory music and fireworks. No badges, no daily missions."
  },
  zh: {
    name: "首领挑战",
    tag: "20000 金币 · 巨型首领",
    description: "奔跑、闪避，迎战巨型首领！冲刺或踩踏命中发光核心 6 次，即可获胜并赢得 +5000 金币！",
    twist: "巨型首领投掷炸弹并释放冲击波，每次攻击扣 2 颗心！命中暴露的核心后，首领会四处乱窜逃走。每次受击都会变得更快。",
    hazardsSummary: "巨型首领本身、它的炸弹和冲击波。普通赛道障碍仍会出现，但没有深坑。",
    physicsSummary: "首领挑战中冲刺不耗耐力且距离更远。冲向暴露的核心，或从上方踩踏（踩踏或空中重砸）。首领生命归零（6 次命中）即获胜。",
    weatherSummary: "战火天空 · 胜利奖励：+5000 金币、胜利音乐和烟花。没有徽章，没有每日任务。"
  },
  es: {
    name: "Carrera del Jefe",
    tag: "20000 MONEDAS · MEGA JEFE",
    description: "¡Corre, esquiva y lucha contra el Mega Jefe! ¡Golpea su núcleo brillante 6 veces con un embiste o un pisotón para ganar +5000 monedas!",
    twist: "El Mega Jefe lanza bombas y ondas de choque. ¡Cada golpe quita 2 corazones! Golpea el núcleo abierto y el jefe saldrá corriendo. Cada golpe lo hace más rápido.",
    hazardsSummary: "El propio Mega Jefe, sus bombas y sus ondas. Los obstáculos normales siguen apareciendo, pero no hay agujeros.",
    physicsSummary: "El embiste es gratis en la Carrera del Jefe y llega más lejos. Embiste al núcleo abierto o cae sobre él desde arriba (pisotón o golpe aéreo). Ganas cuando el jefe llega a 0 PS (6 golpes).",
    weatherSummary: "Cielo de guerra · Recompensa: +5000 monedas, música de victoria y fuegos artificiales. Sin insignias ni misiones diarias."
  },
  fr: {
    name: "Course du Boss",
    tag: "20 000 PIÈCES · MÉGA BOSS",
    description: "Cours, esquive et affronte le Méga Boss ! Touche son cœur brillant 6 fois avec une ruée ou un écrasement pour gagner +5000 pièces !",
    twist: "Le Méga Boss lance des bombes et des ondes de choc. Chaque coup enlève 2 cœurs ! Frappe le cœur ouvert, puis le boss s’enfuit en courant. Chaque touche le rend plus rapide.",
    hazardsSummary: "Le Méga Boss lui-même, ses bombes et ses ondes de choc. Les obstacles habituels restent, mais sans trous.",
    physicsSummary: "La ruée est gratuite dans la Course du Boss et va plus loin. Fonce sur le cœur ouvert ou retombe dessus par le haut (écrasement ou frappe aérienne). Tu gagnes quand le boss a 0 PV (6 coups).",
    weatherSummary: "Ciel de guerre · Bonus de victoire : +5000 pièces, musique de victoire et feux d’artifice. Sans badges ni missions quotidiennes."
  },
  ar: {
    name: "سباق الزعيم",
    tag: "20000 عملة · زعيم ضخم",
    description: "اركض وراوغ وحارب الزعيم الضخم! اضرب قلبه المتوهج 6 مرات باندفاع أو دوسة لتفوز بـ +5000 عملة!",
    twist: "يرمي الزعيم الضخم القنابل ويطلق الموجات، وكل ضربة تنقص قلبين! اضرب القلب المكشوف فيهرب الزعيم مسرعاً. كل إصابة تزيد سرعته.",
    hazardsSummary: "الزعيم الضخم نفسه وقنابله وموجاته. تبقى العقبات العادية في المسار، لكن بلا حفر.",
    physicsSummary: "الاندفاع مجاني في سباق الزعيم ويصل أبعد. اندفع نحو القلب المكشوف أو اهبط عليه من الأعلى (دوسة أو ضربة جوية). تفوز عندما تصل نقاط حياة الزعيم إلى 0 (6 ضربات).",
    weatherSummary: "سماء الحرب · مكافأة الفوز: +5000 عملة وموسيقى نصر وألعاب نارية. بلا شارات وبلا مهام يومية."
  }
};

const UI_NEW = {
  en: {
    desc: "Run, dodge and fight the Mega Boss. Hit its glowing core 6 times with a dash or a stomp to win +5000 coins!",
    twist: "The boss throws bombs and sends shockwaves. Each hit takes 2 hearts! Hit the open core, then the boss scurries away and comes back.",
    shield: "SHIELDED…",
    victorySub: "THE MEGA BOSS IS DOWN!",
    scoreWord: "PTS"
  },
  zh: {
    desc: "奔跑、闪避，迎战巨型首领。冲刺或踩踏命中发光核心 6 次，即可获胜并赢得 +5000 金币！",
    twist: "首领投掷炸弹并释放冲击波，每次攻击扣 2 颗心！命中暴露的核心后，首领会乱窜逃走再回来。",
    shield: "护盾中…",
    victorySub: "巨型首领倒下了！",
    scoreWord: "分"
  },
  es: {
    desc: "¡Corre, esquiva y lucha contra el Mega Jefe! ¡Golpea su núcleo brillante 6 veces con un embiste o un pisotón para ganar +5000 monedas!",
    twist: "El jefe lanza bombas y ondas de choque. ¡Cada golpe quita 2 corazones! Golpea el núcleo abierto; el jefe saldrá corriendo y volverá.",
    shield: "ESCUDO…",
    victorySub: "¡EL MEGA JEFE HA CAÍDO!",
    scoreWord: "PTS"
  },
  fr: {
    desc: "Cours, esquive et affronte le Méga Boss. Touche son cœur brillant 6 fois avec une ruée ou un écrasement pour gagner +5000 pièces !",
    twist: "Le boss lance des bombes et des ondes de choc. Chaque coup enlève 2 cœurs ! Frappe le cœur ouvert ; le boss s’enfuit en courant puis revient.",
    shield: "BOUCLIER…",
    victorySub: "LE MÉGA BOSS EST À TERRE !",
    scoreWord: "PTS"
  },
  ar: {
    desc: "اركض وراوغ وحارب الزعيم الضخم. اضرب قلبه المتوهج 6 مرات باندفاع أو دوسة لتفوز بـ +5000 عملة!",
    twist: "يرمي الزعيم القنابل ويطلق الموجات، وكل ضربة تنقص قلبين! اضرب القلب المكشوف فيهرب الزعيم مسرعاً ثم يعود.",
    shield: "الدرع مفعّل…",
    victorySub: "سقط الزعيم الضخم!",
    scoreWord: "نقطة"
  }
};

function bossRunI18nSource() {
  const out = ["  var BOSS_RUN_I18N = {"];
  const keys = ["badge", "start", "coreHit", "stomp", "slam", "defeated", "shieldBlocked", "backToCore", "boom", "hurt", "tip"];
  LANGS.forEach((lang, i) => {
    const d = BOSS_I18N[lang];
    out.push("    " + lang + ": {");
    for (const k of keys) out.push("      " + k + ": " + S(d[k]) + ",");
    out.push("      deathMessages: [" + d.deathMessages.map(S).join(", ") + "]");
    out.push("    }" + (i === LANGS.length - 1 ? "" : ","));
  });
  out.push("  };");
  return out.join("\n") + "\n";
}

function catalogI18nSource() {
  const out = ["  var MINIGAME_CATALOG_I18N = {"];
  const keys = ["name", "tag", "description", "twist", "hazardsSummary", "physicsSummary", "weatherSummary"];
  LANGS.forEach((lang, i) => {
    const d = CATALOG_I18N[lang];
    out.push("    " + lang + ": {");
    out.push("      bossRun: {");
    keys.forEach((k, ki) => out.push("        " + k + ": " + S(d[k]) + (ki === keys.length - 1 ? "" : ",")));
    out.push("      }");
    out.push("    }" + (i === LANGS.length - 1 ? "" : ","));
  });
  out.push("  };");
  out.push("  function getLocalizedMiniGame(mg, lang) {");
  out.push("    const table = MINIGAME_CATALOG_I18N[lang];");
  out.push("    const loc = table && table[mg.id];");
  out.push("    if (!loc) return mg;");
  out.push("    return { ...mg, name: loc.name, tag: loc.tag, description: loc.description, twist: loc.twist, hazardsSummary: loc.hazardsSummary, physicsSummary: loc.physicsSummary, weatherSummary: loc.weatherSummary };");
  out.push("  }");
  return out.join("\n") + "\n";
}

const P = [];
const add = (name, old, newText) => {
  if (typeof old !== "string" || typeof newText !== "string") throw new Error("bad patch " + name);
  if (old === newText) throw new Error("no change in " + name);
  P.push({ name, old, new: newText });
};

// ── 1. Boss constants: damage 2 + text table + text helpers ────────────────────
{
  const old = one("  var BOSS_STOMP_REACH = 72;\n  function createBossState() {", "boss constants end");
  const newText =
    "  var BOSS_STOMP_REACH = 72;\n  var BOSS_DAMAGE = 2;\n" +
    bossRunI18nSource() +
    "  function createBossState() {";
  add("boss-fx-constants", old, newText);
}
{
  const old = one("    prhBossHitCore(source) {\n      const b = this.boss;\n      if (!b || b.won || b.invuln > 0) return false;", "prhBossHitCore head");
  const newText =
    "    prhBossText() {\n" +
    "      return BOSS_RUN_I18N[this.lang] || BOSS_RUN_I18N.en;\n" +
    "    }\n" +
    "    prhBossDeathMessage() {\n" +
    "      const pool = this.prhBossText().deathMessages || BOSS_RUN_I18N.en.deathMessages;\n" +
    "      return pool[Math.floor(Math.random() * pool.length) % pool.length];\n" +
    "    }\n" +
    old;
  add("boss-fx-text-methods", old, newText);
}

// ── 2. Audio: stop victory show, boss sounds, fireworks, victory fanfare, funny death ──
{
  const old = one("    stopMusicImmediately() {\n      this.isPlaying = false;\n    }", "stopMusicImmediately");
  const newText =
    "    stopMusicImmediately() {\n" +
    "      this.isPlaying = false;\n" +
    "      this.stopVictoryShow();\n" +
    "    }\n" +
    "    stopVictoryShow() {\n" +
    "      if (this.victoryTimer) {\n" +
    "        clearInterval(this.victoryTimer);\n" +
    "        this.victoryTimer = null;\n" +
    "      }\n" +
    "      const nodes = this.victoryNodes || [];\n" +
    "      this.victoryNodes = [];\n" +
    "      for (const node of nodes) {\n" +
    "        try {\n" +
    "          node.osc.stop();\n" +
    "        } catch {\n" +
    "        }\n" +
    "        try {\n" +
    "          node.osc.disconnect();\n" +
    "          node.gain.disconnect();\n" +
    "        } catch {\n" +
    "        }\n" +
    "      }\n" +
    "    }";
  add("boss-fx-audio-stop-victory", old, newText);
}
{
  const a = SRC.indexOf("    funnyDeathSound() {\n");
  const b = SRC.indexOf("    screech() {\n", a);
  if (a < 0 || b < 0) throw new Error("missing funnyDeathSound block");
  const old = one(SRC.slice(a, b), "funnyDeathSound block");
  const newText = `    bossRoar() {
      if (this.muted) return;
      this.playTone(96, 52, 0.5, "sawtooth", 0.075, 0);
      this.playNoiseBurst(0.5, "lowpass", 320, 90, 0.06, 0);
      this.playTone(140, 70, 0.22, "sawtooth", 0.06, 0.32);
      this.playTone(120, 58, 0.3, "sawtooth", 0.06, 0.44);
    }
    bossHit() {
      this.playTone(320, 92, 0.12, "square", 0.085, 0);
      this.playTone(988, 1319, 0.09, "triangle", 0.06, 0.02);
      this.playTone(1319, 1976, 0.14, "square", 0.05, 0.09);
      this.playNoiseBurst(0.1, "bandpass", 2600, 700, 0.06, 0);
    }
    bossScurry() {
      this.playTone(1350, 620, 0.07, "triangle", 0.055, 0);
      this.playTone(720, 1480, 0.07, "triangle", 0.055, 0.07);
      this.playTone(1520, 700, 0.09, "triangle", 0.055, 0.14);
      this.playNoiseBurst(0.24, "bandpass", 900, 2400, 0.035, 0.03);
    }
    bossOpen() {
      this.playTone(987.77, 1318.5, 0.09, "square", 0.052, 0);
      this.playTone(1318.5, 1568, 0.16, "triangle", 0.048, 0.08);
    }
    bossBombThrow() {
      this.playTone(260, 760, 0.14, "triangle", 0.05, 0);
      this.playNoiseBurst(0.14, "bandpass", 500, 1800, 0.04, 0);
    }
    bossWave() {
      this.playTone(190, 46, 0.36, "sawtooth", 0.075, 0);
      this.playNoiseBurst(0.42, "lowpass", 700, 80, 0.07, 0);
      this.playTone(88, 40, 0.3, "square", 0.05, 0.05);
    }
    bossHurt() {
      this.playTone(200, 60, 0.24, "square", 0.09, 0);
      this.playTone(520, 180, 0.18, "sawtooth", 0.06, 0.03);
      this.playNoiseBurst(0.2, "lowpass", 900, 110, 0.07, 0);
      this.playTone(392, 293.66, 0.16, "triangle", 0.05, 0.2);
    }
    bossDefeated() {
      this.playNoiseBurst(0.9, "lowpass", 1600, 50, 0.12, 0);
      this.playTone(180, 36, 0.8, "sawtooth", 0.08, 0);
      this.playTone(90, 30, 0.6, "square", 0.06, 0.08);
      this.playTone(523.25, 659.25, 0.1, "triangle", 0.055, 0.42);
      this.playTone(783.99, 987.77, 0.1, "triangle", 0.055, 0.52);
      this.playTone(1046.5, 1318.5, 0.18, "square", 0.055, 0.62);
    }
    victoryPop(delay = 0, variant = 0) {
      if (this.muted) return;
      const pitch = 1 + (variant % 5) * 0.11;
      this.playNoiseBurst(0.3, "highpass", 3000 * pitch, 900, 0.045, delay);
      this.playNoiseBurst(0.35, "bandpass", 1400 * pitch, 420, 0.07, delay + 0.06);
      this.playTone(150 * pitch, 52, 0.28, "square", 0.05, delay + 0.06);
      this.playTone(780 * pitch, 2100 * pitch, 0.16, "sine", 0.032, delay);
      this.playNoiseBurst(0.07, "bandpass", 4200, 1600, 0.032, delay + 0.2);
      this.playNoiseBurst(0.06, "bandpass", 4800, 1900, 0.028, delay + 0.3);
      this.playNoiseBurst(0.06, "bandpass", 5200, 2100, 0.026, delay + 0.42);
    }
    victoryTone(freqStart, freqEnd, duration, type, gainPeak, delay) {
      if (this.muted) return;
      const audioCtx = this.ctx;
      if (!audioCtx || audioCtx.state !== "running") return;
      try {
        const now = audioCtx.currentTime + delay;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(Math.max(30, freqStart), now);
        if (freqEnd !== null && freqEnd !== undefined) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
        }
        gain.gain.setValueAtTime(1e-4, now);
        gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(1e-4, now + duration);
        osc.connect(gain);
        gain.connect(this.musicGain || audioCtx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
        const entry = { osc, gain };
        if (!this.victoryNodes) this.victoryNodes = [];
        this.victoryNodes.push(entry);
        osc.onended = () => {
          const list = this.victoryNodes;
          if (!list) return;
          const idx = list.indexOf(entry);
          if (idx >= 0) list.splice(idx, 1);
        };
      } catch {
      }
    }
    startVictoryShow() {
      this.stopVictoryShow();
      if (this.muted) return;
      this.ensureAudio();
      this.victoryNodes = [];
      const play = () => {
        // Victory fanfare in C major (about 3.6 s), then it loops every 4 s.
        const melody = [
          [523.25, 0, 0.14], [659.25, 0.16, 0.14], [783.99, 0.32, 0.14], [1046.5, 0.48, 0.3],
          [783.99, 0.84, 0.12], [1046.5, 0.98, 0.16], [1318.51, 1.16, 0.36],
          [1174.66, 1.6, 0.14], [1318.51, 1.76, 0.14], [1567.98, 1.92, 0.3],
          [1046.5, 2.3, 0.14], [1318.51, 2.46, 0.14], [1567.98, 2.62, 0.14], [2093, 2.78, 0.44]
        ];
        for (const [freq, at, dur] of melody) {
          this.victoryTone(freq, null, dur, "square", 0.05, 0.06 + at);
          this.victoryTone(freq / 2, null, dur, "triangle", 0.05, 0.06 + at);
        }
        const bass = [[130.81, 0, 0.42], [164.81, 0.84, 0.36], [174.61, 1.6, 0.36], [130.81, 2.76, 0.5]];
        for (const [freq, at, dur] of bass) this.victoryTone(freq, freq * 0.5, dur, "triangle", 0.07, 0.06 + at);
        // Firework pops over the fanfare.
        for (let i = 0; i < 6; i++) this.victoryPop(0.3 + i * 0.62, i);
      };
      play();
      this.victoryTimer = setInterval(play, 4000);
    }
    funnyDeathSound() {
      if (this.muted) return;
      const audioCtx = this.ctx;
      if (!audioCtx || audioCtx.state !== "running") return;
      // 1. Cartoon spring "boing" as the runner goes flying.
      this.playTone(170, 760, 0.12, "triangle", 0.08, 0);
      this.playTone(760, 120, 0.3, "sine", 0.07, 0.11);
      // 2. Slide whistle falls with the runner.
      this.playTone(1250, 120, 0.5, "triangle", 0.06, 0.14);
      this.playNoiseBurst(0.46, "bandpass", 1800, 320, 0.035, 0.14);
      // 3. Sad trombone: "wah, wah, wah, waaaah".
      const now = audioCtx.currentTime;
      const sad = [
        [349.23, 0.46, 0.19, 349.23],
        [329.63, 0.66, 0.19, 329.63],
        [311.13, 0.86, 0.19, 311.13],
        [293.66, 1.06, 0.44, 207.65]
      ];
      for (const [freq, at, dur, bend] of sad) {
        try {
          const osc = audioCtx.createOscillator();
          const wah = audioCtx.createBiquadFilter();
          const gain = audioCtx.createGain();
          osc.type = "sawtooth";
          const t0 = now + at;
          osc.frequency.setValueAtTime(freq * 0.92, t0);
          osc.frequency.linearRampToValueAtTime(freq, t0 + 0.045);
          if (bend !== freq) osc.frequency.exponentialRampToValueAtTime(bend, t0 + dur);
          wah.type = "lowpass";
          wah.frequency.setValueAtTime(1500, t0);
          wah.frequency.linearRampToValueAtTime(520, t0 + dur);
          wah.Q.value = 4.5;
          gain.gain.setValueAtTime(1e-4, t0);
          gain.gain.linearRampToValueAtTime(0.075, t0 + 0.025);
          gain.gain.setValueAtTime(0.075, t0 + dur * 0.8);
          gain.gain.exponentialRampToValueAtTime(1e-4, t0 + dur + 0.04);
          osc.connect(wah);
          wah.connect(gain);
          gain.connect(this.sfxGain || audioCtx.destination);
          osc.start(t0);
          osc.stop(t0 + dur + 0.05);
        } catch {
        }
      }
      // 4. Splat landing.
      this.playNoiseBurst(0.2, "lowpass", 560, 85, 0.075, 1.52);
      this.playTone(115, 40, 0.22, "square", 0.06, 1.52);
    }
`;
  add("boss-fx-audio-boss-and-victory", old, newText);
}

// ── 3. Start of Boss Run: localized popup + boss roar ─────────────────────────
{
  const old = one(
    '      } else if (id === "bossRun") {\n        this.boss = createBossState();\n        this.floatingPopups.push({ x: 190, y: 70, text: "MEGA BOSS! DASH THE CORE!", life: 2.2, color: "#fb923c" });\n      }',
    "startMiniGame boss popup"
  );
  const newText =
    '      } else if (id === "bossRun") {\n        this.boss = createBossState();\n        this.floatingPopups.push({ x: 190, y: 70, text: this.prhBossText().start, life: 2.2, color: "#fb923c" });\n        this.audio.bossRoar();\n      }';
  add("boss-fx-start-roar", old, newText);
}

// ── 4. Hit core: boss hit sound, localized labels, scurry sound ───────────────
{
  const old = one(
    '      this.audio.powerup();\n      const label = source === "stomp" ? "STOMP!" : source === "slam" ? "SLAM!" : "CORE HIT!";\n      this.floatingPopups.push({ x: b.x, y: gy - 150, text: label + " -1 (" + b.hp + "/" + b.maxHp + ")", life: 1.25, color: "#fde047" });',
    "hit core sound and label"
  );
  const newText =
    '      this.audio.bossHit();\n      const label = source === "stomp" ? this.prhBossText().stomp : source === "slam" ? this.prhBossText().slam : this.prhBossText().coreHit;\n      this.floatingPopups.push({ x: b.x, y: gy - 150, text: label + " -1 (" + b.hp + "/" + b.maxHp + ")", life: 1.25, color: "#fde047" });';
  add("boss-fx-hit-sound", old, newText);
}
{
  const old = one(
    "      b.scurryTimer = BOSS_SCURRY_TIME;\n      b.scurryBase = b.x;\n      b.scurryPhase = 0;\n      b.scurryDir = b.x <= rx + 170 ? 1 : -1;",
    "scurry start"
  );
  const newText =
    "      b.scurryTimer = BOSS_SCURRY_TIME;\n      b.scurryBase = b.x;\n      b.scurryPhase = 0;\n      b.scurryDir = b.x <= rx + 170 ? 1 : -1;\n      this.audio.bossScurry();";
  add("boss-fx-scurry-sound", old, newText);
}

// ── 5. Kill block: boss defeat sound, localized popup/summary, victory show ───
{
  const old = one(
    '        this.audio.powerup();\n        this.audio.stopMusicImmediately();\n        this.floatingPopups.push({ x: rx + 60, y: gy - 150, text: "BOSS DEFEATED! +5000 COINS", life: 3.2, color: "#facc15" });',
    "kill sound and popup"
  );
  const newText =
    '        this.audio.bossDefeated();\n        this.audio.stopMusicImmediately();\n        this.floatingPopups.push({ x: rx + 60, y: gy - 150, text: this.prhBossText().defeated, life: 3.2, color: "#facc15" });';
  add("boss-fx-kill-sound", old, newText);
}
{
  const old = one(
    '          badge: "BOSS RUN",\n          message: "BOSS DEFEATED! +5000 COINS",\n          tip: "DASH OR STOMP THE CORE. JUMP OVER BOMBS AND SHOCKWAVES.",',
    "victory summary text"
  );
  const newText =
    "          badge: this.prhBossText().badge,\n          message: this.prhBossText().defeated,\n          tip: this.prhBossText().tip,";
  add("boss-fx-victory-summary-l10n", old, newText);
}
{
  const old = one("        this.flushPendingPersistence(true);\n        pokiNotifyGameplayStop();\n        this.emitHud(true);\n        return true;", "victory show start");
  const newText =
    "        this.flushPendingPersistence(true);\n        pokiNotifyGameplayStop();\n        this.audio.startVictoryShow();\n        this.emitHud(true);\n        return true;";
  add("boss-fx-victory-music", old, newText);
}

// ── 6. Boss update: shield-open sound, bomb and wave sounds, localized popups ──
{
  const old = one("      b.invuln = Math.max(0, b.invuln - dt);\n      const mult = getBossSpeedMult(b);", "update invuln");
  const newText =
    "      const wasShielded = b.invuln > 0;\n      b.invuln = Math.max(0, b.invuln - dt);\n      if (wasShielded && b.invuln <= 0) this.audio.bossOpen();\n      const mult = getBossSpeedMult(b);";
  add("boss-fx-open-sound", old, newText);
}
{
  const old = one("        b.bombs.push({ x: b.x - 10, y: gy - 150, vy: -210, vx: (rx - b.x) / 1.15, tx: rx });", "bomb throw");
  add("boss-fx-bomb-throw-sound", old, old + "\n        this.audio.bossBombThrow();");
}
{
  const old = one(
    '          b.bombs.splice(i, 1);\n          this.floatingPopups.push({ x: bm.x, y: gy - 30, text: "BOOM!", life: 0.6, color: "#f97316" });',
    "bomb land"
  );
  const newText =
    '          b.bombs.splice(i, 1);\n          this.audio.explosion();\n          this.floatingPopups.push({ x: bm.x, y: gy - 30, text: this.prhBossText().boom, life: 0.6, color: "#f97316" });';
  add("boss-fx-bomb-land", old, newText);
}
{
  const old = one("        b.waves.push({ x: b.x - 40, speed: 200 + (b.maxHp - b.hp) * 10 });", "wave launch");
  add("boss-fx-wave-sound", old, old + "\n        this.audio.bossWave();");
}
{
  const old = one(
    '          this.floatingPopups.push({ x: b.x, y: gy - 168, text: "BACK TO THE CORE!", life: 1.0, color: "#fbbf24" });',
    "back to core popup"
  );
  const newText =
    '          this.floatingPopups.push({ x: b.x, y: gy - 168, text: this.prhBossText().backToCore, life: 1.0, color: "#fbbf24" });';
  add("boss-fx-back-to-core-l10n", old, newText);
}
{
  const old = one(
    '      if (this.invulnTimer <= 0 && this.shieldActive) {\n        this.shieldActive = false;\n        this.invulnTimer = 1.3;\n        b.invuln = 0.8;\n        this.floatingPopups.push({ x: b.x, y: this.groundY - 120, text: "SHIELD BLOCKED!", life: 1.1, color: "#7dd3fc" });',
    "shield block"
  );
  const newText =
    '      if (this.invulnTimer <= 0 && this.shieldActive) {\n        this.shieldActive = false;\n        this.invulnTimer = 1.3;\n        b.invuln = 0.8;\n        this.audio.shieldBreak();\n        this.floatingPopups.push({ x: b.x, y: this.groundY - 120, text: this.prhBossText().shieldBlocked, life: 1.1, color: "#7dd3fc" });';
  add("boss-fx-shield-block", old, newText);
}

// ── 7. Boss damage: 2 hearts per hit ──────────────────────────────────────────
{
  const old = one(
    "    prhBossHurt() {\n      if (this.invulnTimer > 0 || this.gameOver) return;\n      if (this.hearts > 1) {\n        this.hearts = Math.max(1, this.hearts - 1);\n        this.invulnTimer = 1.35;\n        this.hitFlashTimer = 0.24;\n        this.trauma = Math.min(1, this.trauma + 0.6);\n        this.audio.loseHeart();\n        this.floatingPopups.push({ x: this.getEffectiveRunnerX(), y: this.groundY - Math.round(this.jumpY) - 40, text: \"-1\", life: 1.0, color: \"#fb7185\" });",
    "prhBossHurt"
  );
  const newText =
    '    prhBossHurt() {\n      if (this.invulnTimer > 0 || this.gameOver) return;\n      const dmg = BOSS_DAMAGE;\n      if (this.hearts > dmg) {\n        this.hearts = Math.max(1, this.hearts - dmg);\n        this.invulnTimer = 1.35;\n        this.hitFlashTimer = 0.24;\n        this.trauma = Math.min(1, this.trauma + 0.6);\n        this.audio.bossHurt();\n        this.floatingPopups.push({ x: this.getEffectiveRunnerX(), y: this.groundY - Math.round(this.jumpY) - 40, text: this.prhBossText().hurt, life: 1.0, color: "#fb7185" });';
  add("boss-fx-damage", old, newText);
}

// ── 8. Normal Boss Run death: localized badge, message and tip ────────────────
{
  const old = one(
    "      this.deathSummary = {\n        badge: activeMgDef ? activeMgDef.name.toUpperCase() : report.badge,\n        message: this.activeMiniGame ? pickMiniGameDeathMessage(this.activeMiniGame) : report.message,\n        tip: report.tip,",
    "death summary boss text"
  );
  const newText =
    '      const bossRunDeath = this.activeMiniGame === "bossRun";\n      this.deathSummary = {\n        badge: bossRunDeath ? this.prhBossText().badge : activeMgDef ? activeMgDef.name.toUpperCase() : report.badge,\n        message: bossRunDeath ? this.prhBossDeathMessage() : this.activeMiniGame ? pickMiniGameDeathMessage(this.activeMiniGame) : report.message,\n        tip: bossRunDeath ? this.prhBossText().tip : report.tip,';
  add("boss-fx-death-l10n", old, newText);
}

// ── 9. Reset stops victory music when a run restarts ──────────────────────────
{
  const old = one("    resetGameState(clearDeathSummary = true) {\n      this.gameOver = false;\n      this.paused = false;\n      this.hasActiveRun = false;", "resetGameState head");
  const newText =
    "    resetGameState(clearDeathSummary = true) {\n      this.audio.stopVictoryShow();\n      this.gameOver = false;\n      this.paused = false;\n      this.hasActiveRun = false;";
  add("boss-fx-reset-stop-victory", old, newText);
}

// ── 10. HUD chip: localized boss word and shield hint ─────────────────────────
{
  const iconLine = one(
    SRC.split("\n").filter((l) => l.includes('children: "\\u{1F479} BOSS"'))[0] + "\n",
    "hud boss icon line"
  );
  const iconNeedle = 'children: "\\u{1F479} BOSS"';
  if (iconLine.split(iconNeedle).length - 1 !== 1) throw new Error("icon needle count");
  add("boss-fx-hud-icon-l10n", iconLine, iconLine.replace(iconNeedle, 'children: "\\u{1F479} " + (ui.bossHp || "BOSS")'));
}
{
  const hintLine = one(lines(/id: "hud-boss-hint"/)[0] + "\n", "hud boss hint line");
  const needle = ') : "\\u2026" })';
  if (hintLine.split(needle).length - 1 !== 1) throw new Error("hint needle count");
  add("boss-fx-hud-shield-hint", hintLine, hintLine.replace(needle, ') : (ui.hudBossShield || "\\u2026") })'));
}

// ── 11. UI_STRINGS: new Boss Run text in 5 languages ──────────────────────────
{
  const descLines = lines(/^      bossDesc: /);
  const twistLines = lines(/^      bossTwist: /);
  const hitLines = lines(/^      hudBossHit: /);
  const wonLines = lines(/^      hudBossWon: /);
  const deathLines = lines(/^      bossDeath: /);
  if ([descLines, twistLines, hitLines, wonLines, deathLines].some((a) => a.length !== 5)) {
    throw new Error("UI_STRINGS boss lines count: " + [descLines, twistLines, hitLines, wonLines, deathLines].map((a) => a.length).join(","));
  }
  LANGS.forEach((lang, i) => {
    const d = UI_NEW[lang];
    const oldDesc = one(descLines[i] + "\n" + twistLines[i] + "\n", "ui desc+twist " + lang);
    add(
      "boss-fx-ui-desc-" + lang,
      oldDesc,
      "      bossDesc: " + S(d.desc) + ",\n      bossTwist: " + S(d.twist) + ",\n"
    );
    const oldHit = one(hitLines[i] + "\n", "ui hudBossHit " + lang);
    add("boss-fx-ui-hit-" + lang, oldHit, oldHit + "      hudBossShield: " + S(d.shield) + ",\n");
    const oldWon = one(wonLines[i] + "\n", "ui hudBossWon " + lang);
    add("boss-fx-ui-won-" + lang, oldWon, oldWon + "      bossVictorySub: " + S(d.victorySub) + ",\n");
    const oldDeath = one(deathLines[i] + "\n", "ui bossDeath " + lang);
    add("boss-fx-ui-scoreword-" + lang, oldDeath, oldDeath + "      bossScoreWord: " + S(d.scoreWord) + ",\n");
  });
}

// ── 12. Catalog: updated English Boss Run entry ───────────────────────────────
{
  const start = SRC.indexOf('    {\n      id: "bossRun",\n');
  if (start < 0) throw new Error("missing catalog bossRun");
  const weatherAt = SRC.indexOf('      weatherSummary: "War-torn sky', start);
  if (weatherAt < 0) throw new Error("missing catalog weatherSummary");
  const end = SRC.indexOf("\n", weatherAt) + 1;
  const old = one(SRC.slice(start, end), "catalog bossRun block");
  let newText = old;
  const setProp = (block, prop, val) => {
    const re = new RegExp("^      " + prop + ": .*$", "m");
    const m = block.match(re);
    if (!m) throw new Error("catalog prop missing: " + prop);
    const line = "      " + prop + ": " + S(val) + (m[0].endsWith(",") ? "," : "");
    return block.replace(re, () => line);
  };
  const c = CATALOG_I18N.en;
  newText = setProp(newText, "description", c.description);
  newText = setProp(newText, "twist", c.twist);
  newText = setProp(newText, "hazardsSummary", c.hazardsSummary);
  newText = setProp(newText, "physicsSummary", c.physicsSummary);
  newText = setProp(newText, "weatherSummary", c.weatherSummary);
  add("boss-fx-catalog", old, newText);
}

// ── 13. Catalog localization table + helper ───────────────────────────────────
{
  const old = one("  function getLocalizedBiomeDetails(biomeId, lang) {\n    const base = BIOME_DETAILS[biomeId] || BIOME_DETAILS.desert;", "getLocalizedBiomeDetails head");
  add("boss-fx-catalog-l10n-table", old, catalogI18nSource() + old);
}

// ── 14. Menu uses the localized Boss Run text ─────────────────────────────────
{
  const old = one(
    "                            const detailMg = activeMgPageSlice.find((m) => m.id === inspectedMiniGame) || activeMgPageSlice[0] || MINI_GAMES_CATALOG.find((m) => m.id === inspectedMiniGame) || MINI_GAMES_CATALOG[0];\n",
    "detailMg"
  );
  const newText =
    "                            const detailMgBase = activeMgPageSlice.find((m) => m.id === inspectedMiniGame) || activeMgPageSlice[0] || MINI_GAMES_CATALOG.find((m) => m.id === inspectedMiniGame) || MINI_GAMES_CATALOG[0];\n                            const detailMg = getLocalizedMiniGame(detailMgBase, lang);\n";
  add("boss-fx-menu-detail-l10n", old, newText);
}
{
  const old = one("activeMgPageSlice.map((mg, localIdx) => {\n                                  const worldIdx = ", "cards map");
  const newText =
    "activeMgPageSlice.map((mgRaw, localIdx) => {\n                                  const mg = getLocalizedMiniGame(mgRaw, lang);\n                                  const worldIdx = ";
  add("boss-fx-menu-cards-l10n", old, newText);
}
{
  const old = one("MINI_GAMES_CATALOG.map((mg) => {\n                                  const isUnlocked = ", "stats map");
  const newText =
    "MINI_GAMES_CATALOG.map((mgRaw) => {\n                                  const mg = getLocalizedMiniGame(mgRaw, lang);\n                                  const isUnlocked = ";
  add("boss-fx-menu-stats-l10n", old, newText);
}
{
  const old = one("\n                                                  mg.name.toUpperCase()\n", "mp option name");
  const newText = "\n                                                  getLocalizedMiniGame(mg, lang).name.toUpperCase()\n";
  add("boss-fx-menu-mp-name-l10n", old, newText);
}
{
  const old = one(
    '                              return "\\u2014";\n                            };\n                            const getMiniGamePlays = (id) => {',
    "best label tail"
  );
  const newText =
    '                              if (id === "bossRun") return String(Math.max(0, hud.miniGameBestScores?.bossRun ?? 0)) + " " + (ui.bossScoreWord || "PTS");\n' +
    '                              return "\\u2014";\n                            };\n                            const getMiniGamePlays = (id) => {';
  add("boss-fx-menu-bestlabel", old, newText);
}
{
  const old = one('const bestSpecialText = mg.id === "infiniteRunner" ?', "bestSpecialText");
  const newText =
    'const bestSpecialText = mg.id === "bossRun" ? ((hud.miniGameBestScores?.[mg.id] ?? 0) + " " + (ui.bossScoreWord || "PTS")) : mg.id === "infiniteRunner" ?';
  add("boss-fx-menu-best-special", old, newText);
}

// ── 15. Victory overlay: localized text + fireworks ───────────────────────────
{
  const overlayStart = "                if (hud.deathSummary.bossVictory) {\n";
  const overlayEnd = "                const localizedDeath = formatLocalizedDeathDetails(\n";
  const a = SRC.indexOf(overlayStart);
  const b = SRC.indexOf(overlayEnd, a);
  if (a < 0 || b < 0) throw new Error("missing victory overlay block");
  const old = one(SRC.slice(a, b), "victory overlay block");
  const FW_BURSTS = [
    { left: "8%", top: "14%", c: "#fde047", d: "0s" },
    { left: "86%", top: "18%", c: "#f472b6", d: "0.45s" },
    { left: "14%", top: "64%", c: "#38bdf8", d: "0.9s" },
    { left: "88%", top: "60%", c: "#34d399", d: "1.35s" },
    { left: "28%", top: "7%", c: "#fb923c", d: "1.8s" },
    { left: "72%", top: "8%", c: "#c084fc", d: "0.22s" },
    { left: "50%", top: "86%", c: "#fde047", d: "1.12s" },
    { left: "5%", top: "40%", c: "#fb7185", d: "0.68s" },
    { left: "94%", top: "40%", c: "#fde68a", d: "1.58s" }
  ];
  const newText =
    overlayStart +
    `                  const rewardCoins = hud.deathSummary.coinsEarned ?? 5000;
                  const fwBursts = ${JSON.stringify(FW_BURSTS)};
                  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
                    "div",
                    {
                      id: "boss-victory-overlay",
                      role: "dialog",
                      "aria-modal": "true",
                      "aria-labelledby": "boss-victory-title",
                      className: "absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-3 sm:p-4 text-center z-40 overflow-y-auto",
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                          "div",
                          {
                            id: "boss-victory-fireworks",
                            "aria-hidden": "true",
                            children: fwBursts.map((b, bi) => /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                              "div",
                              {
                                className: "fw-burst",
                                style: { left: b.left, top: b.top, "--fw-c": b.c, "--fw-d": b.d },
                                children: Array.from({ length: 12 }, (_, k) => /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                                  "span",
                                  { style: { "--fw-a": (k * 30 + bi * 13) % 360 + "deg", "--fw-r": "-" + (44 + k % 3 * 22) + "px" } },
                                  k
                                ))
                              },
                              bi
                            ))
                          }
                        ),
                        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
                          "div",
                          {
                            id: "boss-victory-card",
                            dir: langMeta.dir,
                            style: { position: "relative", zIndex: 10 },
                            className: "pixel-panel death-card-animate w-full max-w-xs sm:max-w-sm border-2 border-amber-400 bg-slate-950 p-4 flex flex-col items-center gap-2.5",
                            children: [
                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "text-[10px] sm:text-xs font-black text-orange-300 pixel-text tracking-widest", children: ui.bossTitle || "BOSS RUN" }),
                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "text-sm sm:text-base text-yellow-300 pixel-text pixel-shadow tracking-[0.3em]", "aria-hidden": "true", children: "\\u2605 \\u2605 \\u2605" }),
                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                                "div",
                                {
                                  id: "boss-victory-title",
                                  className: "text-lg sm:text-2xl font-black text-amber-300 pixel-text pixel-shadow tracking-wider leading-tight",
                                  children: ui.hudBossWon || "BOSS DEFEATED!"
                                }
                              ),
                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                                "div",
                                {
                                  id: "boss-victory-sub",
                                  className: "text-[9px] sm:text-[10px] font-bold text-amber-200 pixel-text tracking-widest",
                                  children: ui.bossVictorySub || "THE MEGA BOSS IS DOWN!"
                                }
                              ),
                              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
                                "div",
                                {
                                  id: "boss-victory-reward",
                                  className: "pixel-box w-full bg-amber-950/80 border-2 border-amber-400 px-3 py-2 flex flex-col items-center gap-0.5",
                                  children: [
                                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { id: "boss-victory-coins", dir: "ltr", className: "text-2xl sm:text-3xl font-black text-yellow-300 pixel-text pixel-shadow tabular-nums whitespace-nowrap", children: "+" + rewardCoins }),
                                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "text-[9px] sm:text-[10px] font-bold text-amber-200 pixel-text tracking-widest", children: ui.coinsUpper || "COINS" })
                                  ]
                                }
                              ),
                              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
                                "div",
                                {
                                  className: "w-full flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2 pt-1",
                                  children: [
                                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                                      "button",
                                      {
                                        id: "btn-boss-victory-restart",
                                        type: "button",
                                        onClick: (e) => {
                                          e.currentTarget.blur();
                                          engineRef.current?.startMiniGame("bossRun");
                                          engineRef.current?.audio.powerup();
                                        },
                                        className: "game-btn flex-1 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-black border-2 border-emerald-200 cursor-pointer pixel-text whitespace-nowrap",
                                        children: ui.playAgain || "PLAY AGAIN"
                                      }
                                    ),
                                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                                      "button",
                                      {
                                        id: "btn-boss-victory-menu",
                                        type: "button",
                                        onClick: (e) => {
                                          e.currentTarget.blur();
                                          engineRef.current?.openMainMenu();
                                        },
                                        className: "game-btn flex-1 px-4 py-2 bg-sky-900 hover:bg-sky-800 text-sky-100 text-xs sm:text-sm font-black border-2 border-sky-400 cursor-pointer pixel-text whitespace-nowrap",
                                        children: ui.toMenu || "To Menu"
                                      }
                                    )
                                  ]
                                }
                              )
                            ]
                          }
                        )
                      ]
                    }
                  );
                }
`;
  add("boss-fx-victory-overlay", old, newText);
}

// ── validate + write ──────────────────────────────────────────────────────────
for (const p of P) {
  if (p.new.includes("$")) throw new Error("dollar sign in " + p.name);
  const n = SRC.split(p.old).length - 1;
  if (n !== 1) throw new Error("old anchor count " + n + " for " + p.name);
}
const out =
  "// Boss Run v3 patches (generated by build/.px/make_boss_fx.mjs from build/.generated/entry.js).\n" +
  "// Funny death sound, boss sound effects, victory music + fireworks, boss damage 2, localized text.\n" +
  "export const BOSS_FX_PATCHES = " + JSON.stringify(P, null, 2) + ";\n";
fs.writeFileSync(path.join(root, "build/boss_fx_patches.mjs"), out);
console.log("boss fx patches written:", P.length, "patches");
for (const p of P) console.log("  " + p.name + " (" + p.old.length + " -> " + p.new.length + ")");
