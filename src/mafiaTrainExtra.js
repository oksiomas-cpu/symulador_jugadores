// ============================================================
// «Мафия» · ТРЕНИРОВКА: то, что перенесено из детской игры Taller «Mafia en clase» (Оксана 01–02.12.2026).
// Только тренировка с ботами (?mafia=train), живая игра клуба не меняется.
//  1. Доктор защищает по кругу: каждого по разу; себя — в любой момент круга, кроме самого первого действия;
//     себя не подряд; без просьбы никого подряд; по просьбе — вне очереди и даже подряд, раз за круг (Оксана 05.12).
//  2. Карты на стол (с третьего круга): открыть карту (мафия может соврать), «Sé quién es la mafia»,
//     «Creo que… es el doctor», «Doctor, protégeme».
//  3. Crónica de la noche: после действия рассказ о том, что было на картах, с пропусками ser / estar / hay.
//  4. Ser или estar с прилагательными, у которых меняется смысл (listo, malo, aburrido, despierto).
//  5. Рамки довода: игрок сам выбирает человека, улику и форму (pero / además / así que → porque → aunque + subjuntivo).
//  6. Пауза: тренировка сохраняется в начале каждого круга и продолжается в другой день.
// Логика без интерфейса (проверка: scripts/test-mafia-train.mjs); интерфейс — src/MafiaTrainExtra.jsx.
// ============================================================
import * as M from "./mafiaTrainEngine.js";

const ME = "me";
const pick = (a, rng) => a[Math.floor(rng() * a.length)];

// ---------- 1. доктор по кругу ----------
export function docTargets(T, pid) {
  // Оксана 05.12: без просьбы — по кругу и не подряд; по просьбе (не себе) — вне очереди и даже подряд, раз за круг
  const g = T.g, live = M.alive(g), cyc = (T.cycle || []).filter((x) => live.includes(x));
  const base = live.filter((x) => !(x === pid && g.actionNo <= 1));
  const req = (T.req || []).filter((q) => q.c >= g.circle - 1 && live.includes(q.who) && q.who !== pid).map((q) => q.who);
  const byReq = (x) => req.includes(x) && (!cyc.includes(x) || !T.joker);
  const c = base.filter((x) => (!cyc.includes(x) && x !== g.lastProtect) || byReq(x));
  if (c.length) return c;
  const nb = base.filter((x) => x !== g.lastProtect);
  return nb.length ? nb : base;
}
// после действия: отметить защищённого; круг замкнулся — начать новый
export function afterAction(T) {
  const g = T.g, h = g.history[g.history.length - 1];
  T.cycle = T.cycle || [];
  if (h && h.protect) { if (T.cycle.includes(h.protect)) T.joker = true; else T.cycle.push(h.protect); }
  const live = M.alive(g);
  if (live.every((x) => T.cycle.includes(x))) { T.cycle = []; T.joker = false; }
  T.req = (T.req || []).filter((q) => q.c >= g.circle);
}
// бот-доктор выбирает по тем же правилам
export function fixBotDoctor(T, inputs) {
  const g = T.g, doc = Object.keys(g.roles).find((p) => g.roles[p] === "doctor");
  if (!doc || doc === ME || !M.alive(g).includes(doc)) return inputs;
  const key = `act:${g.actionNo}:${doc}`;
  if (!inputs[key]) return inputs;
  const c = docTargets(T, doc), rng = T.rng;
  const req = (T.req || []).map((q) => q.who).filter((x) => c.includes(x));
  const claimedDet = (T.claims || []).filter((x) => x.role === "detective" && c.includes(x.who)).map((x) => x.who);
  let t;
  if (req.length && rng() < 0.7) t = pick(req, rng);
  else if (claimedDet.length && rng() < 0.5) t = pick(claimedDet, rng);
  else if (c.includes(doc) && (g.B[doc] || 0) > 0 && rng() < 0.5) t = doc;
  else t = pick(c, rng);
  inputs[key] = { ...inputs[key], target: t };
  return inputs;
}

