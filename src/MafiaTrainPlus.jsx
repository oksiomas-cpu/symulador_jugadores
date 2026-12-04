// ============================================================
// «Мафия» · ТРЕНИРОВКА: стол с метками, таблица выводов, упражнения (интерфейс).
// Решение Оксаны 01.12.2026. Логика — src/mafiaDeduce.js. Только тренировка, не живая игра.
// ============================================================
import React, { useState } from "react";
import { Avatar } from "./mafia-ui.jsx";
import { TapText } from "./MafiaRules.jsx";
import * as D from "./mafiaDeduce.js";

const INK = "#14221d", SOFT = "#4a6558", DEEP = "#206348", RED = "#d8342c", LINE = "#c1d0c2", MINT = "#e3f6ef", GOLD = "#fff4d6";
const ROLE_COL = { mafia: ["🔫", "Мафия"], doctor: ["🩺", "Доктор"], detective: ["🕵️", "Детектив"], civil: ["🏠", "Мирный"] };

const dot = (bg, extra = {}) => ({ display: "inline-grid", placeItems: "center", width: 20, height: 20, borderRadius: "50%", background: bg, color: "#fff", font: "800 12px system-ui, sans-serif", ...extra });
const HIT = "#6b4a3a"; // общая метка живой игры: выстрел мафии и подозрение детектива выглядят одинаково
const tachado = <i style={{ position: "absolute", left: -3, right: -3, top: 9, height: 3, background: INK, transform: "rotate(-40deg)" }} />;
export function MarkIcon({ t }) {
  // Живая игра (Оксана 04.12): по метке не видно, кто её поставил — мафия или детектив
  if (t === "h") return <i title="выстрел: мафии или детектива — не видно" style={dot(HIT)} />;
  if (t === "hs") return <span title="выстрел, но доктор защитил" style={{ display: "inline-flex", gap: 2 }}><i style={{ ...dot(HIT), position: "relative", opacity: 0.75 }}>{tachado}</i><i style={dot(DEEP, { fontSize: 16 })}>+</i></span>;
  if (t === "w") return <i title="рана: выстрел мафии" style={dot(RED)} />;
  if (t === "p") return <i title="доктор защитил" style={dot(DEEP, { fontSize: 16 })}>+</i>;
  if (t === "saved") return <span title="выстрел мафии, но доктор спас" style={{ display: "inline-flex", gap: 2 }}><i style={{ ...dot(RED), position: "relative", opacity: 0.75 }}><i style={{ position: "absolute", left: -3, right: -3, top: 9, height: 3, background: INK, transform: "rotate(-40deg)" }} /></i><i style={dot(DEEP, { fontSize: 16 })}>+</i></span>;
  if (t === "d") return <i title="метка детектива" style={dot(INK)}>D</i>;
  return <i title="метка города" style={dot(INK, { borderRadius: 4 })}>C</i>;
}
export function MarksLegend({ live }) {
  if (live) return <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 12px", fontSize: 13, color: SOFT, margin: "6px 0 2px" }}>
    <span><MarkIcon t="h" /> выстрел (мафии или детектива — не видно)</span><span><MarkIcon t="p" /> доктор защитил</span><span><MarkIcon t="hs" /> выстрел, но доктор защитил</span>
    <span><MarkIcon t="c" /> подозрение города (три = один выстрел)</span><span><i style={{ display: "inline-block", width: 11, height: 11, border: `2px solid ${SOFT}`, borderRadius: 3, background: GOLD }} /> голос</span>
  </div>;
  return <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 12px", fontSize: 13, color: SOFT, margin: "6px 0 2px" }}>
    <span><MarkIcon t="w" /> рана</span><span><MarkIcon t="p" /> доктор защитил</span><span><MarkIcon t="saved" /> выстрел, но доктор спас</span>
    <span><MarkIcon t="d" /> метка детектива</span><span><MarkIcon t="c" /> метка города</span><span><i style={{ display: "inline-block", width: 11, height: 11, border: `2px solid ${SOFT}`, borderRadius: 3, background: GOLD }} /> голос</span>
  </div>;
}
// Стол тренировки: у каждого видны все метки и голоса последнего голосования
export function MarkStrip({ T, identities, current }) {
  const g = T.g, votes = D.lastVotes(g);
  return <section className="mf-card" style={{ padding: "8px 8px 6px" }}>
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(g.players.length, 7)}, minmax(0,1fr))`, gap: 4 }}>
      {g.players.map((p) => {
        const ghost = g.ghosts.includes(p.id), mk = D.marksOf(g, p.id), v = votes[p.id] || 0;
        return <div key={p.id} style={{ textAlign: "center", minWidth: 0, borderRadius: 10, padding: "4px 1px", outline: current === p.id ? `2px solid ${DEEP}` : "none", opacity: ghost ? 0.55 : 1 }}>
          <Avatar identity={identities[p.id]} ghost={ghost} />
          <div style={{ fontSize: 12, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{T.names[p.id]}{p.id === "me" ? " (ты)" : ""}</div>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 2, minHeight: 20 }}>{mk.map((t, i) => <MarkIcon key={i} t={t} />)}</div>
          {v > 0 && <div style={{ display: "flex", justifyContent: "center", gap: 2, marginTop: 3 }}>{Array.from({ length: v }, (_, i) => <i key={i} style={{ width: 10, height: 10, border: `2px solid ${SOFT}`, borderRadius: 3, background: GOLD }} />)}</div>}
          {ghost && <div style={{ fontSize: 11, color: SOFT }}>выбыл</div>}
        </div>;
      })}
    </div>
    <MarksLegend />
  </section>;
}

// ---------- таблица выводов ----------
export function DedTable({ T, big, onChange, marks = {} }) {
  const g = T.g, me = "me", R = D.roleList(g.size), F = D.fixedSet(g, me);
  T.tbl = T.tbl || {};
  const fs = big ? 20 : 15;
  return <table style={{ width: "100%", borderCollapse: "collapse", fontSize: fs }}>
    <thead><tr><th />{R.map((r) => <th key={r} style={{ fontSize: big ? 14 : 12, color: SOFT, padding: 2 }}>{ROLE_COL[r][0]}<br />{ROLE_COL[r][1]}</th>)}</tr></thead>
    <tbody>{g.players.map((p) => <tr key={p.id} style={{ borderTop: `1px solid ${LINE}` }}>
      <td style={{ fontWeight: 700, padding: "3px 4px", whiteSpace: "nowrap", textDecoration: g.ghosts.includes(p.id) ? "line-through" : "none" }}>{T.names[p.id]}</td>
      {R.map((r) => {
        const k = p.id + ":" + r, mine = p.id === me && g.roles[me] === r, fx = F.has(k) || mine;
        const v = mine ? "✓" : F.has(k) ? "✗" : T.tbl[k] || "";
        const bg = v === "✓" ? (fx ? MINT : DEEP) : v === "✗" ? MINT : v === "?" ? GOLD : "#fff";
        return <td key={r} style={{ padding: 2, textAlign: "center" }}>
          <button disabled={fx} aria-label={`${T.names[p.id]} ${ROLE_COL[r][1]}`} onClick={() => { T.tbl[k] = v === "" ? "✗" : v === "✗" ? "?" : v === "?" ? "✓" : ""; onChange && onChange(); }}
            style={{ width: "100%", minHeight: big ? 46 : 36, borderRadius: 10, border: `1.5px ${fx ? "dashed" : "solid"} ${LINE}`, background: bg, color: v === "✓" && !fx ? "#fff" : INK, fontSize: big ? 22 : 17, opacity: fx ? 0.65 : 1, cursor: fx ? "default" : "pointer",
              boxShadow: marks[k] === "bad" ? `0 0 0 3px ${RED}` : marks[k] === "miss" ? `0 0 0 3px ${DEEP}` : "none" }}>{v || "·"}</button>
        </td>;
      })}
    </tr>)}</tbody>
  </table>;
}
export function DedCard({ T, rerender }) {
  return <details className="mf-card" style={{ padding: "10px 12px" }}>
    <summary style={{ cursor: "pointer", fontWeight: 700, color: DEEP }}>🧮 Моя таблица выводов</summary>
    <DedTable T={T} onChange={rerender} />
    <div style={{ fontSize: 13, color: SOFT, marginTop: 4 }}>Нажимай на клетку: ✗ — точно нет, ? — подозреваю, ✓ — точно да. Таблица твоя: ошибаться можно.</div>
  </details>;
}
// Шаг «Что мы знаем?» после действия: таблица крупно, проверка по желанию
export function DeduceStep({ T, onNext }) {
  const [, bump] = useState(0), [marks, setMarks] = useState({}), [msg, setMsg] = useState(null);
  const check = () => {
    const { miss, bad } = D.checkTable(T.g, "me", T.tbl || {});
    const m = {}; bad.forEach((k) => { m[k] = "bad"; }); miss.forEach((k) => { m[k] = "miss"; });
    setMarks(m);
    if (!miss.length && !bad.length) { setMsg("✅ Всё верно: твоя таблица совпадает с картами."); T.stars = (T.stars || 0) + 1; }
    else setMsg(`${bad.length ? "Красные клетки — без доказательства на картах (лучше «?»). " : ""}${miss.length ? `Можно ещё отметить ✗: ${miss.length} — они обведены зелёным.` : ""}`);
  };
  return <section className="mf-card">
    <h2 className="mf-label">🧮 Что мы знаем теперь?</h2>
    <div style={{ background: MINT, borderLeft: `4px solid ${DEEP}`, borderRadius: "0 12px 12px 0", padding: "8px 12px", fontSize: 15, marginBottom: 8 }}>
      <div><MarkIcon t="w" /> / <MarkIcon t="saved" /> В кого стреляла мафия — тот не мафия.</div>
      <div><MarkIcon t="p" /> Кого доктор защитил в первом действии — тот не доктор (себя тогда защищать нельзя).</div>
      <div><MarkIcon t="d" /> У кого метка детектива — тот не детектив.</div>
      <div>🚪 Выбывший называет свою роль.</div>
    </div>
    <DedTable T={T} big marks={marks} onChange={() => { setMarks({}); bump((x) => x + 1); }} />
    {msg && <div style={{ marginTop: 8, fontSize: 15 }}>{msg}</div>}
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
      <button className="mf-btn" onClick={onNext}>Дальше →</button>
      <button className="mf-btn is-line" onClick={check}>🔍 Проверить мою таблицу</button>
    </div>
  </section>;
}

// ---------- упражнения ----------
const optBtn = (state) => ({ fontSize: 19, minWidth: 92, minHeight: 46, borderRadius: 12, border: `1.5px solid ${state === "no" ? RED : state === "yes" ? DEEP : LINE}`, background: state === "yes" ? DEEP : "#fff", color: state === "yes" ? "#fff" : state === "no" ? RED : INK, fontWeight: 700, cursor: "pointer", padding: "6px 12px" });
// Пропуск ser / estar / hay (mode "gap") или «найди ошибку» (mode "err") в реплике бота
// Очки (Оксана 02.12): звезда за задание без ошибок; ошибка — звезда за это задание сразу пропадает на глазах.
export function StarLine({ errs }) {
  return <div style={{ fontSize: 14, fontWeight: 700, margin: "4px 0 8px", color: errs ? RED : DEEP }}>{errs ? "✖ Ошибка — звезда за это задание пропала" : "⭐ Без ошибок — +1 звезда"}</div>;
}
// Пропуск по желанию (Оксана 02.12): за пропущенное задание звезды нет.
export function SkipBtn({ onSkip }) {
  return <button className="mf-btn is-line" style={{ marginTop: 10 }} onClick={onSkip}>⏭ Пропустить (без звезды)</button>;
}
export const SKIPPED = 99;
export function GapTask({ who, es, mode, onDone }) {
  const [gp] = useState(() => D.gapify(es));
  const [wrong] = useState(() => gp && gp.options[1 + Math.floor(Math.random() * (gp.options.length - 1))]);
  const [found, setFound] = useState(mode !== "err"), [ok, setOk] = useState(false), [errs, setErrs] = useState(0), [bad, setBad] = useState(null), [hint, setHint] = useState("");
  if (!gp) return null;
  const opts = [...gp.options].sort();
  const words = (t) => t.split(/(\s+)/).map((w, i) => /\S/.test(w) ? <span key={i} onClick={() => { if (!found) { setErrs(errs + 1); setHint("Это слово верное. Ищи форму ser, estar или haber."); } }} style={{ cursor: found ? "default" : "pointer" }}>{w}</span> : w);
  return <section className="mf-card" style={{ borderColor: DEEP, borderWidth: 2 }}>
    <h2 className="mf-label">{mode === "err" ? "🔍 Найди ошибку" : "✏️ Ser, estar или hay?"}</h2>
    <StarLine errs={errs} />
    <div style={{ fontSize: 14, color: SOFT, marginBottom: 6 }}>{mode === "err" ? `${who} оговорился: одна форма ser / estar / haber неверная. Нажми на неё и исправь.` : `Реплика ${who}: вставь нужную форму и проговори фразу вслух.`}</div>
    <div lang="es" style={{ fontSize: 21, lineHeight: 1.7 }}>
      {ok ? <TapText text={es} /> : <>{found && mode !== "err" ? <TapText text={gp.before} /> : words(gp.before)}
        {found ? <span style={{ display: "inline-block", minWidth: 60, borderBottom: `3px dashed ${DEEP}`, textAlign: "center", background: MINT, fontWeight: 800 }}>…</span>
          : <span onClick={() => { setFound(true); setHint(""); }} style={{ cursor: "pointer" }}>{wrong}</span>}
        {found && mode !== "err" ? <TapText text={gp.after} /> : words(gp.after)}</>}
    </div>
    {!ok && found && <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "10px 0" }}>{opts.map((o) => <button key={o} style={optBtn(bad === o ? "no" : "")} onClick={() => { if (o === gp.answer) { setOk(true); setHint(""); } else { setBad(o); setErrs(errs + 1); setHint(gp.rule); } }}>{o}</button>)}</div>}
    {hint && <div style={{ background: MINT, borderLeft: `4px solid ${DEEP}`, padding: "6px 10px", fontSize: 14, margin: "6px 0", borderRadius: "0 10px 10px 0" }}>{hint}</div>}
    {ok && <><div style={{ fontSize: 14, color: SOFT, margin: "6px 0" }}>🗣 Проговори фразу вслух.</div><button className="mf-btn" onClick={() => onDone(errs)}>Дальше ▶</button></>}
    {!ok && <SkipBtn onSkip={() => onDone(SKIPPED)} />}
  </section>;
}
// Конструктор своей фразы: плашки + лишние формы; неверные — красным, верные — зелёным
export function Builder({ es, ru, onDone, onCancel }) {
  const [tl] = useState(() => D.tilesFor(es));
  const [placed, setPlaced] = useState([]), [mark, setMark] = useState(false), [ok, setOk] = useState(false), [errs, setErrs] = useState(0), [msg, setMsg] = useState("");
  const toks = tl.tokens;
  const check = () => {
    if (placed.map((p) => p.t).join(" ") === toks.join(" ")) { setOk(true); setMark(false); setMsg("✅ ¡Perfecto!"); return; }
    const e = errs + 1; setErrs(e); setMark(true);
    if (e >= 3) { const used = new Set(); setPlaced(toks.map((t) => { const x = tl.tiles.find((y) => y.t === t && !used.has(y.i)); used.add(x.i); return x; })); setOk(true); setMark(false); setMsg("Вот так звучит фраза. Прочитай её внимательно."); return; }
    const bad = placed.some((p, j) => p.t !== toks[j]);
    setMsg(bad ? "Красные слова стоят не там — нажми на них, они вернутся вниз. Зелёные — на месте." : `Всё верно, не хватает слов: ${toks.length - placed.length}.`);
  };
  const tileSt = (c) => ({ fontSize: 19, fontWeight: 700, padding: "6px 12px", minHeight: 44, borderRadius: 12, border: `1.5px solid ${c === "no" ? RED : DEEP}`, background: c === "good" ? MINT : c === "no" ? "#fde8e6" : "#fff", color: c === "no" ? RED : INK, cursor: "pointer" });
  return <section className="mf-card" style={{ borderColor: DEEP, borderWidth: 2 }}>
    <h2 className="mf-label">🧩 Собери свою фразу</h2>
    <StarLine errs={errs} />
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center", minHeight: 56, padding: 8, border: `2px dashed ${LINE}`, borderRadius: 14, fontSize: 19 }}>
      {tl.pre && <b style={{ color: SOFT }}>{tl.pre}</b>}
      {placed.map((p, j) => <button key={p.i} disabled={ok} style={tileSt(mark ? (p.t === toks[j] ? "good" : "no") : "")} onClick={() => { setPlaced(placed.filter((x) => x.i !== p.i)); setMark(false); }}>{p.t}</button>)}
      {tl.post && <b>{tl.post}</b>}
    </div>
    {!ok && <><div style={{ fontSize: 14, color: SOFT, margin: "6px 0" }}>Расставь слова по порядку. Осторожно: есть лишние формы.</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{tl.tiles.filter((t) => !placed.includes(t)).map((t) => <button key={t.i} style={{ ...tileSt(""), background: MINT, border: `1.5px solid ${LINE}` }} onClick={() => { setPlaced([...placed, t]); setMark(false); }}>{t.t}</button>)}</div>
      <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}><button className="mf-btn" disabled={!placed.length} onClick={check}>Проверить</button>{onCancel && <button className="mf-btn is-line" onClick={onCancel}>← Другая фраза</button>}</div></>}
    {msg && <div style={{ marginTop: 8, fontSize: 15 }}>{msg}</div>}
    {ok && <><div style={{ fontSize: 14, color: SOFT, margin: "6px 0" }}>🗣 Скажи фразу вслух — она попадёт в историю.</div><button className="mf-btn" onClick={() => onDone(errs)}>▶ Сказал(а)</button></>}
  </section>;
}
// Одно упражнение «что мы знаем»: верно/неверно, имя в пропуск, «почему»
export function ConfirmTask({ task, T, onDone }) {
  const [state, setState] = useState({}), [done, setDone] = useState(false), [errs, setErrs] = useState(0), [note, setNote] = useState("");
  const finish = (n) => { setDone(true); setNote(n); };
  const wrong = (key, n) => { setState({ ...state, [key]: "no" }); setErrs(errs + 1); setNote(n); };
  let body;
  if (task.kind === "tf") body = <><div lang="es" style={{ fontSize: 21 }}><TapText text={task.es} /></div>
    <div style={{ display: "flex", gap: 10, marginTop: 10 }}>{[[true, "✅ Верно"], [false, "❌ Неверно"]].map(([v, l]) => <button key={l} disabled={done} style={optBtn(state[l] || (done && v === task.ok ? "yes" : ""))} onClick={() => v === task.ok ? finish(task.expl) : wrong(l, "Посмотри ещё раз на карты и таблицу.")}>{l}</button>)}</div></>;
  else if (task.kind === "name") body = <><div lang="es" style={{ fontSize: 21 }}><span style={{ display: "inline-block", minWidth: 60, borderBottom: `3px dashed ${DEEP}`, background: MINT }}>{state.pick ? T.names[state.pick] : "…"}</span> <TapText text={task.tpl} /></div>
    <div style={{ fontSize: 14, color: SOFT, margin: "6px 0" }}>Кто подходит в пропуск? Верных ответов может быть несколько.</div>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{T.g.players.filter((p) => p.id !== "me").map((p) => <button key={p.id} disabled={done} style={optBtn(state[p.id] || (state.pick === p.id ? "yes" : ""))} onClick={() => task.valid[p.id] ? (setState({ ...state, pick: p.id }), finish(`Да: ${task.valid[p.id]}.`)) : wrong(p.id, "Этого пока не доказать по картам.")}>{T.names[p.id]}</button>)}</div></>;
  else body = <><div lang="es" style={{ fontSize: 21 }}><TapText text={task.es} /></div>
    <div style={{ display: "grid", gap: 6, marginTop: 10 }}>{task.options.map((o) => <div key={o} style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "space-between", border: `1.5px solid ${state[o] === "no" ? RED : done && o === task.good ? DEEP : LINE}`, borderRadius: 12, padding: "6px 6px 6px 12px", background: done && o === task.good ? MINT : "#fff" }}>
      <span lang="es"><TapText text={o} /></span><button disabled={done} style={{ ...optBtn(""), fontSize: 15, minWidth: 0 }} onClick={() => o === task.good ? finish("") : wrong(o, "Это не доказательство. Ищи правило игры.")}>Выбрать</button></div>)}</div></>;
  return <section className="mf-card" style={{ borderColor: DEEP, borderWidth: 2 }}>
    <h2 className="mf-label">🧠 Что мы знаем</h2><StarLine errs={errs} />{body}
    {note && <div style={{ marginTop: 8, fontSize: 15 }}>{note}</div>}
    {done ? <button className="mf-btn" style={{ marginTop: 10 }} onClick={() => onDone(errs)}>Дальше →</button> : <SkipBtn onSkip={() => onDone(SKIPPED)} />}
  </section>;
}
