// ============================================================
// «Мафия» · ТРЕНИРОВКА: интерфейс перенесённых из Taller упражнений (Оксана 02.12.2026).
// Хроника ночи и ser/estar с прилагательными — текст с пропусками; рамка довода — слоты.
// Логика — src/mafiaTrainExtra.js. Только тренировка, не живая игра.
// ============================================================
import React, { useState } from "react";
import { TapText } from "./MafiaRules.jsx";
import * as X from "./mafiaTrainExtra.js";
import { StarLine, SkipBtn, SKIPPED } from "./MafiaTrainPlus.jsx";

const INK = "#14221d", SOFT = "#4a6558", DEEP = "#206348", RED = "#d8342c", LINE = "#c1d0c2", MINT = "#e3f6ef";
const optBtn = (state) => ({ fontSize: 19, minWidth: 80, minHeight: 46, borderRadius: 12, border: `1.5px solid ${state === "no" ? RED : state === "yes" ? DEEP : LINE}`, background: state === "yes" ? DEEP : "#fff", color: state === "yes" ? "#fff" : state === "no" ? RED : INK, fontWeight: 700, cursor: "pointer", padding: "4px 12px" });
const shuffle = (a) => [...a].sort(() => Math.random() - 0.5);
const gapSt = (now) => ({ display: "inline-block", minWidth: 56, borderBottom: `3px dashed ${DEEP}`, textAlign: "center", background: now ? MINT : "transparent", fontWeight: 800, padding: "0 4px" });
const Note = ({ children }) => <div style={{ background: MINT, borderLeft: `4px solid ${DEEP}`, padding: "6px 10px", fontSize: 14, margin: "6px 0", borderRadius: "0 10px 10px 0" }}>{children}</div>;

// Текст с пропусками [ok|alt|alt:правило] — пропуски по очереди
export function MultiGap({ title, sub, text, rule, onDone }) {
  const [parts] = useState(() => X.parseGaps(text).map((p) => (typeof p === "string" ? p : { ...p, opts: shuffle(p.opts) })));
  const gaps = parts.filter((p) => typeof p !== "string");
  const [g, setG] = useState(0), [errs, setErrs] = useState(0), [bad, setBad] = useState(null), [hint, setHint] = useState("");
  const done = g >= gaps.length;
  let k = 0;
  return <section className="mf-card" style={{ borderColor: DEEP, borderWidth: 2 }}>
    <h2 className="mf-label">{title}</h2>
    {sub && <div style={{ fontSize: 14, color: SOFT, marginBottom: 6 }}>{sub}</div>}
    <StarLine errs={errs} />
    <div lang="es" style={{ fontSize: 20, lineHeight: 1.75 }}>
      {parts.map((p, i) => {
        if (typeof p === "string") return <TapText key={i} text={p} />;
        const j = k++;
        return j < g ? <span key={i} style={{ ...gapSt(false), color: DEEP }}>{p.ok}</span> : <span key={i} style={gapSt(j === g)}>…</span>;
      })}
    </div>
    {!done && <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "10px 0" }}>{gaps[g].opts.map((o) => <button key={o} style={optBtn(bad === o ? "no" : "")} onClick={() => {
      if (o === gaps[g].ok) { setG(g + 1); setBad(null); setHint(""); } else { setBad(o); setErrs(errs + 1); setHint(rule || gaps[g].rule); }
    }}>{o}</button>)}</div>}
    {hint && <Note>{hint}</Note>}
    {done && <><div style={{ fontSize: 14, color: SOFT, margin: "6px 0" }}>🗣 Прочитай текст вслух целиком.</div><button className="mf-btn" onClick={() => onDone(errs)}>Дальше ▶</button></>}
    {!done && <SkipBtn onSkip={() => onDone(SKIPPED)} />}
  </section>;
}

// Рамка довода: каждый пропуск — решение (человек, улика, форма)
export function FrameTask({ T, kind, onDone, onCancel }) {
  const [v, setV] = useState([]), [errs, setErrs] = useState(0), [tries, setTries] = useState(0), [bad, setBad] = useState(null), [hint, setHint] = useState("");
  const [order] = useState(() => ({}));
  const parts = X.frameParts(T, kind, v), slots = parts.filter((p) => typeof p !== "string");
  const done = v.length >= slots.length, cur = slots[v.length];
  const opts = cur ? (order[v.length] = order[v.length] || shuffle(cur.opts)) : [];
  const sentence = () => { let k = 0; return parts.map((p) => (typeof p === "string" ? p : v[k++])).join(""); };
  let k = 0;
  return <section className="mf-card" style={{ borderColor: DEEP, borderWidth: 2 }}>
    <h2 className="mf-label">🗣 Мой довод · {X.FRAME_HEAD[kind]}</h2>
    <div style={{ fontSize: 14, color: SOFT, marginBottom: 6 }}>Каждый пропуск — твоё решение: смотри на карты и в свою таблицу.</div>
    <StarLine errs={errs} />
    <div lang="es" style={{ fontSize: 20, lineHeight: 1.75 }}>
      {parts.map((p, i) => {
        if (typeof p === "string") return <TapText key={i} text={p} />;
        const j = k++;
        return j < v.length ? <span key={i} style={{ ...gapSt(false), color: DEEP }}>{v[j]}</span> : <span key={i} style={gapSt(j === v.length)}>…</span>;
      })}
    </div>
    {!done && <><div style={{ fontSize: 14, color: SOFT, marginTop: 8 }}>{cur.ask}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "8px 0" }}>{opts.map((o) => <button key={o} style={optBtn(bad === o ? "no" : tries >= 3 && cur.ok(o) === true ? "yes" : "")} onClick={() => {
        const r = cur.ok(o);
        if (r === true) { setV([...v, o]); setBad(null); setHint(""); setTries(0); } else { setBad(o); setErrs(errs + 1); setTries(tries + 1); setHint(r); }
      }}>{o}</button>)}</div></>}
    {hint && <Note>{hint}</Note>}
    {done ? <><div style={{ fontSize: 14, color: SOFT, margin: "6px 0" }}>🗣 Это твой довод. Скажи его вслух — он попадёт в историю.</div><button className="mf-btn" onClick={() => onDone(errs, sentence(), v)}>▶ Сказал(а)</button></>
      : onCancel && <button className="mf-btn is-line" onClick={onCancel}>← Другая фраза</button>}
  </section>;
}
