// ============================================================
// «Мафия» · ТРЕНИРОВКА С БОТАМИ — логика ботов (без интерфейса).
// Решение Оксаны 29.11.2026: игрок один, за столом боты; круги как в игре.
// Боты говорят фразами из mafiaTexts.js, спрашивают друг друга и игрока,
// отвечают по тому, что реально было в партии: честные — правду, мафия — врёт.
// Голосуют не наугад: против того, кто ведёт себя подозрительно.
// Движок — общий: api/_mafiaEngine.js. Проверка: scripts/test-mafia-train.mjs.
// ============================================================
import * as M from "../api/_mafiaEngine.js";
import { OPEN_MAFIA_PHRASES, SPEECHES, REASONS_SUPPORT, REASONS_ACCUSE, QUESTION_TOPICS, ABOUT_MARKS, topicsForCircle } from "./mafiaTexts.js";

export const BOTS = [
  { name: "Ana", g: "f" }, { name: "Luis", g: "m" }, { name: "Carmen", g: "f" },
  { name: "Diego", g: "m" }, { name: "Lucía", g: "f" }, { name: "Pablo", g: "m" },
];
export const ME = "me";

export const genderize = (t, gen) => String(t).replace(/\{([^|{}]*)\|([^|{}]*)\}/g, (_, m, f) => gen === "f" ? f : gen === "m" ? m : `${m}/${f}`);
const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];

// Вопросы тренировки: без «…» в самом вопросе (имя третьего игрока не подставляем)
export const TRAIN_TOPICS = QUESTION_TOPICS.map((t) => ({ ...t, questions: t.questions.filter((q) => !q.es.includes("…")) }));
const ALL_Q = {};
TRAIN_TOPICS.forEach((t) => t.questions.forEach((q) => { ALL_Q[q.id] = { ...q, topic: t.id }; }));
export const findQ = (id) => ALL_Q[id] || null;

// ---------- новая тренировка ----------
export function newTraining({ size = 5, role = "civil", gender = null, name = "Tú" }, rng = Math.random) {
  const bots = BOTS.slice(0, size - 1).map((b, i) => ({ id: `b${i}`, name: b.name, g: b.g }));
  const players = [{ id: ME, name }, ...bots.map((b) => ({ id: b.id, name: b.name }))];
  const g = M.newGame("TRAIN", "train");
  M.startGame(g, players, rng);
  const T = {
    g, rng, role, gender,
    gen: { [ME]: gender, ...Object.fromEntries(bots.map((b) => [b.id, b.g])) },
    names: Object.fromEntries(players.map((p) => [p.id, p.name])),
    bots: bots.map((b) => b.id),
    sus: {},          // sus[bot][pid] — насколько бот подозревает игрока
    accused: {},      // accused[a][b] = сколько раз a обвинял b
    lies: [],         // журнал лжи мафии — для разбора в конце
    feed: [],         // лента текущего круга
    answered: [],     // кого уже спрашивали в этом круге
    myGuesses: [],
  };
  T.bots.forEach((b) => { T.sus[b] = {}; players.forEach((p) => { if (p.id !== b) T.sus[b][p.id] = rng() * 0.4; }); });
  return T;
}

// Ранжир: роли по движку, игроку — выбранная роль
export function dealRoles(T) {
  const g = T.g;
  M.deal(g, T.rng);
  const mine = g.roles[ME];
  const other = Object.keys(g.roles).find((p) => g.roles[p] === T.role);
  if (mine !== T.role && other) {
    g.roles[other] = mine; g.roles[ME] = T.role;
    // очередь выстрела двух мафий: игрок занимает место бота
    if (g.mafiaOrder) g.mafiaOrder = g.mafiaOrder.map((x) => (x === other ? ME : x === ME ? other : x));
  }
}
// напарники-мафии (на 7 их двое; мафия знает напарницу)
const mates = (T, b) => (roleOf(T, b) === "mafia" ? M.mafiaIds(T.g).filter((x) => x !== b) : []);

