// ============================================================
// «Мафия» · ТРЕНИРОВКА С БОТАМИ (?mafia=train). Решение Оксаны 29.11.2026.
// Игрок один, за столом боты. Выбор роли (мирный / доктор / детектив / мафия)
// и числа игроков (3/5/7). Круги, вопросы, действие, итог — как в живой игре.
// Всё считается на телефоне, без сервера. Логика ботов: src/mafiaBots.js.
// ============================================================
import React, { useRef, useState } from "react";
import * as M from "../api/_mafiaEngine.js";
import * as BOT from "./mafiaBots.js";
import { VISITKA, SPEECHES, GHOST_PHRASES, MOVES, REASONS_SUPPORT, REASONS_ACCUSE, ABOUT_MARKS, ROLE_HINTS, GHOST_HINT, MARKS_HINT } from "./mafiaTexts.js";

const C = {
  cream: "#FAF3E6", card: "#FFFFFF", ink: "#3D2B1F", inkSoft: "#6B5544",
  gold: "#C9A24B", goldDeep: "#A67C2E", goldSoft: "#EBD9A8",
  raspberry: "#A81B3E", emerald: "#16795B", line: "#E6D6B8", ghost: "#8C8C99",
};
const SERIF = "Georgia, 'Iowan Old Style', 'Times New Roman', serif";
const ROLE = {
  civil: { name: "Мирный", icon: "🏠", act: "Кто, по-твоему, мафия?" },
  doctor: { name: "Доктор", icon: "🩺", act: "Кого защищаешь?" },
  detective: { name: "Детектив", icon: "🕵️", act: "Кого подозреваешь?" },
  mafia: { name: "Мафия", icon: "🔫", act: "В кого стреляешь?" },
};
const ME = BOT.ME;

const Page = ({ children }) => <div style={{ minHeight: "100vh", background: C.cream, color: C.ink, fontFamily: SERIF, padding: "18px 14px 60px" }}><div style={{ maxWidth: 560, margin: "0 auto" }}>{children}</div></div>;
const Card = ({ children, style }) => <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 14, padding: 16, marginBottom: 14, boxShadow: "0 2px 10px rgba(61,43,31,0.06)", ...style }}>{children}</div>;
const H = ({ children }) => <div style={{ fontSize: 13, letterSpacing: 1, textTransform: "uppercase", color: C.goldDeep, fontWeight: 700, marginBottom: 8 }}>{children}</div>;
function Btn({ children, onClick, disabled, kind = "main", style }) {
  const bg = kind === "main" ? C.raspberry : kind === "ok" ? C.emerald : "#fff";
  const color = kind === "line" ? C.ink : "#fff";
  return <button onClick={onClick} disabled={disabled} style={{ background: disabled ? "#D8CBB4" : bg, color: disabled ? "#fff" : color, border: kind === "line" ? `1.5px solid ${C.line}` : "none", borderRadius: 12, padding: "12px 14px", fontSize: 16, fontWeight: 700, fontFamily: SERIF, cursor: disabled ? "default" : "pointer", width: "100%", marginTop: 8, textAlign: kind === "line" ? "left" : "center", ...style }}>{children}</button>;
}
const Chip = ({ on, onClick, children, disabled }) => <button onClick={onClick} disabled={disabled} style={{ border: `1.5px solid ${on ? C.raspberry : C.line}`, background: on ? "#FBE9EE" : "#fff", borderRadius: 18, padding: "7px 12px", fontFamily: SERIF, fontSize: 15, margin: "0 6px 6px 0", opacity: disabled ? 0.4 : 1, cursor: disabled ? "default" : "pointer" }}>{children}</button>;
const Phrase = ({ es, ru, onClick }) => (
  <button onClick={onClick} style={{ display: "block", width: "100%", textAlign: "left", background: "#fff", border: `1px solid ${C.line}`, borderRadius: 10, padding: "9px 11px", marginBottom: 6, fontFamily: SERIF, cursor: onClick ? "pointer" : "default" }}>
    <div style={{ fontWeight: 600, fontSize: 16 }}>{es}</div>{ru && <div style={{ color: C.inkSoft, fontSize: 14 }}>{ru}</div>}
  </button>
);