// ---------- 2. карты на стол ----------
const ROLE_PH = { doctor: ["el doctor", "la doctora"], detective: ["el detective", "la detective"], civil: ["ciudadano", "ciudadana"] };
export const rolePh = (r, gen) => (ROLE_PH[r] || ["de la mafia", "de la mafia"])[gen === "f" ? 1 : 0];
export const ROLE_RU = { doctor: "доктор", detective: "детектив", civil: "мирный", mafia: "мафия" };
// фразы игрока с третьего круга
export function openPhrases(T) {
  const gen = T.gen[ME], f = gen === "f";
  return [
    { id: "op-doc", claim: "doctor", es: `Abro mi carta: soy ${rolePh("doctor", gen)}. Detective, te protejo yo.`, ru: "Открываю карту: я доктор. Детектив, я тебя защищу." },
    { id: "op-det", claim: "detective", es: `Abro mi carta: soy ${rolePh("detective", gen)}. Doctor, protégeme, por favor.`, ru: "Открываю карту: я детектив. Доктор, защити меня, пожалуйста." },
    { id: "op-civ", claim: "civil", es: `Abro mi carta: soy ${rolePh("civil", gen)}. No tengo nada que esconder.`, ru: "Открываю карту: я мирн" + (f ? "ая" : "ый") + ". Мне нечего скрывать." },
    { id: "op-req", req: true, es: "Doctor, protégeme esta noche, por favor: la mafia me va a disparar.", ru: "Доктор, защити меня сегодня, пожалуйста: мафия будет в меня стрелять." },
  ];
}
export function sayOpen(T, p) {
  const g = T.g;
  if (p.req) { T.req = T.req || []; T.req.push({ who: ME, c: g.circle }); return; }
  if (p.claim) { T.claims = T.claims || []; T.claims.push({ who: ME, role: p.claim, real: g.roles[ME] === p.claim }); }
}
export const knowPhrase = (T, x) => ({ es: `¡Sé quién es la mafia! Es ${T.names[x]}: lo dicen las cartas.`, ru: `Я знаю, кто мафия! Это ${T.names[x]}: так говорят карты.` });
export const guessPhrase = (T, x, r) => ({ es: `Creo que ${T.names[x]} es ${rolePh(r, T.gen[x])}.`, ru: `Думаю, ${T.names[x]} — ${ROLE_RU[r]}.` });
// реплики ботов с третьего круга: открыть карту, ответ на ложь мафии, просьба о защите
export function botOpen(T, b) {
  const g = T.g, rng = T.rng, role = g.roles[b], gen = T.gen[b], out = [];
  if (g.circle < 3 || g.ghosts.includes(b)) return out;
  T.claims = T.claims || []; T.req = T.req || [];
  const claimed = T.claims.some((c) => c.who === b);
  if (!claimed && (role === "doctor" || role === "detective") && rng() < (role === "detective" ? 0.22 : 0.15)) {
    T.claims.push({ who: b, role, real: true });
    out.push({ es: role === "detective" ? `Abro mi carta: soy ${rolePh(role, gen)}. Doctor, protégeme, por favor: ahora la mafia me va a disparar.` : `Abro mi carta: soy ${rolePh(role, gen)}. Detective, esta noche te protejo yo.` });
    if (role === "detective") T.req.push({ who: b, c: g.circle });
  } else if (!claimed && role === "mafia" && rng() < 0.12) {
    const r = pick(["doctor", "detective"], rng);
    T.claims.push({ who: b, role: r, real: false });
    out.push({ es: `Abro mi carta: soy ${rolePh(r, gen)}.` });
    T.lies = T.lies || []; T.lies.push({ who: b, text: `Сказал(а), что ${ROLE_RU[r]}, хотя был(а) мафией.` });
    const real = Object.keys(g.roles).find((p) => g.roles[p] === r);
    if (real && real !== ME && M.alive(g).includes(real)) {
      out.push({ who: real, es: `¡No es verdad! ${rolePh(r, T.gen[real]).replace(/^e/, "E").replace(/^l/, "L")} soy yo. ${T.names[b]} miente: ${T.names[b]} es de la mafia.` });
      if (T.sus[real]) T.sus[real][b] = (T.sus[real][b] || 0) + 3;
    }
  } else if ((g.B[b] || 0) > 0 && !T.req.some((q) => q.who === b && q.c >= g.circle - 1) && rng() < 0.25) {
    T.req.push({ who: b, c: g.circle });
    out.push({ es: "Doctor, protégeme esta noche, por favor: la mafia ya me ha disparado." });
  }
  return out;
}

