/* ============================================================
   АВТОПРОВЕРКА · «Мафия», тренировка с ботами (src/mafiaBots.js)
   Для каждой роли игрока (мирный/доктор/детектив/мафия) и состава 3/5/7
   прогоняет 300 тренировок до конца, «игрок» действует случайно:
   - партия заканчивается, ничего не падает;
   - игроку выдана выбранная роль;
   - врёт только мафия; честные боты не врут никогда;
   - в текстах ботов нет «{…|…}» (род подставлен) и пустых строк;
   - у города есть реальный шанс поймать мафию вместе с ботами.
   Запуск: npm run test:mafia-train (входит в сборку).
   ============================================================ */
import * as M from "../src/mafiaTrainEngine.js";
import * as TX from "../src/mafiaTexts.js";
import * as BOT from "../src/mafiaBots.js";
import * as DD from "../src/mafiaDeduce.js";
import * as X from "../src/mafiaTrainExtra.js";
const stripGaps = (t) => String(t).replace(/\[([^\]|:]+)[^\]]*\]/g, "$1");

const fails = [];
const bad = (m) => { if (fails.length < 20) fails.push(m); };
function rngFrom(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const pick = (a, r) => a[Math.floor(r() * a.length)];
const checkText = (t, where) => { if (!t || /[{}|]/.test(t)) bad(`${where}: «${t}»`); };

console.log("\n🎯 Мафия · тренировка с ботами · автопроверка\n");
for (const role of ["civil", "doctor", "detective", "mafia"]) {
  for (const size of [3, 4, 5, 6, 7]) {
    if (role === "civil" && size === 3) continue; // при 3 игроках мирных нет — в тренировке не выбирается
    let city = 0, games = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const rng = rngFrom(seed * 31 + size * 7 + role.length);
      const T = BOT.newTraining({ size, role, gender: seed % 2 ? "f" : "m", name: "Prueba" }, rng);
      const g = T.g;
      try {
        let guard = 0;
        while (g.stage !== "end" && guard++ < 400) {
          if (g.stage === "circle") {
            while (!M.circleDone(g)) {
              const sp = g.order[g.speakerIdx];
              if (sp !== BOT.ME) {
                const accBefore = JSON.parse(JSON.stringify(T.accused || {}));
                const s = BOT.botSpeech(T, sp); checkText(s.es, `речь ${g.roles[sp] || "визитка"}`);
                T.feed.push({ who: sp, es: s.es, kind: "say", circle: g.circle });
                // Карты на стол (02.12): реплики ботов без пропущенного рода; врёт о своей карте только мафия
                X.botOpen(T, sp).forEach((x) => { checkText(x.es, "карты на стол"); T.feed.push({ who: x.who || sp, es: x.es, kind: "say", circle: g.circle }); });
                if (/me acusa sin razón/.test(s.es)) {
                  const tp = g.players.find((p) => s.es.startsWith(`Creo que ${p.name} `));
                  if (!tp || !((accBefore[tp.id] || {})[sp] > 0)) bad(`«меня обвиняет» без обвинения: ${s.es}`);
                }
                if (/vota contra mí|vota conmigo/.test(s.es)) bad(`бот знает тайну голосования: ${s.es}`);
                if (g.circle === 1) { T._vis = T._vis || []; if (T._vis.includes(s.es.replace(/\b(Ana|Luis|Carmen|Diego|Lucía|Pablo)\b/, ""))) bad("визитки ботов повторяются"); T._vis.push(s.es.replace(/\b(Ana|Luis|Carmen|Diego|Lucía|Pablo)\b/, "")); if (/[{}|]/.test(s.es + s.ru)) bad(`род не подставлен: ${s.es}`); }
                if (g.circle >= 2) {
                  const q = BOT.botAsk(T, sp); T.answered.push(q.to);
                  if (!TX.questionOpen(q.qid, g.circle)) bad(`бот задал вопрос не к месту: ${q.qid} в круге ${g.circle}`);
                  T.feed.push({ who: sp, to: q.to, es: q.qid, kind: "ask", circle: g.circle });
                  if (q.to !== BOT.ME) { const a = BOT.botAnswer(T, q.to, q.qid, sp); T.feed.push({ who: q.to, es: a.es, kind: "answer", circle: g.circle }); checkText(a.es, `ответ ${q.qid}`); if (a.lie && g.roles[q.to] !== "mafia") bad(`честный бот соврал: ${q.qid}`); }
                }
              } else if (g.circle >= 2) {
                if (g.circle >= 3 && rng() < 0.3) { const op = pick(X.openPhrases(T), rng); checkText(op.es, "открыть карту"); X.sayOpen(T, op); }
                if (g.circle >= 3 && rng() < 0.5) { const live = M.alive(g).filter((x) => x !== BOT.ME); if (live.length) BOT.playerAccuse(T, pick(live, rng)); }
                const to = pick(BOT.askTargetsFor(T, BOT.ME), rng); T.answered.push(to);
                const q = pick(pick(BOT.questionsFor(T, to), rng).questions, rng);
                const a = BOT.botAnswer(T, to, q.id, BOT.ME); checkText(a.es, `ответ игроку ${q.id}`);
                if (a.lie && g.roles[to] !== "mafia") bad(`честный бот соврал игроку: ${q.id}`);
              }
              M.nextSpeaker(g);
            }
            if (g.circle === 1) {
              BOT.dealRoles(T);
              if (g.roles[BOT.ME] !== role) bad(`игроку не та роль: ${g.roles[BOT.ME]} вместо ${role}`);
              const cnt = {}; Object.values(g.roles).forEach((r) => { cnt[r] = (cnt[r] || 0) + 1; });
              if (cnt.mafia !== M.MAFIA_COUNT[size] || cnt.doctor !== 1 || cnt.detective !== 1) bad(`роли сломаны: ${JSON.stringify(cnt)}`);
              if (M.mafiaIds(g).some((x) => g.roles[x] !== "mafia")) bad("очередь выстрела не совпадает с мафиями");
            } else M.startAction(g);
          } else if (g.stage === "roles" || g.stage === "result") {
            if (g.stage === "result") {
              // Метки на картах и таблица выводов (01.12.2026): всё, что выводится по правилам, — правда
              g.players.forEach((p) => {
                const mk = DD.marksOf(g, p.id);
                if (mk.filter((t) => t === "w").length !== g.B[p.id]) bad(`метки ран не совпали: ${p.id}`);
                if (mk.filter((t) => t === "d" || t === "c").length !== g.P[p.id]) bad(`метки подозрений не совпали: ${p.id}`);
              });
              const A = DD.closure(g, BOT.ME);
              [...A].forEach((k) => { const [id, r] = k.split(":"); if (g.roles[id] === r) bad(`ложный вывод в таблице: ${k}`); });
              const ask = {}, task = DD.confirmTask(g, BOT.ME, T.names, T.gen, ask, [], g.history.length, rng);
              if (task && task.kind === "name" && !Object.keys(task.valid).length) bad("упражнение «имя в пропуск» без верного ответа");
              if (task && task.kind === "why" && !task.options.includes(task.good)) bad("упражнение «почему» без верного ответа");
              X.afterAction(T);
              // Хроника ночи: 5–6 пропусков (иногда 4–7), у каждого верный ответ среди вариантов, без пропущенного рода
              const cr = X.cronica(T), n = X.nGaps(cr);
              if (n < 4 || n > 7) bad(`хроника: ${n} пропусков: ${cr}`);
              X.parseGaps(cr).forEach((x) => { if (typeof x !== "string" && !x.opts.includes(x.ok)) bad(`хроника: нет ответа ${x.ok}`); });
              checkText(stripGaps(cr), "хроника");
              const adj = X.adjTask(T); checkText(stripGaps(adj.txt), "прилагательные");
              // Рамка довода решается по картам: в каждом пропуске есть верный ответ
              if (!g.end) { const k = X.frameKind(T), v = []; let guard2 = 0;
                while (guard2++ < 12) { const sl = X.frameParts(T, k, v).filter((x) => typeof x !== "string"); if (v.length >= sl.length) break;
                  const good = sl[v.length].opts.filter((o) => sl[v.length].ok(o) === true); if (!good.length) { bad(`рамка ${k}: нет верного ответа в слоте ${v.length}`); break; } v.push(good[0]); }
                const full = (() => { let i = 0; return X.frameParts(T, k, v).map((x) => (typeof x === "string" ? x : v[i++])).join(""); })(); checkText(full, `рамка ${k}`); }
              BOT.afterResult(T);
            }
            M.nextCircle(g, rng); T.answered = [];
          } else if (g.stage === "action") {
            const myPick = g.roles[BOT.ME] === "mafia" && !g.ghosts.includes(BOT.ME) ? pick(M.secretTargets(g, BOT.ME), rng) : null;
            const inputs = X.fixBotDoctor(T, BOT.botActs(T, myPick));
            // две мафии: бот-мафия не целится в напарницу; выстрел есть всегда
            M.liveMafia(g).forEach((m) => { const a = inputs[`act:${g.actionNo}:${m}`]; if (a && g.roles[a.target] === "mafia") bad("мафия целится в напарницу"); });
            // Доктор по кругу (02.12): выбор доктора всегда из разрешённых правилом
            const doc = Object.keys(g.roles).find((x) => g.roles[x] === "doctor");
            const allowed = doc && M.alive(g).includes(doc) ? X.docTargets(T, doc) : [];
            if (!g.ghosts.includes(BOT.ME)) {
              const vt = M.voteTargets(g, BOT.ME), st = g.roles[BOT.ME] === "doctor" ? X.docTargets(T, BOT.ME) : M.secretTargets(g, BOT.ME);
              const c = M.checkAct(g, BOT.ME, { vote: M.voteOpen(g) ? pick(vt, rng) : null, target: myPick || pick(st, rng) });
              if (c.ok) inputs[`act:${g.actionNo}:${BOT.ME}`] = c.value; else bad(`ход игрока: ${c.error}`);
            }
            const di = doc && inputs[`act:${g.actionNo}:${doc}`];
            if (di && !allowed.includes(di.target)) bad(`доктор нарушил круг: ${di.target} не из ${allowed.join(",")}`);
            if (di && di.target === doc && g.actionNo === 1) bad("доктор защитил себя в первом действии");
            const r = M.closeAction(g, inputs, true); if (!r.ok) bad(`closeAction: ${r.error}`);
            if (r.ok && g.history.length && !g.history[g.history.length - 1].shot) bad("действие без выстрела");
          } else if (g.stage === "revote") {
            const inputs = BOT.botRevotes(T);
            const cands = g.revote.candidates.filter((c) => c !== BOT.ME);
            if (!g.ghosts.includes(BOT.ME) && cands.length) inputs[`rv:${g.actionNo}:${BOT.ME}`] = pick(cands, rng);
            M.closeRevote(g, inputs, true);
          }
        }
        T.feed.forEach((x) => { const gp = DD.gapify(x.es, rng); if (gp && (gp.before + gp.answer + gp.after) !== x.es) bad(`пропуск ломает фразу: ${x.es}`);
          const tl = DD.tilesFor(x.es, rng); if (!tl.tokens.length || tl.tiles.length < tl.tokens.length) bad(`конструктор: ${x.es}`); });
        if (g.stage !== "end") bad(`не закончилась: ${role}/${size}/${seed}`);
        else { games++; if (g.end.winner === "city") city++; }
        if (T.lies.some((l) => g.roles[l.who] !== "mafia")) bad("в журнале лжи честный бот");
      } catch (e) { bad(`${role}/${size}/${seed}: ${e.message}`); }
    }
    console.log(`  ${role === "mafia" ? "🔫" : role === "doctor" ? "🩺" : role === "detective" ? "🕵️" : "🏠"} ${role} · ${size} игроков: ${games} партий до конца · город ${M.MAFIA_COUNT[size] > 1 ? "поймал обеих мафий" : "поймал мафию"} в ${Math.round(100 * city / Math.max(1, games))}%`);
    if (role !== "mafia" && size >= 5 && city === 0) bad(`${role}/${size}: город ни разу не поймал мафию`);
  }
}
if (fails.length) { console.log("\n❌ Ошибки:"); fails.forEach((f) => console.log("  - " + f)); process.exit(1); }
console.log("\n🎯 Тренировка: все проверки пройдены\n");