const nm = (T, pid) => T.names[pid];
const isGhost = (T, pid) => T.g.ghosts.includes(pid);
const roleOf = (T, pid) => T.g.roles[pid];
const fill = (T, text, names, speaker) => {
  let i = 0;
  const out = String(text).replace(/…/g, () => (names[i++] !== undefined ? names[i - 1] : "…"))
    .replace(/([^…\s]) ([.,:])/g, "$1$2"); // «es Ana .» → «es Ana.»; у «…» пробел остаётся
  return genderize(out, T.gen[speaker]);
};
export const ruFill = (ru, names) => { let i = 0; return String(ru || "").replace(/…/g, () => (names[i++] !== undefined ? names[i - 1] : "…")); };

// ---------- что бот знает о себе (по истории партии) ----------
function facts(T, pid) {
  const g = T.g, h = g.history;
  const shotEver = h.some((x) => x.shot === pid);
  const savedEver = h.some((x) => x.shot === pid && x.protect === pid);
  const detSusp = h.some((x) => x.susp === pid && x.dP[pid]);
  const last = h[h.length - 1];
  return { B: g.B[pid] || 0, P: g.P[pid] || 0, shotEver, savedEver, detSusp, lastVote: last && last.votes ? last.votes[pid] : null };
}
// самый подозрительный для бота (живые, не он сам)
function topSuspect(T, b) {
  const live = M.alive(T.g).filter((x) => x !== b);
  if (!live.length) return { pid: null, score: 0 };
  let best = live[0];
  live.forEach((x) => { if ((T.sus[b][x] || 0) > (T.sus[b][best] || 0)) best = x; });
  return { pid: best, score: T.sus[b][best] || 0 };
}
// мафия выбирает козла отпущения: того, кого больше всех подозревают честные, иначе — кто обвинял её
function scapegoat(T, maf) {
  const live = M.alive(T.g).filter((x) => x !== maf && !mates(T, maf).includes(x));
  let best = live[0], bestS = -1;
  live.forEach((x) => {
    const s = T.bots.filter((b) => b !== maf && !isGhost(T, b)).reduce((a, b) => a + (T.sus[b][x] || 0), 0)
      + 1.5 * ((T.accused[x] || {})[maf] || 0);
    if (s > bestS) { bestS = s; best = x; }
  });
  return best;
}
const THR = 1.2;

// ---------- реакции на сказанное ----------
function onAccuse(T, who, target) {
  T.accused[who] = T.accused[who] || {};
  T.accused[who][target] = (T.accused[who][target] || 0) + 1;
  T.bots.forEach((b) => {
    if (b === who) return;
    if (b === target) { if (roleOf(T, b) !== "mafia") T.sus[b][who] += 2; return; }
    T.sus[b][target] = (T.sus[b][target] || 0) + 0.8;
    T.sus[b][who] = (T.sus[b][who] || 0) + 0.3; // кто обвиняет — тоже на виду
  });
}
function onSupport(T, who, target) {
  T.supported = T.supported || {};
  T.supported[who] = T.supported[who] || {};
  T.supported[who][target] = (T.supported[who][target] || 0) + 1;
  T.bots.forEach((b) => { if (b !== who && b !== target && T.sus[b][target] !== undefined) T.sus[b][target] = Math.max(0, T.sus[b][target] - 0.4); });
}
// «Я знаю, кто мафия: X» — если X сам честный бот, он точно знает, что это ложь
function onKnowClaim(T, who, target) {
  T.bots.forEach((b) => {
    if (b === who) return;
    if (b === target && roleOf(T, b) !== "mafia") T.sus[b][who] += 3;
    else if (T.sus[b][target] !== undefined) T.sus[b][target] += 0.6;
  });
}