export function MafiaTrain() {
  const ref = useRef(null);
  const [, setTick] = useState(0);
  const rerender = () => setTick((x) => x + 1);
  const [setup, setSetup] = useState({ role: "civil", size: 5, name: (() => { try { return (JSON.parse(localStorage.getItem("mafia_player_v1")) || {}).name || ""; } catch (e) { return ""; } })(), gender: (() => { try { return JSON.parse(localStorage.getItem("mafia_gender_v1")); } catch (e) { return null; } })() });
  const [ui, setUi] = useState({});
  const T = ref.current;

  // ---------- старт ----------
  if (!T) {
    const s = setup;
    return (
      <Page>
        <h1 style={{ fontSize: 28, margin: "10px 0 6px" }}>🎭 Мафия · тренировка</h1>
        <div style={{ color: C.inkSoft, marginBottom: 14 }}>Ты один за столом, остальные — боты. Задаёшь вопросы, отвечаешь, проговариваешь фразы и ищешь мафию — как в живой игре.</div>
        <Card><H>Твоё имя за столом</H><input value={s.name} onChange={(e) => setSetup({ ...s, name: e.target.value.slice(0, 20) })} placeholder="Имя" style={{ width: "100%", boxSizing: "border-box", padding: "11px 13px", fontSize: 17, borderRadius: 10, border: `1.5px solid ${C.line}`, fontFamily: SERIF }} /></Card>
        <Card><H>Какую роль тренируем</H>{Object.keys(ROLE).map((r) => <Chip key={r} on={s.role === r} onClick={() => setSetup({ ...s, role: r, size: r === "civil" && s.size === 3 ? 5 : s.size })}>{ROLE[r].icon} {ROLE[r].name}</Chip>)}</Card>
        <Card><H>Сколько игроков за столом</H>{[3, 5, 7].map((n) => <Chip key={n} on={s.size === n} disabled={n === 3 && s.role === "civil"} onClick={() => setSetup({ ...s, size: n })}>{n}</Chip>)}
          {s.role === "civil" && <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 4 }}>При 3 игроках мирных нет: только мафия, доктор и детектив.</div>}</Card>
        <Card><H>Как ты говоришь о себе</H><Chip on={s.gender === "m"} onClick={() => setSetup({ ...s, gender: "m" })}>Я — он</Chip><Chip on={s.gender === "f"} onClick={() => setSetup({ ...s, gender: "f" })}>Я — она</Chip></Card>
        <Btn disabled={!s.gender || !s.name.trim()} onClick={() => { try { localStorage.setItem("mafia_gender_v1", JSON.stringify(s.gender)); } catch (e) { /* ничего */ } ref.current = BOT.newTraining({ ...s, name: s.name.trim() }); setUi({}); rerender(); }}>Начать тренировку</Btn>
        <Btn kind="line" onClick={() => { window.location.search = "?mafia"; }} style={{ textAlign: "center" }}>← К живой игре</Btn>
      </Page>
    );
  }

  const g = T.g, gen = T.gen[ME];
  const nm = (pid) => T.names[pid];
  const gz = (t) => BOT.genderize(t, gen);
  const myRole = g.roles[ME];
  const iAmGhost = g.ghosts.includes(ME);
  const push = (who, es, ru, kind = "say") => { T.feed.push({ who, es, ru, kind, circle: g.circle }); };
  const restart = () => { ref.current = null; setUi({}); rerender(); };

  const header = (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
      <div><div style={{ fontSize: 22, fontWeight: 700 }}>🎭 Тренировка</div>
        <div style={{ fontSize: 13, color: C.inkSoft }}>{myRole ? `${ROLE[myRole].icon} ты — ${ROLE[myRole].name}` : "визитка"}{myRole && !iAmGhost ? ` · 💥${g.B[ME] || 0} 🔍${g.P[ME] || 0}` : iAmGhost ? " · 👻 фантом" : ""}</div></div>
      <button onClick={restart} style={{ border: `1px solid ${C.line}`, background: "#fff", borderRadius: 20, padding: "6px 12px", fontFamily: SERIF, fontSize: 14 }}>Заново</button>
    </div>
  );
  const Feed = () => {
    const items = T.feed.filter((x) => x.circle === g.circle);
    const old = T.feed.filter((x) => x.circle < g.circle);
    if (!items.length && !old.length) return null;
    return (
      <Card>
        {old.length > 0 && <details style={{ marginBottom: 8 }}><summary style={{ cursor: "pointer", color: C.goldDeep, fontWeight: 700 }}>Прошлые круги — что говорили</summary>
          {old.map((x, i) => <div key={i} style={{ fontSize: 14, padding: "3px 0" }}><b>{x.kind === "ask" ? `${nm(x.who)} → ${nm(x.to)}` : nm(x.who)}</b> <span style={{ color: C.inkSoft }}>(круг {x.circle})</span>: {x.es}</div>)}
        </details>}
        <H>За столом · круг {g.circle}</H>
        {items.map((x, i) => (
          <div key={i} style={{ padding: "7px 0", borderBottom: i < items.length - 1 ? `1px dashed ${C.line}` : "none" }}>
            <div style={{ fontSize: 13, color: x.kind === "ask" ? C.goldDeep : C.inkSoft, fontWeight: 700 }}>{x.kind === "ask" ? `${nm(x.who)} → ${nm(x.to)}` : x.kind === "answer" ? `${nm(x.who)} отвечает` : nm(x.who)}</div>
            <div style={{ fontSize: 16, fontWeight: 600 }}>{x.es}</div>
            {x.ru && <div style={{ fontSize: 14, color: C.inkSoft }}>{x.ru}</div>}
          </div>
        ))}
      </Card>
    );
  };

  // ---------- конец ----------
  if (g.stage === "end") {
    const mafia = Object.keys(g.roles).find((p) => g.roles[p] === "mafia");
    const win = g.end.winner === "mafia";
    const iWon = (myRole === "mafia") === win;
    return (
      <Page>{header}
        <Card style={{ textAlign: "center" }}>
          <div style={{ fontSize: 40 }}>{win ? "🔫" : "🏙"}</div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>{win ? "Победила мафия" : "Город поймал мафию"}</div>
          <div style={{ color: C.inkSoft }}>{g.end.reason}</div>
          <div style={{ marginTop: 8, fontWeight: 700, color: iWon ? C.emerald : C.raspberry }}>{iWon ? "Твоя сторона победила!" : "В этот раз не вышло — попробуй ещё."}</div>
        </Card>
        <Card><H>Кто был кем</H>{g.players.map((p) => <div key={p.id}>{ROLE[g.roles[p.id]].icon} <b>{nm(p.id)}</b> — {ROLE[g.roles[p.id]].name} · 💥{g.B[p.id]} 🔍{g.P[p.id]}</div>)}</Card>
        <Card><H>Разбор: где врала мафия ({nm(mafia)})</H>
          {T.lies.filter((l) => l.who === mafia).length ? T.lies.filter((l) => l.who === mafia).map((l, i) => <div key={i} style={{ padding: "5px 0" }}>🎭 {l.text}</div>) : <div style={{ color: C.inkSoft }}>Мафия почти не врала — её выдавали только голоса.</div>}
        </Card>
        {T.myGuesses.length > 0 && <Card><H>Твои догадки</H>{T.myGuesses.map((x, i) => <div key={i}>Действие {x.n}: {nm(x.pid)} {x.pid === mafia ? "✅" : "✖️"}</div>)}</Card>}
        <Btn onClick={restart}>Ещё тренировка</Btn>
      </Page>
    );
  }

  // ---------- Ранжир ----------
  if (g.stage === "roles") return (
    <Page>{header}
      <Card style={{ textAlign: "center" }}>
        <H>Ранжир · твоя роль</H>
        <div style={{ fontSize: 52 }}>{ROLE[myRole].icon}</div>
        <div style={{ fontSize: 26, fontWeight: 700 }}>{ROLE[myRole].name}</div>
        <div style={{ marginTop: 10, color: C.inkSoft }}>{ROLE_HINTS[myRole]}</div>
        <div style={{ marginTop: 8, color: C.inkSoft, fontSize: 14 }}>{MARKS_HINT}</div>
      </Card>
      <Btn onClick={() => { M.nextCircle(g, T.rng); T.answered = []; rerender(); }}>Круг 2 →</Btn>
    </Page>
  );

  // ---------- итог действия ----------
  if (g.stage === "result") {
    const last = g.history[g.history.length - 1];
    const r = g.result;
    return (
      <Page>{header}
        {last.dB[ME] ? <Card style={{ background: "#FBE9EE", textAlign: "center", fontWeight: 700 }}>💥 В тебя выстрелили</Card> : null}
        {last.shot === ME && last.protect === ME ? <Card style={{ background: "#E6F4EE", textAlign: "center", fontWeight: 700 }}>🛡 В тебя стреляли — доктор спас</Card> : null}
        {last.dP[ME] ? <Card style={{ background: "#FFF6E0", textAlign: "center", fontWeight: 700 }}>🔍 Тебя подозревают</Card> : null}
        <Card><H>Итог действия {r.n}</H>
          <div style={{ fontSize: 18, lineHeight: 1.5 }}>
            {!r.voteHeld ? "🗳 В первом действии голосования нет." : r.cityChoice ? <>🗳 Город выбрал: <b>{nm(r.cityChoice)}</b></> : "🗳 Большинства нет — метки нет."}
            {[["Голоса против", r.voteCount], ["Переголосование", r.revoteCount]].map(([lb, c]) => c && Object.keys(c).length ? <div key={lb} style={{ fontSize: 15, color: C.inkSoft }}>{lb}: {Object.keys(c).sort((a, b) => c[b] - c[a]).map((p) => `${nm(p)} — ${c[p]}`).join(" · ")}</div> : null)}
            <br />
            {r.eliminated.length ? r.eliminated.map((e) => <div key={e.id}>👻 Выбывает <b>{nm(e.id)}</b> — {ROLE[e.role].icon} {ROLE[e.role].name}</div>) : "Никто не выбыл."}
          </div>
        </Card>
        <Btn onClick={() => { BOT.afterResult(T); M.nextCircle(g, T.rng); T.answered = []; setUi({}); rerender(); }}>Круг {g.circle + 1} →</Btn>
      </Page>
    );
  }

  // ---------- переголосование ----------
  if (g.stage === "revote") {
    const cands = g.revote.candidates;
    const finish = (mine) => {
      const inputs = BOT.botRevotes(T);
      if (mine) inputs[`rv:${g.actionNo}:${ME}`] = mine;
      M.closeRevote(g, inputs, true); setUi({}); rerender();
    };
    return (
      <Page>{header}
        <Card><H>Переголосование</H>
          <div style={{ marginBottom: 8 }}>Поровну голосов у: <b>{cands.map(nm).join(", ")}</b>. Голосуем только между ними.</div>
          {iAmGhost || cands.filter((c) => c !== ME).length === 0
            ? <Btn onClick={() => finish(null)}>Дальше</Btn>
            : cands.filter((c) => c !== ME).map((c) => <Btn key={c} kind="line" onClick={() => finish(c)}>⚖️ {nm(c)}</Btn>)}
        </Card>
      </Page>
    );
  }

  // ---------- действие ----------
  if (g.stage === "action") {
    const vo = M.voteOpen(g);
    const done = () => {
      const inputs = BOT.botActs(T);
      if (!iAmGhost) {
        const c = M.checkAct(g, ME, { vote: ui.vote, target: ui.target });
        if (c.ok) inputs[`act:${g.actionNo}:${ME}`] = c.value;
        if (myRole === "civil" && ui.target) T.myGuesses.push({ n: g.actionNo, pid: ui.target });
      }
      M.closeAction(g, inputs, true); setUi({}); rerender();
    };
    if (iAmGhost) return <Page>{header}<Card><H>Действие {g.actionNo}</H>Ты фантом: голоса и тайного хода нет. Остальные нажимают.</Card><Btn onClick={done}>👻 Я фантом — дальше</Btn></Page>;
    const vt = M.voteTargets(g, ME), st = M.secretTargets(g, ME);
    const ok = (!vo || ui.vote) && ui.target;
    return (
      <Page>{header}
        <div style={{ textAlign: "center", color: C.goldDeep, fontWeight: 700, letterSpacing: 1, margin: "4px 0 10px" }}>ДЕЙСТВИЕ {g.actionNo} · 👁 ГЛАЗА В ПУЛЬТ</div>
        {vo && <Card><H>1 · 🗳 Кого подозревает город?</H>{vt.map((p) => <Chip key={p} on={ui.vote === p} onClick={() => setUi({ ...ui, vote: p })}>{nm(p)}</Chip>)}</Card>}
        <Card><H>{vo ? "2" : "1"} · {ROLE[myRole].icon} {ROLE[myRole].act}</H>{st.map((p) => <Chip key={p} on={ui.target === p} onClick={() => setUi({ ...ui, target: p })}>{nm(p)}</Chip>)}</Card>
        <Btn kind="ok" disabled={!ok} onClick={done}>✅ Готово</Btn>
      </Page>
    );
  }

  // ---------- круг ----------
  const speaker = g.order[g.speakerIdx];
  const circleOver = M.circleDone(g);
  const next = () => { M.nextSpeaker(g); setUi({}); rerender(); };
  const toEnd = () => {
    if (g.circle === 1) { BOT.dealRoles(T); }
    else { M.startAction(g); }
    setUi({}); rerender();
  };

  if (circleOver) return (
    <Page>{header}<Feed />
      <Btn onClick={toEnd}>{g.circle === 1 ? "Ранжир: узнать роль →" : `Действие ${g.actionNo + 1} →`}</Btn>
    </Page>
  );

  // ход бота: выступление + вопрос (готовим один раз на ход; повторная отрисовка не дублирует)
  if (speaker !== ME) {
    const key = `${g.circle}:${g.speakerIdx}`;
    if (T.prepared !== key) {
      T.prepared = key; T.turn = {};
      const sp = BOT.botSpeech(T, speaker);
      push(speaker, sp.es, sp.ru);
      if (g.circle >= 2) {
        const q = BOT.botAsk(T, speaker);
        const qx = BOT.findQ(q.qid);
        T.answered.push(q.to);
        T.feed.push({ who: speaker, to: q.to, es: qx.es, ru: qx.ru, kind: "ask", circle: g.circle });
        if (q.to !== ME) { const a = BOT.botAnswer(T, q.to, q.qid, speaker); push(q.to, a.es, "", "answer"); }
        else T.turn = { askedMe: q.qid, asker: speaker };
      }
    }
    const turn = T.turn;
    const qq = turn.askedMe ? BOT.findQ(turn.askedMe) : null;
    return (
      <Page>{header}<Feed />
        {qq && !ui.answered ? (
          <Card style={{ borderColor: C.gold, borderWidth: 2 }}>
            <H>Тебя спрашивает {nm(turn.asker)}</H>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{qq.es}</div><div style={{ color: C.inkSoft, marginBottom: 8 }}>{qq.ru}</div>
            <div style={{ fontSize: 14, color: C.inkSoft, marginBottom: 6 }}>Проговори ответ вслух — правду или ложь, решаешь ты — и нажми его.</div>
            <div style={{ fontWeight: 700, margin: "6px 0" }}>Sí…</div>{qq.si.map((t, i) => <Phrase key={"s" + i} es={gz(t)} onClick={() => { push(ME, gz(t), "", "answer"); setUi({ ...ui, answered: true }); }} />)}
            <div style={{ fontWeight: 700, margin: "6px 0" }}>No…</div>{qq.no.map((t, i) => <Phrase key={"n" + i} es={gz(t)} onClick={() => { push(ME, gz(t), "", "answer"); setUi({ ...ui, answered: true }); }} />)}
          </Card>
        ) : <Btn onClick={next}>Дальше ▶</Btn>}
      </Page>
    );
  }

  // мой ход
  const live = M.alive(g).filter((x) => x !== ME);
  const said = ui.said;
  let speechBlock;
  if (g.circle === 1) speechBlock = VISITKA.map((p) => <Phrase key={p.id} es={gz(p.es)} ru={p.ru} onClick={() => { push(ME, gz(p.es), p.ru); setUi({ ...ui, said: true }); }} />);
  else if (iAmGhost || g.circle === 2) speechBlock = (iAmGhost ? GHOST_PHRASES : SPEECHES[myRole][2]).map((p) => <Phrase key={p.id} es={gz(p.es)} ru={p.ru} onClick={() => { push(ME, gz(p.es), p.ru); setUi({ ...ui, said: true }); }} />);
  else {
    const mv = ui.move, tg = ui.tgt;
    const reasons = mv === "acc" ? REASONS_ACCUSE : REASONS_SUPPORT;
    speechBlock = <>
      <div style={{ color: C.inkSoft, fontSize: 14, marginBottom: 6 }}>Защити себя, поддержи другого или обвини.</div>
      <Chip on={mv === "acc"} onClick={() => setUi({ ...ui, move: "acc", tgt: null })}>Обвиняю</Chip>
      <Chip on={mv === "sup"} onClick={() => setUi({ ...ui, move: "sup", tgt: null })}>Поддерживаю</Chip>
      <Chip on={mv === "me"} onClick={() => setUi({ ...ui, move: "me", tgt: null })}>О себе</Chip>
      {(mv === "acc" || mv === "sup") && <div style={{ marginTop: 6 }}>{live.map((p) => <Chip key={p} on={tg === p} onClick={() => setUi({ ...ui, tgt: p })}>{nm(p)}</Chip>)}</div>}
      {(mv === "acc" || mv === "sup") && tg && reasons.filter((r) => !r.es.includes("…")).map((r) => {
        const es = `Creo que ${nm(tg)} ${mv === "acc" ? "es" : "no es"} de la mafia, porque ${r.es}`;
        const ru = `Думаю, ${nm(tg)} ${mv === "acc" ? "—" : "не"} мафия, потому что ${r.ru}`;
        return <Phrase key={r.id} es={es} ru={ru} onClick={() => { push(ME, es, ru); mv === "acc" ? BOT.playerAccuse(T, tg) : BOT.playerSupport(T, tg); setUi({ ...ui, said: true }); }} />;
      })}
      {mv === "me" && [MOVES[0], ...ABOUT_MARKS, ...SPEECHES[myRole][3]].map((p) => <Phrase key={p.id + p.es} es={gz(p.es)} ru={p.ru} onClick={() => { push(ME, gz(p.es), p.ru); setUi({ ...ui, said: true }); }} />)}
    </>;
  }
  const canAsk = g.circle >= 2;
  const targets = BOT.askTargetsFor(T, ME);
  const askBlock = canAsk && said && !ui.asked && (
    <Card style={{ borderColor: C.raspberry }}>
      <H>Задай вопрос</H>
      <div style={{ color: C.inkSoft, fontSize: 14, marginBottom: 6 }}>Кого спросить:</div>
      {targets.map((p) => <Chip key={p} on={ui.qTo === p} onClick={() => setUi({ ...ui, qTo: p, topic: null })}>{nm(p)}</Chip>)}
      {ui.qTo && <div style={{ marginTop: 6 }}>{BOT.questionsFor(T, ui.qTo).map((t) => <Chip key={t.id} on={ui.topic === t.id} onClick={() => setUi({ ...ui, topic: t.id })}>{t.title}</Chip>)}</div>}
      {ui.qTo && ui.topic && BOT.questionsFor(T, ui.qTo).find((t) => t.id === ui.topic).questions.map((q) => (
        <Phrase key={q.id} es={q.es} ru={q.ru} onClick={() => {
          T.answered.push(ui.qTo);
          T.feed.push({ who: ME, to: ui.qTo, es: q.es, ru: q.ru, kind: "ask", circle: g.circle });
          const a = BOT.botAnswer(T, ui.qTo, q.id, ME); push(ui.qTo, a.es, "", "answer");
          setUi({ ...ui, asked: true });
        }} />
      ))}
    </Card>
  );
  return (
    <Page>{header}<Feed />
      {!said && <Card style={{ borderColor: C.raspberry, borderWidth: 2 }}><H>🎤 Твоя очередь{iAmGhost ? " · фантом" : ""}</H>{iAmGhost && <div style={{ color: C.inkSoft, fontSize: 14, marginBottom: 6 }}>{GHOST_HINT}</div>}<div style={{ color: C.inkSoft, fontSize: 14, marginBottom: 6 }}>Выбери фразу, проговори её вслух и нажми.</div>{speechBlock}</Card>}
      {askBlock}
      {said && (!canAsk || ui.asked) && <Btn onClick={next}>Дальше ▶</Btn>}
    </Page>
  );
}