// ---------- 3–5. упражнения ----------
const gx = (T, id, a, b) => (T.gen[id] === "f" ? b : a);
export const RULES = {
  hay: "HAY — что-то есть, называем впервые: Hay una herida. No hay voto.",
  est: "ESTAR — состояние, настроение сейчас: está herido, está tranquila, están despiertos.",
  lug: "ESTAR — где находится: está a su lado, está en la mesa.",
  id: "SER — кто это, что это: es la mafia, es el blanco, era el doctor.",
  car: "SER — какой по сути, характер: la noche es larga, es una persona alegre.",
  hora: "SER — время: es medianoche, son las doce, es de día.",
  para: "SER para — кому это: la marca es para Luis.",
  desp: "ESTAR despierto — не спит сейчас; SER despierto — сообразительный.",
  aux: "HA + причастие (ha disparado) — что-то произошло; HAY — что-то есть.",
  subj: "AUNQUE + сослагательное: aunque esté tranquilo (о том, как он сейчас: ESTAR → esté).",
};
const CRO = {
  open: [(n) => `[Es|Está|Hay:hora] medianoche, y la ciudad [está|es|hay:est] dormida.`,
    () => `[Son|Están|Hay:hora] las doce de la noche. Todos los jugadores [están|son|hay:est] en silencio, con los ojos cerrados.`,
    () => `La noche [es|está|hay:car] larga en La Ciudad de los Sentidos. En la mesa no [hay|está|es:hay] ningún ruido.`,
    (n) => `[Hay|Está|Es:hay] mucha tensión en la mesa: [es|está|hay:id] la acción número ${n}.`,
    () => `[Es|Está|Hay:hora] tarde, y en la sala [hay|está|es:hay] solo una luz.`],
  shot: [(T, x) => `La mafia abre los ojos y elige a ${T.names[x]}. Ahora en su carta [hay|está|es:hay] una herida roja.`,
    (T, x) => `${T.names[x]} [está|es|hay:est] herid${gx(T, x, "o", "a")}: la mafia le ha disparado.`,
    (T, x) => `Un disparo en la oscuridad: esta vez, el blanco de la mafia [es|está|hay:id] ${T.names[x]}.`],
  saved: [(T, x) => `La mafia dispara a ${T.names[x]}, pero el doctor [está|es|hay:lug] a su lado. ${T.names[x]} [está|es|hay:est] a salvo: en su carta [hay|está|es:hay] un disparo tachado.`,
    (T, x) => `¡Qué suerte! El disparo contra ${T.names[x]} no sirve para nada, porque el doctor ${gx(T, x, "lo", "la")} protege.`],
  prot: [(T, x) => `El doctor [está|es|hay:desp] despierto y protege a ${T.names[x]}: en su carta [hay|está|es:hay] un escudo.`,
    (T, x) => `Esta noche, el escudo del doctor [es|está|hay:para] para ${T.names[x]}.`,
    (T, x) => `Hoy ${T.names[x]} [está|es|hay:est] tranquil${gx(T, x, "o", "a")}: el doctor ${gx(T, x, "lo", "la")} protege.`],
  det: [(T, x) => `El detective [está|es|hay:est] muy atento y pone la marca D a ${T.names[x]}.`,
    (T, x) => `En la carta de ${T.names[x]} [hay|está|es:hay] ahora una marca D. ¿[Es|Está|Hay:id] ${T.names[x]} de la mafia? Todavía no lo sabemos.`,
    (T, x) => `La marca D del detective [está|es|hay:lug] ahora en la carta de ${T.names[x]}.`],
  detBlock: [(T, x) => `El detective elige a ${T.names[x]}, pero el doctor ${gx(T, x, "lo", "la")} protege: no [hay|está|es:hay] marca D.`],
  city: [(T, x) => `La ciudad vota, y ${T.names[x]} recibe la marca C. ${T.names[x]} no [está|es|hay:est] nada content${gx(T, x, "o", "a")}.`,
    (T, x) => `Los votos [son|están|hay:id] claros: la marca C [es|está|hay:para] para ${T.names[x]}.`,
    (T, x) => `La mayoría [está|es|hay:est] de acuerdo: ${T.names[x]} recibe la marca C.`],
  cityBlock: [(T, x) => `${T.names[x]} tiene más votos, pero el doctor ${gx(T, x, "lo", "la")} protege: no [hay|está|es:hay] marca C.`],
  tie: [() => `En el voto no [hay|está|es:hay] mayoría, así que nadie recibe la marca C.`],
  first: [() => `En la primera acción no [hay|está|es:hay] voto.`],
  out: [(T, x, r) => `${T.names[x]} sale de la mesa. Su carta [está|es|hay:est] abierta: ${T.names[x]} [era|estaba|había:id] ${rolePh(r, T.gen[x])}.`],
  close: [() => `Ahora todos [están|son|hay:est] despiertos. ¿Quién [es|está|hay:id] la mafia?`,
    () => `La mañana [está|es|hay:est] tranquila, pero la mafia [está|es|hay:lug] todavía en la mesa.`,
    () => `El misterio no [está|es|hay:est] resuelto: [hay|está|es:hay] una mafia entre nosotros.`,
    () => `[Es|Está|Hay:hora] de día otra vez. ¿Quién [está|es|hay:est] más nervioso ahora?`],
};
// вариант, который ещё не звучал в этой партии
export function fresh(T, key, arr) {
  T.used = T.used || {};
  let u = (T.used[key] = T.used[key] || []);
  let c = arr.map((_, i) => i).filter((i) => !u.includes(i));
  if (!c.length) { T.used[key] = u = []; c = arr.map((_, i) => i); }
  const i = pick(c, T.rng); u.push(i); return arr[i];
}
export const nGaps = (s) => (String(s).match(/\[[^\]]+\]/g) || []).length;
export function cronica(T) {
  const g = T.g, h = g.history[g.history.length - 1], F = [];
  if (!h) return null;
  if (h.shot) F.push(h.shot === h.protect ? fresh(T, "saved", CRO.saved)(T, h.shot) : fresh(T, "shot", CRO.shot)(T, h.shot));
  if (h.protect && h.protect !== h.shot) F.push(fresh(T, "prot", CRO.prot)(T, h.protect));
  if (h.susp) F.push(h.susp === h.protect ? CRO.detBlock[0](T, h.susp) : fresh(T, "det", CRO.det)(T, h.susp));
  if (h.n === 1) F.push(CRO.first[0]());
  else if (h.cityChoice) F.push(h.cityChoice === h.protect ? CRO.cityBlock[0](T, h.cityChoice) : fresh(T, "city", CRO.city)(T, h.cityChoice));
  else F.push(CRO.tie[0]());
  (h.eliminated || []).forEach((x) => F.push(CRO.out[0](T, x, g.roles[x])));
  const close = fresh(T, "close", CRO.close)();
  let list = [fresh(T, "open", CRO.open)(h.n), ...F, close];
  if (list.reduce((s, x) => s + nGaps(x), 0) > 7) list = [...F, close];
  let txt = list.join(" "), n = nGaps(txt);
  while (n > 6) { const all = [...txt.matchAll(/\[([^\]|:]+)[^\]]*\]/g)], m = pick(all, T.rng); txt = txt.slice(0, m.index) + m[1] + txt.slice(m.index + m[0].length); n--; }
  if (n < 5) txt += " " + fresh(T, "close", CRO.close)();
  return txt;
}
// текст с пропусками → части: строки и пропуски {ok, opts, rule}
export function parseGaps(txt) {
  const out = []; let last = 0;
  String(txt).replace(/\[([^\]]+)\]/g, (m, body, i) => {
    out.push(txt.slice(last, i));
    const [o, r] = body.split(":"), opts = o.split("|");
    out.push({ ok: opts[0], opts, rule: RULES[r] || r || "" });
    last = i + m.length; return m;
  });
  out.push(txt.slice(last));
  return out;
}
export const ADJ = [
  { s: (T, x) => `${T.names[x]} [está|es:a] list${gx(T, x, "o", "a")} para votar: ya sabe a quién.`, r: "ESTAR listo — готов сейчас; SER listo — умный. Здесь: готов." },
  { s: (T, x) => `${T.names[x]} [es|está:a] muy list${gx(T, x, "o", "a")}: siempre encuentra la prueba antes que nadie.`, r: "SER listo — умный всегда; ESTAR listo — готов. Здесь: умный." },
  { s: (T, x) => `${T.names[x]} [está|es:a] mal${gx(T, x, "o", "a")}: le duele la cabeza y hoy no juega bien.`, r: "ESTAR malo — болен сейчас; SER malo — плохой человек. Здесь: болен." },
  { s: () => `La mafia [es|está:a] mala: dispara contra los inocentes.`, r: "SER malo — плохой, причиняет зло; ESTAR malo — болен. Здесь: причиняет зло." },
  { s: (T, x) => `${T.names[x]} [está|es:a] aburrid${gx(T, x, "o", "a")}: esta noche nadie le pregunta nada.`, r: "ESTAR aburrido — скучает сейчас; SER aburrido — скучный. Здесь: скучает." },
  { s: () => `Esta partida no [es|está:a] aburrida: cada acción cambia las cartas.`, r: "SER aburrido — скучный (о партии, о человеке); ESTAR aburrido — скучает. Здесь: партия скучная или нет." },
  { s: (T, x) => `${T.names[x]} [está|es:a] despiert${gx(T, x, "o", "a")}: en la noche de la mafia no duerme.`, r: "ESTAR despierto — не спит; SER despierto — сообразительный. Здесь: не спит." },
  { s: (T, x) => `${T.names[x]} [es|está:a] muy despiert${gx(T, x, "o", "a")}: lo ve todo y entiende rápido.`, r: "SER despierto — сообразительный; ESTAR despierto — не спит. Здесь: сообразительный." },
];
export function adjTask(T) {
  const it = fresh(T, "adj", ADJ), others = M.alive(T.g).filter((x) => x !== ME);
  const txt = it.s(T, pick(others.length ? others : [ME], T.rng));
  return { txt, rule: it.r };
}
// рамки довода: части — строки и слоты {ask, opts, ok(v) → true | текст подсказки}
const safeOf = (g) => new Set([...(g.history || []).map((h) => h.shot).filter(Boolean), ...g.ghosts]);
export function frameKind(T) {
  const g = T.g, n = g.circle, me = ME, safe = safeOf(g);
  const cand = M.alive(g).filter((x) => x !== me && !safe.has(x));
  const shotOthers = M.alive(g).filter((x) => x !== me && (g.history || []).some((h) => h.shot === x));
  const ok = { a: cand.length > 0, b: cand.length > 0 && shotOthers.length > 0, c: n >= 5 && cand.length > 0, def: true };
  const pref = (n === 3 ? ["a", "b", "def"] : n === 4 ? ["b", "a", "def"] : ["c", "b", "a", "def"]).filter((k) => ok[k]);
  const k = pref.find((x) => x !== T.lastFrame) || pref[0];
  T.lastFrame = k; return k;
}
export function frameParts(T, k, v) {
  const g = T.g, names = T.names, safe = safeOf(g), live = M.alive(g).filter((x) => x !== ME);
  const idOf = (n) => live.find((x) => names[x] === n) || null;
  const noProof = (id) => `У ${names[id]} на карте рана или зачёркнутый выстрел: в него стреляла мафия, значит, он не мафия.`;
  const VB = (ok, alts, r) => ({ ask: "Какая форма?", opts: [ok, ...alts], ok: (x) => (x === ok ? true : RULES[r]) });
  const P = (ask, valid, why) => ({ ask, opts: live.map((x) => names[x]), ok: (n) => (valid(idOf(n)) ? true : why(idOf(n))) });
  const susp = P("Кого подозреваешь? Посмотри на карты.", (id) => !safe.has(id), noProof);
  const p = idOf(v[0]), gg = (a, b) => (p ? gx(T, p, a, b) : a + "/" + b.slice(-1));
  if (k === "a") return ["Todos piensan que ", susp, " ", VB("es", ["está", "hay"], "id"), " inocente, pero en su carta no ", VB("hay", ["ha", "es"], "hay"), " ninguna herida. Además, la mafia nunca le ", VB("ha", ["hay", "es"], "aux"), ` disparado, así que sospecho de ${p ? names[p] : "…"}.`];
  if (k === "b") {
    const hs = p ? g.history.filter((h) => h.shot === p) : [];
    return [P("Кто точно не мафия? Найди доказательство.", (id) => g.history.some((h) => h.shot === id), (id) => `На карте ${names[id]} нет ни раны, ни зачёркнутого выстрела. Найди другую карту.`),
      " no ", VB("es", ["está", "hay"], "id"), " de la mafia, porque en su carta ", VB("hay", ["está", "es"], "hay"), " ",
      { ask: "Что за улика у него на карте?", opts: ["una herida", "un disparo tachado", "una marca D", "un escudo"], ok: (x) => ((x === "una herida" && hs.some((h) => h.protect !== p)) || (x === "un disparo tachado" && hs.some((h) => h.protect === p)) ? true : "Посмотри на его карту ещё раз: какой знак оставила мафия?") },
      ". Por eso sospecho de ", P("Кого ты подозреваешь теперь?", (id) => !safe.has(id), noProof), "."];
  }
  if (k === "c") return ["Aunque ahora ", susp, " ", { ask: "AUNQUE + сослагательное: какая форма?", opts: ["esté", "sea", "haya"], ok: (x) => (x === "esté" ? true : RULES.subj) }, ` tan tranquil${gg("o", "a")}, sospecho de ${p ? names[p] : "…"}: en su carta no `, VB("hay", ["está", "es"], "hay"), " ninguna herida, así que, para mí, todavía ", VB("es", ["está", "hay"], "id"), ` sospechos${gg("o", "a")}.`];
  return ["Es verdad que en mi carta no ", VB("hay", ["está", "es"], "hay"), " ninguna herida, pero eso no ", VB("es", ["está", "hay"], "id"), " una prueba: ", VB("estoy", ["soy", "hay"], "lug"), " aquí para encontrar a la mafia."];
}
export const FRAME_HEAD = { a: "pero · además · así que", b: "porque · por eso", c: "aunque · así que", def: "es verdad que… pero" };
// после довода: обвинённого боты подозревают чуть больше
export function frameTarget(T, k, v) {
  const live = M.alive(T.g).filter((x) => x !== ME), idOf = (n) => live.find((x) => T.names[x] === n);
  if (k === "a" || k === "c") return idOf(v[0]);
  if (k === "b") return idOf(v[v.length - 1]);
  return null;
}

