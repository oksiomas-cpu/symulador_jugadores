// ============================================================
// «Мафия» · ТРЕНИРОВКА: метки на картах, таблица выводов, упражнения (без интерфейса).
// Решение Оксаны 01.12.2026 (после детской «Mafia en clase» в Taller): в тренировке
// всё видно на картах — рана, доктор (плюс; спас от выстрела = зачёркнутая рана + плюс),
// метка детектива D, метка города C, голоса квадратиками; у игрока таблица выводов
// (✗ / ? / ✓, ошибаться можно — это его личное дело), после действия — «что мы знаем»
// и одно упражнение; в круге — упражнения на ser / estar / hay. В живой игре этого нет.
// Проверка: scripts/test-mafia-deduce.mjs.
// ============================================================
export const UNIQ = ["mafia", "doctor", "detective"];
export const roleList = (size) => (size === 3 ? UNIQ : [...UNIQ, "civil"]);
// Сколько карт каждой роли за столом (на 7 — две мафии, Оксана 02.12.2026)
const MAF_N = { 7: 2 };
export const roleCount = (size, r) => (r === "mafia" ? MAF_N[size] || 1 : r === "civil" ? size - (MAF_N[size] || 1) - 2 : 1);

// Метки игрока по истории партии, по порядку действий
export function marksOf(g, pid) {
  const out = [];
  (g.history || []).forEach((h) => {
    if (h.shot === pid) out.push(h.protect === pid ? "saved" : "w");
    else if (h.protect === pid) out.push("p");
    if (h.susp === pid && h.protect !== pid) out.push("d");
    if (h.cityChoice === pid && h.protect !== pid) out.push("c");
  });
  return out;
}
// Голоса последнего действия: сколько против каждого (кто за кого — тайна)
export function lastVotes(g) {
  const h = (g.history || [])[g.history.length - 1];
  if (!h || !h.votes) return {};
  const c = {};
  Object.values(h.votes).forEach((t) => { if (t) c[t] = (c[t] || 0) + 1; });
  return c;
}
export const shotAt = (g, pid) => (g.history || []).some((h) => h.shot === pid);

// Что игрок знает о себе: своя строка и столбец своей роли
export function fixedSet(g, me) {
  const F = new Set(), my = g.roles[me];
  if (!my) return F;
  roleList(g.size).forEach((r) => { if (r !== my) F.add(me + ":" + r); });
  // мафии знают друг друга: напарница — мафия, остальные — нет
  const mates = my === "mafia" ? g.players.map((p) => p.id).filter((x) => x !== me && g.roles[x] === "mafia") : [];
  mates.forEach((x) => roleList(g.size).forEach((r) => { if (r !== "mafia") F.add(x + ":" + r); }));
  if (my !== "civil") g.players.forEach((p) => { if (p.id !== me && !mates.includes(p.id)) F.add(p.id + ":" + my); });
  return F;
}
// Прямые выводы по правилам игры: ключ «игрок:роль» → почему этот игрок НЕ эта роль
export function facts(g, me) {
  const D = new Map(), add = (id, r, why) => { if (!D.has(id + ":" + r)) D.set(id + ":" + r, why); };
  (g.history || []).forEach((h) => {
    if (h.shot) add(h.shot, "mafia", "shot");
    if (h.n === 1 && h.protect) add(h.protect, "doctor", "save1");
    if (h.susp && h.susp !== h.protect) add(h.susp, "detective", "det");
  });
  (g.ghosts || []).forEach((id) => roleList(g.size).forEach((r) => { if (r !== g.roles[id]) add(id, r, "out"); }));
  const F = fixedSet(g, me);
  [...D.keys()].forEach((k) => { if (F.has(k) || k.startsWith(me + ":")) D.delete(k); });
  return D;
}
// Всё, что следует из прямых выводов (единственный кандидат в столбце или в строке)
export function closure(g, me) {
  const A = new Set([...facts(g, me).keys(), ...fixedSet(g, me)]), R = roleList(g.size), seat = g.players.map((p) => p.id);
  let chg = true;
  const put = (k) => { if (!A.has(k)) { A.add(k); chg = true; } };
  while (chg) {
    chg = false;
    // в столбце роли осталось ровно столько кандидатов, сколько карт → все они эта роль
    R.forEach((r) => { const c = seat.filter((id) => !A.has(id + ":" + r)); if (c.length === roleCount(g.size, r)) c.forEach((id) => R.forEach((r2) => { if (r2 !== r) put(id + ":" + r2); })); });
    // все карты роли найдены (у них осталась только эта роль) → у остальных её нет
    R.forEach((r) => { const sure = seat.filter((id) => R.every((x) => x === r || A.has(id + ":" + x))); if (sure.length === roleCount(g.size, r)) seat.forEach((o) => { if (!sure.includes(o)) put(o + ":" + r); }); });
  }
  return A;
}
export function sureYes(g, me, k, A) {
  const [id, r] = k.split(":"), R = roleList(g.size);
  return R.filter((x) => x !== r).every((x) => A.has(id + ":" + x)) || (roleCount(g.size, r) === 1 && g.players.every((p) => p.id === id || A.has(p.id + ":" + r)));
}
// Проверка таблицы по желанию игрока: miss — чего не хватает, bad — что поставлено без доказательства
export function checkTable(g, me, tbl) {
  const D = facts(g, me), A = closure(g, me);
  const miss = [...D.keys()].filter((k) => tbl[k] !== "✗");
  const bad = Object.keys(tbl).filter((k) => (tbl[k] === "✗" && !A.has(k)) || (tbl[k] === "✓" && !sureYes(g, me, k, A)));
  return { miss, bad };
}