// ---------- выступление бота ----------
// Визитки ботов (Оксана 29.11): у каждого бота за столом своя, без повторов —
// игрок, читая их, тренирует своё представление. Шаблоны V1–V8: имя, откуда, чем занимается, что любит.
// {муж.|жен.} — по роду бота. N — имя.
const BOT_VISIT = [
  ["Hola, me llamo N. Soy de Sevilla y vivo en Madrid. Soy {camarero|camarera} y me gusta bailar.", "Привет, меня зовут N. Я из Севильи, живу в Мадриде. {Работаю официантом|Работаю официанткой}, люблю танцевать."],
  ["Soy N. Soy de Valencia. En mi ciudad hay playa y paella. Me gusta nadar.", "Я N. Я из Валенсии. В моём городе есть пляж и паэлья. Люблю плавать."],
  ["Me llamo N. Soy {médico|médica} y trabajo en un hospital. Me gusta el cine, pero no me gusta perder.", "Меня зовут N. Я врач, работаю в больнице. Люблю кино, но не люблю проигрывать."],
  ["Hola a todos. Soy N. Soy {nuevo|nueva} en el club y estoy {contento|contenta} de jugar.", "Всем привет. Я N. {Я новенький|Я новенькая} в клубе и {рад|рада} играть."],
  ["Soy N. Soy de Bilbao. Estoy aquí porque quiero hablar español con amigos.", "Я N. Я из Бильбао. Я здесь, потому что хочу говорить по-испански с друзьями."],
  ["Me llamo N. Soy {profesor|profesora} de música. Me gusta cantar, pero hoy estoy un poco {cansado|cansada}.", "Меня зовут N. Я преподаю музыку. Люблю петь, но сегодня {немного устал|немного устала}."],
  ["Soy N. No soy {famoso|famosa}, pero tengo un secreto.", "Я N. {Я не знаменит|Я не знаменита}, но у меня есть секрет."],
  ["Hola, soy N. Soy de Granada. En mi ciudad hay montañas y mucha historia.", "Привет, я N. Я из Гранады. В моём городе есть горы и много истории."],
  ["Me llamo N. Soy estudiante y vivo con mi familia. Me gusta leer libros de detectives.", "Меня зовут N. {Я студент|Я студентка}, живу с семьёй. Люблю читать детективы."],
  ["Soy N. Soy {cocinero|cocinera}. Me gusta comer bien y hablar mucho.", "Я N. Я повар. Люблю вкусно поесть и много говорить."],
  ["Me llamo N. Soy de Barcelona y trabajo en una oficina. Los fines de semana estoy en la playa.", "Меня зовут N. Я из Барселоны, работаю в офисе. По выходным я на пляже."],
  ["Hola, me llamo N. Soy {abogado|abogada}. Siempre digo la verdad... ¿o no?", "Привет, меня зовут N. Я адвокат. Я всегда говорю правду… или нет?"],
  ["Soy N. Soy de Salamanca. En mi ciudad hay una universidad muy antigua. Me gusta jugar al ajedrez.", "Я N. Я из Саламанки. В моём городе есть очень старый университет. Люблю играть в шахматы."],
  ["Me llamo N. Soy taxista y conozco todas las calles de Madrid.", "Меня зовут N. {Я таксист|Я таксистка}, знаю все улицы Мадрида."],
];
function botVisit(T, b) {
  T.visitUsed = T.visitUsed || [];
  let free = BOT_VISIT.map((_, i) => i).filter((i) => !T.visitUsed.includes(i));
  if (!free.length) { T.visitUsed = []; free = BOT_VISIT.map((_, i) => i); }
  const i = pick(free, T.rng); T.visitUsed.push(i);
  const n = nm(T, b), gen = T.gen[b];
  return { es: genderize(BOT_VISIT[i][0].replace("N", n), gen), ru: genderize(BOT_VISIT[i][1].replace("N", n), gen) };
}
export function botSpeech(T, b) {
  const g = T.g, rng = T.rng, role = roleOf(T, b);
  if (g.circle === 1) return botVisit(T, b);
  if (isGhost(T, b) && role === "mafia") {
    // пойманная мафия говорит открыто (Оксана 02.12): злится, призывает голосовать за честного
    const live = M.alive(g).filter((x) => roleOf(T, x) !== "mafia");
    const ph = pick(OPEN_MAFIA_PHRASES, rng);
    const names = ph.es.includes("…") && live.length ? [nm(T, pick(live, rng))] : [];
    return { es: fill(T, ph.es, names, b), ru: ruFill(ph.ru, names) };
  }
  if (isGhost(T, b)) {
    const t = topSuspect(T, b);
    if (t.pid && t.score >= THR) { onAccuse(T, b, t.pid); return { es: `Desde fuera veo mejor. Creo que ${nm(T, t.pid)} es de la mafia.`, ru: `Со стороны мне виднее. Думаю, ${nm(T, t.pid)} — мафия.` }; }
    return { es: "Ahora soy un fantasma, pero todavía puedo hablar.", ru: "Теперь я фантом, но ещё могу говорить." };
  }
  if (g.circle === 2) {
    const ph = pick(SPEECHES[role][2], rng);
    return { es: fill(T, ph.es, [], b), ru: ph.ru };
  }
  // круг 3+: обвинить / поддержать / защитить себя
  const me = facts(T, b);
  let target = null, accuse = false;
  if (role === "mafia") {
    target = scapegoat(T, b); accuse = rng() < 0.75;
    if (!accuse) { const live = M.alive(g).filter((x) => x !== b && x !== target); target = live.length ? pick(live, rng) : target; }
  } else {
    const t = topSuspect(T, b);
    if (t.pid && t.score >= THR) { target = t.pid; accuse = true; }
    else if (me.P > 0 && rng() < 0.6) {
      const k = ABOUT_MARKS.find((x) => x.id === "K3");
      return { es: fill(T, k.es, [], b), ru: k.ru };
    } else { const live = M.alive(g).filter((x) => x !== b); target = pick(live, rng); accuse = false; }
  }
  if (accuse) {
    onAccuse(T, b, target);
    if (role === "mafia") T.lies.push({ who: b, text: `обвинил(а) ${nm(T, target)}, хотя мафия — он(а) сам(а)` });
    const r = reasonFor(T, b, target, true);
    return { es: `Creo que ${nm(T, target)} es de la mafia, porque ${r.es}`, ru: `Думаю, ${nm(T, target)} — мафия, потому что ${r.ru}` };
  }
  onSupport(T, b, target);
  const r = reasonFor(T, b, target, false);
  return { es: `Creo que ${nm(T, target)} no es de la mafia, porque ${r.es}`, ru: `Думаю, ${nm(T, target)} не мафия, потому что ${r.ru}` };
}