// ---------- 6. пауза ----------
export const SAVE_KEY = "mafia_train_save_v1";
export function saveTraining(T) {
  if (!T || !T.g || T.g.stage === "end") return;
  try {
    const { rng, buildCb, ...rest } = T;
    localStorage.setItem(SAVE_KEY, JSON.stringify({ at: Date.now(), circle: T.g.circle, size: T.g.size, role: T.role, T: rest }));
  } catch (e) { /* хранилище недоступно — тренировка просто не сохранится */ }
}
export function loadTraining() {
  try { const r = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); return r && r.T && r.T.g ? r : null; } catch (e) { return null; }
}
export function restoreTraining(rec) { return { ...rec.T, rng: Math.random }; }
export function clearTraining() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ничего */ } }

// Очки тренировки (Оксана 02.12): итог всех партий на этом устройстве
const SCORE_KEY = "mafia-train-score";
export function readScore() {
  try { const r = JSON.parse(localStorage.getItem(SCORE_KEY) || "null"); if (r && typeof r.points === "number") return r; } catch (e) { /* нет хранилища */ }
  return { games: 0, wins: 0, points: 0 };
}
export function addScore(pts, won) {
  const r = readScore(); r.games += 1; if (won) r.wins += 1; r.points += pts;
  try { localStorage.setItem(SCORE_KEY, JSON.stringify(r)); } catch (e) { /* приватный режим */ }
  return r;
}