// ---------- упражнения ser / estar / hay ----------
const SER = { soy: "estoy", eres: "estás", es: "está", somos: "estamos", sois: "estáis", son: "están" };
const ESTAR = Object.fromEntries(Object.entries(SER).map(([a, b]) => [b, a]));
const FORM_RE = /(^|[^A-Za-zÁÉÍÓÚÑÜáéíóúñü])(soy|eres|es|somos|sois|son|estoy|estás|está|estamos|estáis|están|hay)(?=$|[^A-Za-zÁÉÍÓÚÑÜáéíóúñü])/gi;
const FORM_ONE = /^(soy|eres|es|somos|sois|son|estoy|estás|está|estamos|estáis|están|hay)$/i;
const cap = (w, like) => (like[0] === like[0].toUpperCase() ? w[0].toUpperCase() + w.slice(1) : w);
export function altsFor(form) {
  const f = form.toLowerCase();
  const alts = SER[f] ? [SER[f], "hay"] : ESTAR[f] ? [ESTAR[f], "hay"] : ["está", "es"];
  return alts.map((a) => cap(a, form));
}
export const ruleFor = (form) => {
  const f = form.toLowerCase();
  if (f === "hay") return "HAY — что-то есть, существует; называем впервые (un, una, ninguna, mucho, algo): Hay una herida.";
  if (SER[f]) return "SER — кто или какой по сути: роль, профессия, характер, откуда. No soy de la mafia. Es sincera.";
  return "ESTAR — где и как сейчас: настроение, состояние, место. Estoy tranquilo. Está en la mesa.";
};
// Фраза с пропуском: одна из форм ser / estar / hay. null — в фразе их нет.
export function gapify(es, rng = Math.random) {
  const hits = [];
  String(es).replace(FORM_RE, (m, pre, w, i) => { hits.push({ i: i + pre.length, w }); return m; });
  if (!hits.length) return null;
  const h = hits[Math.floor(rng() * hits.length)];
  return { before: es.slice(0, h.i), answer: h.w, after: es.slice(h.i + h.w.length), options: [h.w, ...altsFor(h.w)], rule: ruleFor(h.w) };
}
// Плашки для конструктора: слова фразы (если их много — начало уже стоит) + лишние формы
export function tilesFor(es, rng = Math.random, max = 7) {
  let s = String(es).trim(), pre = "", post = "";
  if (s.startsWith("¿") || s.startsWith("¡")) { pre = s[0]; s = s.slice(1); }
  const pm = /[.?!…]+$/.exec(s); if (pm) { post = pm[0]; s = s.slice(0, -post.length); }
  const all = s.split(/\s+/);
  const cut = Math.max(0, all.length - max);
  const fixed = all.slice(0, cut), tokens = all.slice(cut);
  const dist = [];
  tokens.forEach((t) => { const w = t.replace(/[,:;]$/, ""); if (FORM_ONE.test(w)) altsFor(w).forEach((a) => { if (!tokens.includes(a) && !dist.includes(a)) dist.push(a); }); });
  const ds = dist.sort(() => rng() - 0.5).slice(0, 2);
  const tiles = [...tokens, ...ds].map((t, i) => ({ t, i })).sort(() => rng() - 0.5);
  return { pre: pre + fixed.join(" "), post, tokens, tiles };
}