// Причина в выступлении бота опирается на то, что было видно за столом (Оксана, 29.11):
// кто кого обвинял и защищал, кто сколько говорил, кто не ответил. Кто за кого голосовал — тайна,
// поэтому «всегда голосует против меня» / «голосует со мной» боты не говорят никогда.
function reasonFor(T, b, target, accuse) {
  const R = (id) => [...REASONS_SUPPORT, ...REASONS_ACCUSE].find((x) => x.id === id);
  const feed = T.feed || [];
  const said = (pid) => feed.filter((x) => x.who === pid && x.kind !== "ask").length;
  const live = M.alive(T.g);
  const avg = live.reduce((a, p) => a + said(p), 0) / Math.max(1, live.length);
  const accusedMe = ((T.accused[target] || {})[b] || 0) > 0;
  const defendedMe = (((T.supported || {})[target] || {})[b] || 0) > 0;
  const askedTarget = feed.filter((x) => x.kind === "ask" && x.to === target).length;
  const answeredTarget = feed.filter((x) => x.kind === "answer" && x.who === target).length;
  const accT = Object.keys(T.accused[target] || {}), supT = Object.keys((T.supported || {})[target] || {});
  const changed = accT.some((x) => supT.includes(x));
  const defendsOften = supT.find((x) => ((T.supported[target] || {})[x] || 0) >= 2);
  const opts = [];
  if (accuse) {
    if (accusedMe) opts.push(R("R9"));
    if (askedTarget > answeredTarget) opts.push(R("R6"));
    if (changed) opts.push(R("R11"));
    if (defendsOften) { const r = R("R12"); opts.push({ ...r, es: r.es.replace("…", nm(T, defendsOften)), ru: r.ru.replace("…", nm(T, defendsOften)) }); }
    if (said(target) > avg * 1.3 + 1) opts.push(R("R7"));
    if (!opts.length) opts.push(said(target) > avg ? R("R7") : R("R8"));
  } else {
    if (defendedMe) opts.push(R("R4"));
    opts.push(R("R1"), R("R2"), R("R3"));
  }
  return pick(opts, T.rng);
}