// ---------- «что мы знаем»: одно упражнение после действия ----------
const ROLE_ES = { mafia: () => "de la mafia", doctor: (f) => (f ? "la doctora" : "el doctor"), detective: (f) => (f ? "la detective" : "el detective"), civil: (f) => (f ? "ciudadana" : "ciudadano") };
export const WHY = {
  shot: "Porque la mafia le ha disparado: hay una herida o un disparo tachado en su carta.",
  save1: "Porque en la primera acción el doctor no puede protegerse.",
  det: "Porque tiene la marca D del detective.",
  out: "Porque ha salido de la mesa y ha dicho su carta.",
};
const WHY_RU = { shot: "в него стреляла мафия", save1: "доктор защитил его в первом действии, а себя тогда защищать нельзя", det: "у него метка детектива", out: "он выбыл и назвал свою роль" };
export function confirmTask(g, me, names, gens, asked, prevFacts, n, rng = Math.random) {
  const D = facts(g, me), prev = new Set(prevFacts || []);
  let list = [...D.entries()].filter(([k]) => !asked[k]);
  const fresh = list.filter(([k]) => !prev.has(k));
  if (fresh.length) list = fresh;
  if (!list.length) return null;
  const [k, why] = list[Math.floor(rng() * list.length)], [id, r] = k.split(":");
  asked[k] = 1;
  const f = (x) => gens[x] === "f", ph = (x) => ROLE_ES[r](f(x));
  const kind = n % 3;
  if (kind === 0) {
    const A = closure(g, me), cands = g.players.map((p) => p.id).filter((x) => x !== me && !A.has(x + ":" + r));
    if (rng() < 0.5 || !cands.length) return { kind: "tf", es: `Ya sabemos que ${names[id]} no es ${ph(id)}.`, ok: true, expl: `Верно: ${WHY_RU[why]}.` };
    const c = cands[Math.floor(rng() * cands.length)];
    return { kind: "tf", es: `Ya sabemos que ${names[c]} no es ${ph(c)}.`, ok: false, expl: "Неверно: по картам этого пока не доказать." };
  }
  if (kind === 1) {
    const A = closure(g, me), valid = {};
    g.players.forEach((p) => { if (p.id !== me && A.has(p.id + ":" + r)) valid[p.id] = D.get(p.id + ":" + r) ? WHY_RU[D.get(p.id + ":" + r)] : "это следует из таблицы"; });
    const tpl = { mafia: "no puede ser de la mafia.", doctor: "no tiene la carta del doctor.", detective: "no tiene la carta del detective.", civil: "no tiene la carta de ciudadano." }[r];
    return { kind: "name", tpl, valid };
  }
  const bad = Object.keys(WHY).filter((w) => w !== why).map((w) => WHY[w]).concat([`Porque está muy ${f(id) ? "tranquila" : "tranquilo"}.`, "Porque habla poco."]).sort(() => rng() - 0.5).slice(0, 2);
  return { kind: "why", es: `¿Por qué ${names[id]} no puede ser ${ph(id)}?`, good: WHY[why], options: [WHY[why], ...bad].sort(() => rng() - 0.5) };
}