// ---------- вопросы ----------
export function askTargetsFor(T, asker) {
  const others = T.g.players.map((p) => p.id).filter((x) => x !== asker);
  const fresh = others.filter((x) => !T.answered.includes(x));
  return fresh.length ? fresh : others;
}
export function questionsFor(T, target) {
  const base = isGhost(T, target) ? TRAIN_TOPICS.filter((t) => t.id === "fantasma") : TRAIN_TOPICS.filter((t) => t.id !== "fantasma");
  return topicsForCircle(base, T.g.circle);
}
export function botAsk(T, b) {
  const target = pick(askTargetsFor(T, b), T.rng);
  const topics = questionsFor(T, target);
  const q = pick(pick(topics, T.rng).questions, T.rng);
  return { to: target, qid: q.id };
}

// Ответ бота: { side: "si"|"no", es, lie }
export function botAnswer(T, b, qid, asker) {
  const q = findQ(qid), role = roleOf(T, b), maf = role === "mafia", rng = T.rng;
  const f = facts(T, b), A = nm(T, asker);
  const say = (side, i = 0, names = [], lie = false) => {
    const arr = side === "si" ? q.si : q.no;
    const text = fill(T, arr[Math.min(i, arr.length - 1)], names, b);
    if (lie) T.lies.push({ who: b, text: `на «${q.es}» ответил(а): «${text}»` });
    return { side, es: text, lie };
  };
  const ts = topSuspect(T, b);
  switch (qid) {
    case "rol1": return maf ? say("no", 0, [], true) : say("no", rng() < 0.5 ? 0 : 1);
    case "rol2": return maf ? say("no", 0, [], true) : role === "civil" ? say("no", 0) : say("si", rng() < 0.5 ? 0 : 1);
    case "rol3": return maf ? say("si", 0, [], true) : role === "civil" && rng() < 0.5 ? say("si", 0) : say("no", 1);
    case "rol4": return say(rng() < 0.5 ? "si" : "no", 0);
    case "rol5": {
      if (maf) { const s = scapegoat(T, b); onKnowClaim(T, b, s); return say("si", 0, [nm(T, s)], true); }
      if (ts.pid && ts.score >= THR + 0.8) { onKnowClaim(T, b, ts.pid); return say("si", 0, [nm(T, ts.pid)]); }
      return say("no", 0);
    }
    case "mar1": {
      if (f.B + f.P === 0) return say("no", 0);
      if (maf) return say("no", 0, [], true);
      return f.P > 0 ? say("si", 0) : say("si", 1);
    }
    case "mar2": return f.savedEver ? say("si", 1) : f.B > 0 ? say("si", 0) : say("no", 0);
    case "mar3": return f.savedEver ? say("si", 0) : say("no", 1);
    case "mar4": return f.B >= 1 && f.B + f.P >= 2 ? (maf ? say("no", 0, [], true) : say("si", 0)) : say("no", 0);
    case "mar5": return f.detSusp ? (maf ? say("no", 0, [], true) : say("si", 0)) : say("no", 0);
    case "vot1": {
      const willVote = maf ? scapegoat(T, b) : ts.pid;
      if (willVote === asker) return maf ? say("no", 0, [], true) : say("si", 0);
      return say("no", 0);
    }
    case "vot2": {
      if (!f.lastVote) return say("no", 0);
      if (f.lastVote === asker) return maf ? say("no", 0, [], true) : say("si", 0);
      return say("no", 0);
    }
    case "vot4": {
      if (maf) return say("si", 0, [nm(T, scapegoat(T, b))]);
      return ts.pid && ts.score >= THR ? say("si", 0, [nm(T, ts.pid)]) : say("no", 0);
    }
    case "mar6": {
      const shotAsker = T.g.history.some((x) => x.shot === asker);
      return maf && shotAsker ? say("no", 0, [], true) : say("no", rng() < 0.5 ? 0 : 1);
    }
    case "vot6": {
      if (f.lastVote === asker) return maf ? say("no", 0, [], true) : say("si", 0);
      return say("no", 0);
    }
    case "vot5": return say(rng() < 0.3 ? "si" : "no", 0);
    case "opi3": return maf || (T.sus[b][asker] || 0) < THR ? say("si", 0) : say("no", 0);
    case "opi4": {
      if (maf) { const s = scapegoat(T, b); onAccuse(T, b, s); return say("si", 0, [nm(T, s)], true); }
      return ts.pid && ts.score >= THR ? say("si", 0, [nm(T, ts.pid)]) : say("no", 0);
    }
    case "opi5": {
      const did = ((T.accused[b] || {})[asker] || 0) > 0;
      if (did) return maf ? say("no", 0, [], true) : say("si", 0);
      return say("no", 0);
    }
    case "est1": return f.B + f.P >= 2 ? (maf ? say("si", 0, [], true) : say("no", 0)) : say("si", 0);
    case "est2": return say(rng() < 0.8 ? "si" : "no", 0);
    case "est3": return maf ? say("no", 0, [], true) : role === "civil" ? say("no", 0) : say("si", 0);
    case "est4": return say(rng() < 0.2 ? "si" : "no", 0);
    case "est5": return say(rng() < 0.5 ? "si" : "no", 0);
    case "fan1": return say("no", 0);
    case "fan2": return ts.pid && ts.score >= THR ? say("si", 0, [nm(T, ts.pid), "habla demasiado"]) : say("no", 0);
    case "fan3": return f.savedEver ? say("si", 0) : say("no", 0);
    case "fan4": {
      const acc = Object.keys(T.accused).find((a) => Object.values(T.accused[a]).some((n) => n >= 2) && !isGhost(T, a));
      if (acc) { const tgt = Object.keys(T.accused[acc]).find((x) => T.accused[acc][x] >= 2); return { side: "si", es: `Sí: ${nm(T, acc)} acusa a ${nm(T, tgt)} todo el tiempo.`, lie: false }; }
      return say("no", 0);
    }
    case "fan5": return say("si", 0);
    default: return say("no", 0);
  }
}

// Ответ игрока ботy: обновляет подозрения (если ответ говорит «знаю мафию» и т.п. — не разбираем, только факт ответа)
export function playerAnswered(T, qid, side) {
  // честные боты чуть меньше подозревают того, кто отвечает «No» на «¿Eres de la mafia?» спокойно — без эффекта
  return { qid, side };
}
// Выступление игрока: обвинение / поддержка влияет на ботов
export function playerAccuse(T, target) { onAccuse(T, ME, target); }
export function playerSupport(T, target) { onSupport(T, ME, target); }

// ---------- действие: ходы ботов ----------
// Две мафии (Оксана 02.12): обе предлагают цель, решает та, чья очередь.
// Предложение бота-мафии на это действие (игрок-мафия видит его до своего решения).
export function botProposal(T, b) {
  const g = T.g, key = `${g.actionNo}:${b}`;
  T.prop = T.prop || {};
  if (!T.prop[key]) {
    const st = M.secretTargets(g, b);
    const acc = Object.keys(T.accused).filter((a) => (T.accused[a][b] || 0) > 0 && st.includes(a));
    T.prop[key] = acc.length && T.rng() < 0.6 ? pick(acc, T.rng) : pick(st, T.rng);
  }
  return T.prop[key];
}
export function botActs(T, myPick = null) {
  const g = T.g, rng = T.rng, inputs = {};
  M.alive(g).forEach((b) => {
    if (b === ME) return;
    const role = roleOf(T, b);
    const vt = M.voteTargets(g, b), st = M.secretTargets(g, b);
    let vote = null, target = null;
    if (M.voteOpen(g)) {
      if (role === "mafia") vote = scapegoat(T, b);
      else { const t = topSuspect(T, b); vote = t.pid; }
      if (!vt.includes(vote)) vote = pick(vt, rng);
    }
    if (role === "mafia") {
      target = botProposal(T, b);
      // решает бот, а напарница предложила другое — берёт её цель в половине случаев
      const mate = mates(T, b).find((x) => !isGhost(T, x));
      if (mate && M.mafiaShooter(g) === b) {
        const mp = mate === ME ? myPick : botProposal(T, mate);
        if (mp && st.includes(mp) && rng() < 0.5) target = mp;
      }
    } else if (role === "doctor") {
      target = f0(T, b).B > 0 && st.includes(b) && rng() < 0.5 ? b : pick(st, rng);
    } else {
      const t = topSuspect(T, b); target = st.includes(t.pid) && t.score >= THR * 0.5 ? t.pid : pick(st, rng);
    }
    const c = M.checkAct(g, b, { vote, target });
    if (c.ok) inputs[`act:${g.actionNo}:${b}`] = c.value;
  });
  return inputs;
}
const f0 = facts;
export function botRevotes(T) {
  const g = T.g, inputs = {};
  M.alive(g).forEach((b) => {
    if (b === ME) return;
    const cands = g.revote.candidates.filter((c) => c !== b);
    if (!cands.length) return;
    let best = cands[0];
    const maf = roleOf(T, b) === "mafia";
    if (maf) best = cands.find((c) => roleOf(T, c) !== "mafia") || cands[0];
    else cands.forEach((c) => { if ((T.sus[b][c] || 0) > (T.sus[b][best] || 0)) best = c; });
    const c = M.checkRevote(g, b, best);
    if (c.ok) inputs[`rv:${g.actionNo}:${b}`] = c.value;
  });
  return inputs;
}

// после итога: боты, в которых стреляли, не знают кто; честные чуть сильнее подозревают тех, на ком метки голосования
export function afterResult(T) {
  const last = T.g.history[T.g.history.length - 1];
  if (!last) return;
  if (last.cityChoice) T.bots.forEach((b) => { if (b !== last.cityChoice && T.sus[b][last.cityChoice] !== undefined) T.sus[b][last.cityChoice] += 0.3; });
  // В тренировке всё видно на картах (Оксана 01.12): в кого стреляла мафия — тот не мафия, честные боты его больше не подозревают
  if (last.shot) T.bots.forEach((b) => { if (b !== last.shot && roleOf(T, b) !== "mafia" && T.sus[b][last.shot] !== undefined) T.sus[b][last.shot] = -5; });
  // поймана мафия (две мафии): честные боты присматриваются к тем, кого она защищала
  (last.caught || []).forEach((m) => {
    const sup = Object.keys(((T.supported || {})[m]) || {});
    T.bots.forEach((b) => { if (roleOf(T, b) === "mafia") return; sup.forEach((x) => { if (x !== b && T.sus[b][x] !== undefined) T.sus[b][x] += 1; }); });
  });
}
