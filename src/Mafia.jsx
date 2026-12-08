// ============================================================
// «Мафия» — пульт игрока (?mafia). Пульт ведущего — в общем пульте ведущего (репо ciudad-host).
// Игрок попадает сюда из обычного входа «живой игры» по коду комнаты.
// Сервер: api/mafia.js · логика: api/_mafiaEngine.js · тексты: src/mafiaTexts.js
// Опрос состояния раз в 2 секунды; после перезагрузки страницы пульт
// возвращается в партию (код и ключ лежат на устройстве).
// ============================================================
import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { Art, Avatar, CityButton, Marks, Seat, playerIdentity } from "./mafia-ui.jsx";
import { RulesButton, GameWords, TapText, SayRow, SAY_HINT } from "./MafiaRules.jsx";
import { topicsForCircle } from "./mafiaTexts.js";
import { MarkIcon, MarksLegend } from "./MafiaTrainPlus.jsx";
import { VISITKA, SPEECHES, GHOST_PHRASES, OPEN_MAFIA_PHRASES, QUESTION_TOPICS, ROLE_HINTS, GHOST_HINT, MARKS_HINT, MOVES, REASONS_SUPPORT, REASONS_ACCUSE, ABOUT_MARKS, ELIMINATION, REVEAL, REVEAL_BY_ROLE, SELF_DEFENSE } from "./mafiaTexts.js";

const C = {
  cream: "#edf5ee", creamDeep: "#e0eee3", card: "#FFFFFF",
  ink: "#173c30", inkSoft: "#465f54",
  gold: "#669681", goldDeep: "#315d4b", goldSoft: "#d9ebde",
  raspberry: "#356d55", raspberryDeep: "#25503d",
  emerald: "#27654b", emeraldDeep: "#214f3e", line: "#bfd2c2", ghost: "#8C8C99",
};
const SERIF = "system-ui, sans-serif";
const ROLE = {
  mafia: { name: "Мафия", color: C.raspberry },
  doctor: { name: "Доктор", color: C.emerald },
  detective: { name: "Детектив", color: C.goldDeep },
  civil: { name: "Мирный", color: C.inkSoft },
};
const NEEDS = { 3: 1, 4: 2, 5: 2, 6: 3, 7: 4 };
const SECRET_Q = { mafia: "в кого стреляешь?", doctor: "кого защищаешь?", detective: "в кого стреляешь?", civil: "кто, по-твоему, мафия?" };

async function api(payload) {
  try {
    const r = await fetch("/api/mafia", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    return await r.json();
  } catch (e) { return { ok: false, error: "Нет связи — пробуем ещё раз", offline: true }; }
}
const load = (k) => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } };
const save = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch (e) { /* приватный режим */ } };

// ---------- общие кусочки ----------
const Page = ({ children, quiet }) => <div className="mf-page"><main className="mf-wrap"><CityButton quiet={quiet} />{children}</main></div>;
const Card = ({ children, style }) => <section className="mf-card" style={style}>{children}</section>;
const H = ({ children }) => <h2 className="mf-label">{children}</h2>;
function Btn({ children, onClick, disabled, kind = "main", style }) {
  return <button className={`mf-btn ${kind === "line" || kind === "soft" ? "is-line" : ""}`} onClick={onClick} disabled={disabled} style={style}>{children}</button>;
}
const Empty = () => <div style={{ color: C.inkSoft, fontStyle: "italic" }}>Текст появится позже.</div>;
// Род говорящего: игрок выбирает один раз в пульте (решение Оксаны 28.11), хранится на устройстве.
// {муж.|жен.} → нужная форма; пока род не выбран — «муж./жен.».
const GenderCtx = createContext(null);
const genderize = (t, gen) => String(t).replace(/\{([^|{}]*)\|([^|{}]*)\}/g, (_, m, f) => gen === "m" ? m : gen === "f" ? f : `${m}/${f}`);
// onPick: если задан, фразы — кнопки (нажал → фраза в общей истории разговора).
function List({ items, onPick, picked, label }) {
  const gen = useContext(GenderCtx);
  const g = (t) => genderize(t, gen);
  // Русского перевода под фразой нет (Оксана, 30.11): каждое слово нажимается — перевод и «+ Mi diccionario».
  const body = (t) => typeof t === "string" ? <TapText text={g(t)} /> : <div style={{ fontWeight: 600 }}><TapText text={g(t.es)} /></div>;
  if (!items || !items.length) return <Empty />;
  if (onPick) return <div>{items.map((t, i) => {
    const es = g(typeof t === "string" ? t : t.es), ru = typeof t === "string" ? "" : (t.ru || "");
    const on = picked && picked.includes(es);
    return <div key={i} style={{ margin: "6px 0" }}><SayRow es={es} onSay={() => onPick(es, ru)} done={!!on} label={label} /></div>;
  })}</div>;
  return <div>{items.map((t, i) => <div key={i} style={{ padding: "8px 0", borderBottom: i < items.length - 1 ? `1px dashed ${C.line}` : "none" }}>{body(t)}</div>)}</div>;
}

// Общая история разговора: раскрывается сверху (пожелание Оксаны 29.11).
// Открытые карты (Оксана 02.12): в живой игре у всех на картах видны метки, как в игре в классе и в тренировке.
// Тайна: кто стрелял, кто за кого голосовал, догадки мирных, роли.
// Оксана 04.12: выстрел мафии и подозрение детектива на столе — одна общая метка, от кого — не видно.
function LiveTable({ table, players, meId, speakerId }) {
  if (!table) return null;
  const n = players.length;
  return <section className="mf-card" style={{ padding: "8px 8px 6px", marginBottom: 12 }}>
    <div style={{ fontSize: 13, fontWeight: 700, color: C.inkSoft, marginBottom: 4 }}>Стол: метки у всех на картах</div>
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(n, 7)}, minmax(0,1fr))`, gap: 4 }}>
      {players.map((p, seat) => {
        const mk = table.marks[p.id] || [], v = table.votes[p.id] || 0;
        return <div key={p.id} style={{ textAlign: "center", minWidth: 0, borderRadius: 10, padding: "4px 1px", outline: speakerId === p.id ? `2px solid ${C.emerald}` : "none", opacity: p.ghost ? 0.55 : 1 }}>
          <Avatar identity={playerIdentity(p, seat)} ghost={p.ghost} />
          <div style={{ fontSize: 12, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}{p.id === meId ? " (ты)" : ""}</div>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 2, minHeight: 20 }}>{mk.map((t, i) => <MarkIcon key={i} t={t} />)}</div>
          {v > 0 && <div title="голоса последнего голосования" style={{ display: "flex", justifyContent: "center", gap: 2, marginTop: 3 }}>{Array.from({ length: v }, (_, i) => <i key={i} style={{ width: 10, height: 10, border: `2px solid ${C.inkSoft}`, borderRadius: 3, background: "#fff4d6" }} />)}</div>}
          {p.ghost && <div style={{ fontSize: 11, color: C.inkSoft }}>{p.openMafia ? "мафия, поймана" : "выбыл(а)"}</div>}
        </div>;
      })}
    </div>
    <MarksLegend live />
  </section>;
}

function TalkLog({ talk, players, circle }) {
  if (!talk || !talk.length) return null;
  const nm = (id) => nameIn(players, id);
  const line = (x, i) => <div key={i} style={{ padding: "4px 0", fontSize: 14 }}>
    <b>{x.kind === "ask" ? `${nm(x.who)} → ${nm(x.to)}` : x.kind === "answer" ? `${nm(x.who)} отвечает` : nm(x.who)}</b>
    <span style={{ color: C.inkSoft }}> (круг {x.circle})</span>: <TapText text={x.es} />
  </div>;
  return <details className="mf-card" style={{ padding: "10px 14px" }}>
    <summary style={{ cursor: "pointer", fontWeight: 700, color: C.goldDeep }}>💬 Разговор — кто что сказал ({talk.length})</summary>
    <div style={{ fontSize: 13, color: C.inkSoft, margin: "4px 0" }}>Здесь фразы, нажатые на пультах. Сказанное своими словами сюда не попадает.</div>
    {talk.map(line)}
  </details>;
}
function GenderPick({ gender, setGender }) {
  const b = (v, label) => <button onClick={() => setGender(v)} style={{ ...chip, fontSize: 16, padding: "8px 16px", background: gender === v ? C.goldSoft : "#fff", fontWeight: gender === v ? 700 : 400 }}>{label}</button>;
  return (
    <Card>
      <H>Как ты говоришь о себе</H>
      <div style={{ color: C.inkSoft, fontSize: 14, marginBottom: 8 }}>Фразы на пульте подстроятся: «Estoy tranquilo» или «Estoy tranquila».</div>
      <div style={{ display: "flex", gap: 8 }}>{b("m", "Я — он")}{b("f", "Я — она")}</div>
    </Card>
  );
}
// Таблица выводов игрока (Оксана 01.12): личное дело игрока — ✗ точно нет, ? подозреваю, ✓ точно да; ошибаться можно, пульт не проверяет.
const DED_ROLES = (size) => (size === 3 ? ["mafia", "doctor", "detective"] : ["mafia", "doctor", "detective", "civil"]);
const DED_COL = { mafia: ["🔫", "Мафия"], doctor: ["🩺", "Доктор"], detective: ["🕵️", "Детектив"], civil: ["🏠", "Мирный"] };
function LiveDed({ code, meId, role, size, players, mate }) {
  const key = `mafia_ded_${code}_${meId}`;
  const [tbl, setTbl] = useState(() => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; } });
  const put = (k, v) => { const t = { ...tbl, [k]: v }; setTbl(t); try { localStorage.setItem(key, JSON.stringify(t)); } catch (e) { /* ничего */ } };
  const R = DED_ROLES(size);
  // напарник-мафия и пойманная (открытая) мафия известны точно (две мафии на 7)
  const fixed = (id, r) => {
    if (id === meId) return r === role ? "✓" : "✗";
    const p = players.find((x) => x.id === id);
    if (id === mate || (p && p.openMafia)) return r === "mafia" ? "✓" : "✗";
    return role !== "civil" && r === role ? "✗" : null;
  };
  return <details className="mf-card" style={{ padding: "10px 12px" }}>
    <summary style={{ cursor: "pointer", fontWeight: 700, color: C.goldDeep }}>🧮 Моя таблица выводов</summary>
    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 15, marginTop: 6 }}>
      <thead><tr><th />{R.map((r) => <th key={r} style={{ fontSize: 12, color: C.inkSoft, padding: 2 }}>{DED_COL[r][0]}<br />{DED_COL[r][1]}</th>)}</tr></thead>
      <tbody>{players.map((p) => <tr key={p.id} style={{ borderTop: `1px solid ${C.line}` }}>
        <td style={{ fontWeight: 700, padding: "3px 4px", whiteSpace: "nowrap", textDecoration: p.ghost ? "line-through" : "none" }}>{p.name}{p.id === meId ? " (ты)" : ""}</td>
        {R.map((r) => { const k = p.id + ":" + r, fx = fixed(p.id, r), v = fx || tbl[k] || "";
          return <td key={r} style={{ padding: 2, textAlign: "center" }}><button disabled={!!fx} onClick={() => put(k, v === "" ? "✗" : v === "✗" ? "?" : v === "?" ? "✓" : "")}
            style={{ width: "100%", minHeight: 36, borderRadius: 10, border: `1.5px ${fx ? "dashed" : "solid"} ${C.line}`, background: v === "✓" ? (fx ? "#e3f6ef" : C.emerald) : v === "✗" ? "#e3f6ef" : v === "?" ? "#fff4d6" : "#fff", color: v === "✓" && !fx ? "#fff" : C.ink, fontSize: 17 }}>{v || "·"}</button></td>; })}
      </tr>)}</tbody>
    </table>
    <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 4 }}>Нажимай на клетку: ✗ — точно нет, ? — подозреваю, ✓ — точно да. Таблица твоя: её видишь только ты, ошибаться можно.</div>
  </details>;
}
const Sub = ({ children }) => <div style={{ marginTop: 14, marginBottom: 2, fontWeight: 700, color: C.goldDeep }}>{children}</div>;

const ACT_MARK = {
  mafia: { icon: "🎯", color: C.raspberry, q: "В кого стреляешь?" },
  doctor: { icon: "🛡", color: C.emerald, q: "Кого защищаешь?" },
  detective: { icon: "🔍", color: C.goldDeep, q: "В кого стреляешь?" },
  civil: { icon: "❓", color: C.inkSoft, q: "Кто, по-твоему, мафия?" },
};
function GameStyle() {
  return <style>{`
    @keyframes mPop { 0% { transform: scale(.2) rotate(-25deg); opacity: 0 } 65% { transform: scale(1.3) rotate(8deg); opacity: 1 } 100% { transform: scale(1) rotate(0) } }
    @keyframes mIn { from { transform: translateY(8px); opacity: 0 } to { transform: none; opacity: 1 } }
    .m-card { transition: transform .08s ease; }
    .m-card:active { transform: scale(.94); }
  `}</style>;
}
const artForMark = { "💬": "mark-question", "🗳": "mark-vote", "🎯": "mark-wound", "🛡": "mark-shield", "🔍": "mark-suspect", "❓": "mark-guess", "⚖️": "mark-revote" };
function GameCards({ players, roster, allowed, picked, onPick, mark, locked }) {
  return (
    <div className="mf-seats" style={{ opacity: locked ? 0.6 : 1 }}>
      {players.map((p) => (
        <div className="mf-player-choice" key={p.id}>
          <Seat name={p.name} identity={playerIdentity(p, roster.findIndex((member) => member.id === p.id))} ghost={p.ghost}
            selected={picked === p.id} disabled={locked || !allowed.includes(p.id)} onClick={() => onPick(p.id)} />
          {picked === p.id && artForMark[mark] && <span className="mf-seat-mark"><Art name={artForMark[mark]} size={26} /></span>}
        </div>
      ))}
    </div>
  );
}
function StepTitle({ n, icon, text, active }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "6px 0 10px" }}>
      <span style={{ width: 30, height: 30, borderRadius: "50%", background: active ? C.raspberry : C.line, color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 800 }}>{n}</span>
      <Art name={icon} size={31} />
      <span style={{ fontSize: 19, fontWeight: 800 }}>{text}</span>
    </div>
  );
}

function Queue({ order, idx, players, meId }) {
  return <div className={`mf-seats mf-table-strip${order.length === 7 ? " mf-table-strip-seven" : ""}`} aria-label="Очередь выступлений">
    {order.map((id, i) => {
      const seat = players.findIndex((p) => p.id === id);
      const p = players[seat];
      return <Seat key={id} name={`${i + 1}. ${p?.name || "?"}${id === meId ? " (ты)" : ""}`}
        identity={playerIdentity(p, seat)} ghost={p?.ghost} current={i === idx} />;
    })}
  </div>;
}
function BigSign({ icon, text, color, bg }) {
  return (
    <div style={{ background: bg, border: `2px solid ${color}`, borderRadius: 14, padding: "14px 16px", marginBottom: 14, display: "flex", alignItems: "center", gap: 14 }}>
      <Art name={icon} size={42} />
      <span style={{ fontSize: 20, fontWeight: 700, color }}>{text}</span>
    </div>
  );
}

const findQ = (qid) => { for (const t of QUESTION_TOPICS) for (const q of t.questions || []) if (q.id === qid) return { t, q }; return null; };
const nameIn = (players, id) => (players.find((p) => p.id === id) || {}).name || "?";
// «…» во фразе роли — место для имени игрока (Оксана 02.12: многоточия непонятны).
// Фразы с одним «…» после выбора игрока получают его имя; «… protecciones / sospechas» — это число, его не трогаем.
const NAME_GAP = (t) => { const es = typeof t === "string" ? t : t.es; return (es.match(/…/g) || []).length === 1 && !/… (protecciones|sospechas)/.test(es); };
function fillName(items, players, id) {
  if (!id) return items;
  const n = nameIn(players, id).replace(/ 🤖$/, "");
  const put = (x) => x.replace(/…\s*\./, n + ".").replace(/…/, n);
  return items.map((t) => (NAME_GAP(t) ? (typeof t === "string" ? put(t) : { ...t, es: put(t.es), ru: put(t.ru || "") }) : t));
}
function NamePick({ players, me, moveTo, setMoveTo, items }) {
  if (!items.some(NAME_GAP)) return null;
  return <>
    <div style={{ margin: "10px 0 4px", color: C.inkSoft, fontSize: 14 }}>«…» во фразе — это имя игрока. Выбери, про кого говоришь, — имя встанет во фразу.</div>
    <GameStyle /><GameCards roster={players} players={players.filter((p) => p.id !== me.id && !p.ghost)} allowed={players.map((p) => p.id)} picked={moveTo} onPick={setMoveTo} />
  </>;
}

function HistoryList({ history, players, roles }) {
  const nm = (id) => id ? nameIn(players, id) : "—";
  return (
    <div>
      {history.map((h) => (
        <div key={h.n} style={{ padding: "10px 0", borderBottom: `1px dashed ${C.line}`, fontSize: 15 }}>
          <b>Действие {h.n}</b> (после круга {h.circle || "?"})<br />
          🩺 защита: {nm(h.protect)} · 🔫 выстрел: {nm(h.shot)} · ⚫ чёрная метка: {nm(h.susp)}<br />
          🗳 город: {h.cityChoice ? nm(h.cityChoice) : (Object.keys(h.votes || {}).length ? "большинства нет" : "голосования не было")}
          {h.revote ? ` (переголосование: ${h.revote.candidates.map(nm).join(" / ")})` : ""}
          {h.guesses && Object.keys(h.guesses).length ? <><br />🏠 догадки мирных: {Object.keys(h.guesses).map((id) => `${nm(id)} → ${nm(h.guesses[id])}`).join(", ")}</> : null}
          {h.eliminated && h.eliminated.length ? <><br />👻 выбыл: {h.eliminated.map((id) => `${nm(id)} — ${ROLE[roles[id]].name}`).join(", ")}</> : null}
        </div>
      ))}
    </div>
  );
}

const VoteCount = ({ count, players, label }) => count && Object.keys(count).length
  ? <div style={{ fontSize: 15, color: C.inkSoft, marginTop: 5 }}>
      <b>{label}</b>
      {Object.keys(count).sort((a, b) => count[b] - count[a]).map((pid) => {
        const seat = players.findIndex((p) => p.id === pid);
        return <div className="mf-vote-row" key={pid}>
          <Avatar identity={playerIdentity(players[seat], seat)} />{nameIn(players, pid)}<b>{count[pid]}</b>
        </div>;
      })}
    </div>
  : null;
function ResultPublic({ result, players }) {
  if (!result) return null;
  return (
    <Card>
      <H>Итог действия {result.n}</H>
      <div style={{ fontSize: 20, lineHeight: 1.5 }}>
        <Art name="mark-vote" /> {!result.voteHeld ? "В первом действии голосования нет."
          : result.cityChoice ? <>Город выбрал: <b>{nameIn(players, result.cityChoice)}</b> — получает чёрную метку</>
          : result.tie ? "После переголосования снова поровну — метки нет."
          : "Большинства нет — метки нет."}
        <VoteCount count={result.voteCount} players={players} label="Голоса против" />
        <VoteCount count={result.revoteCount} players={players} label="Переголосование" />
        {result.eliminated.length
          ? result.eliminated.map((e) => <div key={e.id}><Art name="role-ghost" /> Выбывает <b>{e.name}</b> — <Art name={`role-${e.role}`} /> {ROLE[e.role].name}</div>)
          : (result.caught || []).length ? null : "Никто не выбыл."}
        {(result.caught || []).map((e) => <div key={"c" + e.id} style={{ fontWeight: 800 }}><Art name="role-mafia" /> Поймана мафия: <b>{e.name}</b>! Вторая мафия ещё за столом.</div>)}
      </div>
    </Card>
  );
}

// ============================================================
// ПУЛЬТ ИГРОКА
// ============================================================
export function MafiaPlayer() {
  const [gender, setGenderState] = useState(() => load("mafia_gender_v1"));
  const setGender = (v) => { save("mafia_gender_v1", v); setGenderState(v); };
  return <GenderCtx.Provider value={gender}><MafiaPlayerInner gender={gender} setGender={setGender} /></GenderCtx.Provider>;
}

function MafiaPlayerInner({ gender, setGender }) {
  const tg = typeof window !== "undefined" && window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initDataUnsafe && window.Telegram.WebApp.initDataUnsafe.user;
  const [conn, setConn] = useState(() => {
    // пробная партия: пульт ведущего открывает «мой пульт игрока» ссылкой с ключом
    try {
      const q = new URLSearchParams(window.location.search);
      if (q.get("code") && q.get("pid") && q.get("k")) {
        const c = { code: q.get("code"), playerId: q.get("pid"), key: q.get("k"), name: "" };
        save("mafia_player_v1", c);
        window.history.replaceState(null, "", `${window.location.pathname}?mafia`);
        return c;
      }
    } catch (e) { /* ничего */ }
    const saved = load("mafia_player_v1");
    // пришли с другим кодом (вышли в Город и вошли в новую партию) — старую не открываем
    try {
      const code = new URLSearchParams(window.location.search).get("code");
      if (saved && code && String(saved.code) !== code.trim()) return null;
    } catch (e) { /* ничего */ }
    return saved;
  });
  const [view, setView] = useState(null);
  const [code, setCode] = useState(() => { try { return new URLSearchParams(window.location.search).get("code") || ""; } catch (e) { return ""; } });
  const [name, setName] = useState(() => { try { const n = new URLSearchParams(window.location.search).get("name"); if (n) return n; } catch (e) { /* ничего */ } return (load("mafia_player_v1") || {}).name || (tg && tg.first_name) || ""; });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [vote, setVote] = useState(null);
  const [target, setTarget] = useState(null);
  const [showRole, setShowRole] = useState(false);
  const [topic, setTopic] = useState(null);
  const [askTo, setAskTo] = useState(null);
  // выступление с круга 3: открыт один раздел (как в тренировке), к нему выбранный игрок
  const [move, setMove] = useState(null);
  const [moveTo, setMoveTo] = useState(null);
  const stamp = useRef("");

  // переход из обычного входа «живой игры»: код и имя пришли в ссылке — входим сами
  useEffect(() => {
    if (conn) return;
    let q; try { q = new URLSearchParams(window.location.search); } catch (e) { return; }
    if (q.get("code") && q.get("name")) {
      join();
      q.delete("name");
      try { window.history.replaceState(null, "", `${window.location.pathname}?${q.toString()}`); } catch (e) { /* ничего */ }
    }
  }, []);

  async function join() {
    if (!code.trim() || !name.trim()) { setErr("Введи код игры и своё имя"); return; }
    setBusy(true); setErr("");
    const d = await api({ action: "join", code: code.trim(), name: name.trim() });
    setBusy(false);
    if (!d.ok) { setErr(d.error); return; }
    const c = { code: code.trim(), playerId: d.playerId, key: d.key, name: name.trim() };
    save("mafia_player_v1", c); setConn(c);
  }
  function leave() { save("mafia_player_v1", null); setConn(null); setView(null); }
  const send = async (payload) => {
    const d = await api({ ...payload, code: conn.code, playerId: conn.playerId, key: conn.key });
    if (d.view) setView(d.view);
    if (!d.ok && !d.offline) setErr(d.error || ""); else setErr("");
    return d;
  };

  useEffect(() => {
    if (!conn) return;
    let dead = false;
    const tick = async () => {
      const d = await api({ action: "state", code: conn.code, playerId: conn.playerId, key: conn.key, portraitGender: gender });
      if (dead) return;
      if (d.ok) setView(d.view);
      else if (d.gone || /не найдена/.test(d.error || "")) leave();
    };
    tick();
    const t = setInterval(tick, 2000);
    return () => { dead = true; clearInterval(t); };
  }, [conn && conn.code, conn && conn.playerId, gender]);

  // новый этап → сброс выбора
  useEffect(() => {
    if (!view) return;
    const s = `${view.stage}:${view.actionNo}:${view.circle}:${view.speakerIdx}`;
    if (s !== stamp.current) {
      stamp.current = s;
      setVote(view.myAct ? view.myAct.vote : null); setTarget(view.myAct ? view.myAct.target : null);
      setAskTo(null); setTopic(null); setMove(null); setMoveTo(null);
    }
  }, [view && view.stage, view && view.actionNo, view && view.circle, view && view.speakerIdx]);

  if (!conn) {
    return (
      <Page quiet>
        <header className="mf-header"><div><div className="mf-kicker">La Ciudad de los Sentidos</div><h1>Мафия</h1></div></header>
        <Card>
          <H>Вход в партию</H>
          <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" placeholder="Код игры" style={inp} />
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Твоё имя" style={inp} />
          {err && <div style={{ color: C.raspberry, marginTop: 8 }}>{err}</div>}
          <Btn onClick={join} disabled={busy}>Войти</Btn>
        </Card>
        <Card>
          <H>Тренировка с ботами</H>
          <div style={{ color: C.inkSoft, marginBottom: 6 }}>Сыграй партию одна или один против ботов: выбери роль, задавай вопросы, отвечай и ищи мафию.</div>
          <Btn kind="ok" onClick={() => { window.location.search = "?mafia=train"; }}>Тренироваться</Btn>
        </Card>
        <RulesButton wide />
      </Page>
    );
  }
  if (!view) return <Page><Card>Подключаемся к партии {conn.code}…</Card></Page>;

  const me = view.me || {};
  const players = (view.players || []).map((p) =>
    p.id === me.id && gender ? { ...p, portraitGender: gender } : p
  );
  const role = me.role;
  const speakerId = view.order ? view.order[view.speakerIdx] : null;
  const myTurn = view.stage === "circle" && speakerId === me.id;

  const header = (
    <div className="mf-header">
      <div><h1>Мафия</h1><div style={{ fontSize: 13, color: C.inkSoft }}>партия {view.code} · {me.name}</div></div>
      <div className="mf-header-controls">
      {gender && view.stage !== "end" && <button onClick={() => setGender(gender === "m" ? "f" : "m")} title="Сменить род в фразах" className="mf-choice mf-small">{gender === "m" ? "он" : "она"}</button>}
      {role && view.stage !== "end" && (
        <button onClick={() => setShowRole(!showRole)} className="mf-choice mf-small" aria-expanded={showRole}>
          {showRole ? <><Art name={`role-${role}`} size={28} /> {ROLE[role].name}</> : "Моя роль"}
        </button>
      )}
      </div>
    </div>
  );
  const headerWithRules = <>{header}<div style={{ display: "flex", justifyContent: "flex-end", margin: "-4px 0 8px" }}><RulesButton /></div>
    {["circle", "action", "revote", "result"].includes(view.stage) && <LiveTable table={view.table} players={players} meId={me.id} speakerId={view.stage === "circle" ? speakerId : null} />}
    {role && ["circle", "action", "revote", "result"].includes(view.stage) && <LiveDed code={view.code} meId={me.id} role={role} size={view.size} players={players} mate={view.mafia && view.mafia.partner} />}
    {["circle", "action", "revote", "result"].includes(view.stage) && <TalkLog talk={view.talk} players={players} />}</>;
  const myPicked = (view.talk || []).filter((x) => x.who === me.id && x.circle === view.circle).map((x) => x.es);
  const say = (kind, es, ru, to) => { if (!myPicked.includes(es)) send({ action: "say", kind, es, ru, to }); };
  const counters = role && view.stage !== "end" && (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 12 }}>
      {me.ghost ? <Art name="role-ghost" size={34} label="Фантом" /> : <Marks wounds={me.B} suspicions={me.P} />}
    </div>
  );
  const pickGender = !gender && view.stage !== "end" && view.stage !== "lobby" ? <GenderPick gender={gender} setGender={setGender} /> : null;
  const myElim = role && ELIMINATION[role];
  const openMafCard = me.ghost && role === "mafia" ? (
    <Card style={{ borderColor: C.raspberry, borderWidth: 2 }}>
      <H><Art name="role-mafia" /> Тебя поймали — все знают, что ты мафия</H>
      <div style={{ color: C.inkSoft, fontSize: 15 }}>Ты больше не стреляешь и не голосуешь, но говоришь — уже открыто, как мафия: можно злиться на всех и звать голосовать за кого-то. Вторая мафия решит, слушать тебя или нет.</div>
    </Card>
  ) : null;
  const elimCard = myElim ? (
    <Card style={{ borderColor: C.ghost, borderWidth: 2 }}>
      <H><Art name="role-ghost" /> Тебя выбили — скажи всем свою роль</H>
      <List items={[myElim]} />
    </Card>
  ) : null;
  const errBox = err ? <div style={{ color: C.raspberry, margin: "8px 0" }}>{err}</div> : null;

  // ---- лобби
  if (view.stage === "lobby") return (
    <Page>{headerWithRules}
      <Card><H>Ты в комнате</H>Вошли: {players.length}
        <div className={`mf-seats mf-table-strip${players.length === 7 ? " mf-table-strip-seven" : ""}`}>
          {players.map((p, seat) => <Seat key={p.id} name={p.id === me.id ? `${p.name} (ты)` : p.name} identity={playerIdentity(p, seat)} />)}
        </div><span style={{ color: C.inkSoft }}>Ждём ведущего.</span></Card>
      <GenderPick gender={gender} setGender={setGender} />
      <Btn kind="line" onClick={leave}>Выйти</Btn>
    </Page>
  );

  // ---- конец
  if (view.stage === "end") return (
    <Page>{headerWithRules}
      <Card style={{ textAlign: "center" }}>
        <Art name={view.end.winner === "mafia" ? "role-mafia" : "role-civil"} size={64} />
        <div style={{ fontSize: 24, fontWeight: 700 }}>{view.end.winner === "mafia" ? "Победила мафия" : "Победил город"}</div>
        <div style={{ color: C.inkSoft }}>{view.end.reason}</div>
      </Card>
      <ResultPublic result={view.result} players={players} />
      <Card><H>Роли</H>{players.map((p) => <div key={p.id}><Art name={`role-${view.roles[p.id]}`} size={34} /> <b>{p.name}</b> — {ROLE[view.roles[p.id]].name} <Marks wounds={view.B[p.id]} suspicions={view.P[p.id]} /></div>)}</Card>
      <Card><H>История меток</H><HistoryList history={view.history} players={players} roles={view.roles} /></Card>
      <TalkLog talk={view.talk} players={players} />
      <GameWords lines={[...(view.talk || []).map((x) => x.es),
        ...(view.talk && view.talk.length ? [] : [...VISITKA, ...Object.values(SPEECHES[view.me && view.me.role] || {}).flat()].map((x) => genderize(x.es, gender)))]} />
      <Btn kind="line" onClick={leave}>Выйти</Btn>
    </Page>
  );

  // ---- Ранжир: своя роль
  if (view.stage === "roles") return (
    <Page>{headerWithRules}
      {pickGender}
      <Card style={{ textAlign: "center" }}>
        <H>Ранжир · твоя роль</H>
        <Art name={`role-${role}`} size={96} />
        <div style={{ fontSize: 28, fontWeight: 700, color: ROLE[role].color }}>{ROLE[role].name}</div>
        <div style={{ marginTop: 10, color: C.inkSoft }}>{ROLE_HINTS[role]}</div>
        <div style={{ marginTop: 8, color: C.inkSoft, fontSize: 14 }}>{MARKS_HINT}</div>
        {view.mafia && <div style={{ marginTop: 12, fontSize: 18, fontWeight: 700 }}>Вторая мафия — <b>{nameIn(players, view.mafia.partner)}</b>.<div style={{ fontSize: 14, fontWeight: 400, color: C.inkSoft }}>Стреляете по очереди: оба предлагаете цель на пульте, решает тот, чья очередь. Выстрел один на двоих и обязателен. Остальные ваших предложений не видят.</div></div>}
        <div style={{ marginTop: 10, fontSize: 14, color: C.inkSoft }}>Роль видишь только ты. {view.size === 7 ? "За столом две мафии. Город побеждает, когда поймает обеих. " : ""}Мафия побеждает, если выбьет {NEEDS[view.size]} из {view.size}.</div>
        <div style={{ marginTop: 6, fontSize: 14, color: C.inkSoft }}>Забудешь — кнопка «Моя роль» вверху покажет её снова.</div>
      </Card>
    </Page>
  );

  // ---- круг выступлений
  if (view.stage === "circle") {
    const openMaf = me.ghost && role === "mafia";
    const speech = view.circle === 1 ? VISITKA : openMaf ? OPEN_MAFIA_PHRASES : me.ghost ? GHOST_PHRASES : ((SPEECHES[role] || {})[view.circle >= 3 ? 3 : 2] || []);
    const title = view.circle === 1 ? "Твоя визитка" : openMaf ? "Ты пойманная мафия — говори открыто" : me.ghost ? "Фразы фантома" : view.circle === 2 ? "«Я не мафия, потому что…»" : "Твоё выступление";
    const canAsk = myTurn && view.circle >= 2 && (view.askTargets || []).length > 0;
    const openTopics = topicsForCircle(QUESTION_TOPICS, view.circle); // вопросы по моменту игры (Оксана, 29.11)
    const topicObj = openTopics.find((t) => t.id === topic);
    return (
      <Page>{headerWithRules}{counters}
        {pickGender}
        {me.ghost && (openMafCard || elimCard)}
        {view.result && view.circle >= 3 && <ResultPublic result={view.result} players={players} />}
        <Card>
          <H>Круг {view.circle}{view.circle === 1 ? " · визитка" : view.circle === 2 ? " · «я не мафия»" : " · вопросы"}</H>
          <Queue order={view.order} idx={view.speakerIdx} players={players} meId={me.id} />
          <div style={{ marginTop: 12, fontSize: 18, fontWeight: 700, color: myTurn ? C.raspberry : C.ink }}>
            {view.speakerIdx >= view.order.length ? "Круг закончен — ждём ведущего." : myTurn ? "🎤 Твоя очередь!" : `Сейчас говорит: ${nameIn(players, speakerId)}`}
          </div>
        </Card>
        {(view.askedMe || []).map((a) => {
          const f = findQ(a.qid);
          return (
            <Card key={a.from} style={{ borderColor: C.gold }}>
              <H>Тебя спрашивает {nameIn(players, a.from)}</H>
              {f ? <>
                <div style={{ fontSize: 18, fontWeight: 700 }}><TapText text={f.q.es} /></div>
                <div style={{ marginTop: 6, fontSize: 14, color: C.inkSoft }}>Отвечай сразу — правду или ложь, решаешь ты.</div>
                <div style={{ fontSize: 14, color: C.inkSoft }}>Ответил(а) фразой с пульта — жми ▶ справа, она появится в истории. На слово нажимай, чтобы узнать перевод. Своими словами — просто скажи.</div>
                <div style={{ marginTop: 10 }}><b>Sí…</b><List items={f.q.si} onPick={(es) => say("answer", es, "", a.from)} picked={myPicked} label="ответ" /></div>
                <div style={{ marginTop: 10 }}><b>No…</b><List items={f.q.no} onPick={(es) => say("answer", es, "", a.from)} picked={myPicked} label="ответ" /></div>
              </> : <div>Вопрос — устно. Отвечай правду или ложь.</div>}
            </Card>
          );
        })}
        {view.circle >= 3 && !me.ghost ? (
          <Card><H>{title}</H>
            {/* Компактно, как в тренировке (Оксана 02.12): открыл раздел, посмотрел, сказал, закрыл. Открыт один раздел. */}
            <div style={{ color: C.inkSoft, fontSize: 14, marginBottom: 6 }}>{myTurn ? "Выбери, что скажешь. " + SAY_HINT + " Можно своими словами — тогда просто говори." : "Подсказка: открой раздел и подготовь, что скажешь."}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {[["acc", "👉 Обвиняю"], ["sup", "🤝 Поддерживаю"], ["me", "🛡 О себе"], ["marks", "🏷 Мои метки"], ["open", "🃏 Карты на стол"]].map(([k, label]) => (
                <button key={k} onClick={() => { setMove(move === k ? null : k); setMoveTo(null); }} style={{ ...chip, fontSize: 15, padding: "7px 12px", fontWeight: move === k ? 700 : 400, background: move === k ? C.goldSoft : "#fff", borderColor: move === k ? C.goldDeep : C.line }}>{label}</button>
              ))}
            </div>
            {(move === "acc" || move === "sup") && <>
              <div style={{ margin: "10px 0 4px", color: C.inkSoft, fontSize: 14 }}>{move === "acc" ? "Кого обвиняешь?" : "Кого поддерживаешь?"}</div>
              <GameStyle /><GameCards roster={players} players={players.filter((p) => p.id !== me.id && !p.ghost)} allowed={players.map((p) => p.id)} picked={moveTo} onPick={setMoveTo} />
              {moveTo && <List items={(move === "acc" ? REASONS_ACCUSE : REASONS_SUPPORT).filter((r) => !r.es.includes("…")).map((r) => ({
                es: `Creo que ${nameIn(players, moveTo).replace(/ 🤖$/, "")} ${move === "acc" ? "es" : "no es"} de la mafia, porque ${r.es}`,
                ru: `Думаю, ${nameIn(players, moveTo).replace(/ 🤖$/, "")} ${move === "acc" ? "—" : "не"} мафия, потому что ${r.ru}`,
              }))} onPick={myTurn ? (es, ru) => say("speech", es, ru) : undefined} picked={myPicked} />}
            </>}
            {move === "me" && <List items={SELF_DEFENSE} onPick={myTurn ? (es, ru) => say("speech", es, ru) : undefined} picked={myPicked} />}
            {move === "me" && <NamePick players={players} me={me} moveTo={moveTo} setMoveTo={setMoveTo} items={speech} />}
            {move === "me" && <List items={fillName(speech, players, moveTo)} onPick={myTurn ? (es, ru) => say("speech", es, ru) : undefined} picked={myPicked} />}
            {move === "marks" && <>
              <div style={{ color: C.inkSoft, fontSize: 14, marginTop: 8 }}>Можно сказать, можно промолчать; правду или ложь — решаешь ты.</div>
              <List items={ABOUT_MARKS} onPick={myTurn ? (es, ru) => say("speech", es, ru) : undefined} picked={myPicked} />
            </>}
            {move === "open" && <>
              <div style={{ color: C.inkSoft, fontSize: 14, marginTop: 8 }}>С третьего круга любой может открыть свою карту. Мафия может соврать — пульт роль не подтверждает. Кто попросил защиты, того доктор может защитить вне очереди (раз за круг).</div>
              <NamePick players={players} me={me} moveTo={moveTo} setMoveTo={setMoveTo} items={REVEAL.filter((r) => (REVEAL_BY_ROLE[role] || []).includes(r.id))} />
              <List items={fillName(REVEAL.filter((r) => (REVEAL_BY_ROLE[role] || []).includes(r.id)), players, moveTo)} onPick={myTurn ? (es, ru) => say("speech", es, ru) : undefined} picked={myPicked} />
            </>}
          </Card>
        ) : (
          <Card><H>{title}</H>
            {me.ghost && view.circle >= 2 && <div style={{ color: C.inkSoft, fontSize: 14, marginBottom: 6 }}>{GHOST_HINT}</div>}
            <div style={{ color: C.inkSoft, fontSize: 14, marginBottom: 4 }}>{myTurn ? SAY_HINT + " Можно своими словами — тогда просто говори." : "Это подсказка: прочитай и скажи вслух — можно своими словами."}</div>
            <List items={speech} onPick={myTurn ? (es, ru) => say("speech", es, ru) : undefined} picked={myPicked} />
          </Card>
        )}
        {myTurn && view.circle >= 2 && (
          <Card style={{ borderColor: C.raspberry }}>
            <H><Art name="mark-question" /> Задай вопрос</H>
            {view.myAsk ? <div>✓ Ты спросил(а): <b>{nameIn(players, view.myAsk.to)}</b>{findQ(view.myAsk.qid) ? ` — ${findQ(view.myAsk.qid).q.es}` : ""}</div> : canAsk ? <>
              <div style={{ marginBottom: 8, color: C.inkSoft }}>Кого спросить (погашены те, кто уже отвечал в этом круге):</div>
              <GameStyle /><GameCards roster={players} players={players.filter((p) => p.id !== me.id)} allowed={view.askTargets} picked={askTo} onPick={setAskTo} mark="💬" />
              {openTopics.length > 0 && <>
                <div style={{ margin: "12px 0 6px", color: C.inkSoft }}>Тема:</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {openTopics.map((t) => <button key={t.id} onClick={() => setTopic(t.id)} style={{ ...chip, background: topic === t.id ? C.goldSoft : "#fff" }}>{t.title}</button>)}
                </div>
                {topicObj && <div style={{ marginTop: 8 }}>
                  {(topicObj.questions || []).map((q) => <div key={q.id} style={{ margin: "6px 0", opacity: askTo ? 1 : 0.6 }}><SayRow es={q.es} label="спросить" onSay={() => askTo && send({ action: "ask", to: askTo, qid: q.id, text: q.es, ru: q.ru || "" })} /></div>)}
                </div>}
              </>}
              {openTopics.length === 0 && <Btn disabled={!askTo} onClick={() => send({ action: "ask", to: askTo, qid: "" })}>Спрашиваю (вопрос устно)</Btn>}
            </> : <div>Спросить некого.</div>}
            {errBox}
          </Card>
        )}
      </Page>
    );
  }

  // ---- действие
  if (view.stage === "action") {
    if (me.ghost) return (
      <Page>{headerWithRules}{counters}
        <Card style={{ textAlign: "center" }}>
          <H>Действие {view.actionNo}</H>
          <GameStyle />
          <button className="m-card" onClick={() => send({ action: "ghost" })} style={{ width: 150, height: 150, borderRadius: "50%", border: "none", background: view.ghostPressed ? C.emerald : C.ghost, color: "#fff", fontSize: 64, cursor: "pointer", margin: "10px auto", display: "block", animation: view.ghostPressed ? "mPop .35s ease-out both" : "none" }}>{view.ghostPressed ? "✅" : "👻"}</button>
          <div style={{ fontSize: 20, fontWeight: 800 }}>{view.ghostPressed ? "Принято" : "Нажми: «Я фантом»"}</div>
        </Card>
      </Page>
    );
    const sent = view.myAct;
    const others = players.filter((p) => !p.ghost);
    const M = ACT_MARK[role] || ACT_MARK.civil;
    const fire = (v, t) => {
      setVote(v); setTarget(t);
      if ((!view.voteOpen || v) && t) send({ action: "act", vote: view.voteOpen ? v : null, target: t });
    };
    const done = sent && sent.target === target && (sent.vote || null) === (view.voteOpen ? vote : null);
    return (
      <Page>{headerWithRules}{counters}<GameStyle />
        <div style={{ textAlign: "center", margin: "0 0 10px", animation: "mIn .3s ease-out" }}>
          <div style={{ fontSize: 14, letterSpacing: 1, color: C.goldDeep, fontWeight: 700 }}>ДЕЙСТВИЕ {view.actionNo} · 👁 ГЛАЗА В ПУЛЬТ</div>
          <div style={{ fontSize: 14, color: C.inkSoft, marginTop: 4 }}>{view.voteOpen ? "Два нажатия: голос города и тайный ход. Экран у всех одинаковый." : "В первом действии голосования нет — только тайный ход."}</div>
        </div>
        {view.voteOpen && (
          <Card>
            <StepTitle n={1} icon="mark-vote" text="Кого подозревает город?" active={!vote} />
            <GameCards roster={players} players={others} allowed={view.voteTargets || []} picked={vote} onPick={(id) => fire(id, target)} mark="🗳" />
          </Card>
        )}
        <Card style={{ borderColor: M.color, borderWidth: 2 }}>
          <StepTitle n={view.voteOpen ? 2 : 1} icon={`role-${role || "civil"}`} text={view.mafia && !view.mafia.partnerCaught && view.mafia.shooter !== me.id ? "Кого предлагаешь?" : M.q} active={!view.voteOpen || !!vote} />
          {view.mafia && !view.mafia.partnerCaught && (() => {
            const mine = view.mafia.shooter === me.id, mateName = nameIn(players, view.mafia.partner), pp = view.mafia.partnerPick;
            return <div style={{ fontSize: 15, marginBottom: 8, padding: "8px 10px", borderRadius: 10, background: "#fbeef0" }}>
              {mine ? <>🔫 <b>Сейчас стреляешь ты.</b> {pp ? <>{mateName} предлагает: <b>{nameIn(players, pp)}</b>.</> : <>{mateName} ещё не предложил(а).</>} Твоё нажатие — выстрел: своя цель или предложенная.</>
                : <>🤝 <b>Сейчас стреляет {mateName}.</b> Нажми, кого предлагаешь — {mateName} увидит и решит. {pp ? <>Сейчас у {mateName} выбрано: <b>{nameIn(players, pp)}</b>.</> : null}</>}
            </div>;
          })()}
          {role === "doctor" && <div style={{ fontSize: 14, color: C.inkSoft, marginBottom: 6 }}>Защищаешь по кругу: каждого по разу, порядок выбираешь сам. Себя — когда захочешь, но не в первом действии и не два действия подряд. Без просьбы никого два действия подряд. Кто попросил защиты — того можно вне очереди и даже второй раз подряд, раз за круг. Погашенные карточки сейчас выбрать нельзя.{(view.helpReq || []).length ? <div style={{ marginTop: 6, padding: "6px 10px", borderRadius: 10, background: "#e8f4ec", color: C.ink, fontSize: 15 }}>🙋 Просят защиты: <b>{view.helpReq.map((x) => nameIn(players, x)).join(", ")}</b> — их можно защитить вне очереди (раз за круг).</div> : null}</div>}
          <GameCards roster={players} players={others} allowed={view.secretTargets || []} picked={target} onPick={(id) => fire(vote, id)} mark={M.icon} locked={view.voteOpen && !vote} />
          {view.voteOpen && !vote && <div style={{ textAlign: "center", marginTop: 8, color: C.inkSoft }}>⬆ сначала голос города</div>}
        </Card>
        {errBox}
        {done && (
          <div style={{ textAlign: "center", padding: "16px", borderRadius: 16, background: C.emerald, color: "#fff", fontSize: 22, fontWeight: 800, animation: "mPop .35s ease-out both" }}>✅ Принято! Ждём остальных</div>
        )}
        {done && <div style={{ textAlign: "center", color: C.inkSoft, marginTop: 8, fontSize: 14 }}>Передумал(а)? Нажми другую карточку.</div>}
      </Page>
    );
  }

  // ---- переголосование
  if (view.stage === "revote") {
    if (me.ghost) return <Page>{headerWithRules}{counters}<Card>Город переголосовывает между: {view.revote.candidates.map((id) => nameIn(players, id)).join(" / ")}.</Card></Page>;
    return (
      <Page>{headerWithRules}{counters}
        <Card>
          <H><Art name="mark-revote" /> Переголосование</H>
          <div style={{ marginBottom: 10 }}>Поровну голосов у: <b>{view.revote.candidates.map((id) => nameIn(players, id)).join(", ")}</b>. Каждый скажет одну фразу в свою защиту, потом голосуем только между ними.</div>
          <GameStyle />
          <GameCards roster={players} players={players.filter((p) => view.revote.candidates.includes(p.id))} allowed={view.revote.candidates.filter((id) => id !== me.id)} picked={view.myRevote || vote} onPick={(id) => { setVote(id); send({ action: "revote", target: id }); }} mark="⚖️" />
          {view.myRevote && <div style={{ marginTop: 8, color: C.emerald }}>✓ Голос принят</div>}
          {errBox}
        </Card>
      </Page>
    );
  }

  // ---- итог
  if (view.stage === "result") return (
    <Page>{headerWithRules}{counters}
      {me.shotLast && <BigSign icon="mark-wound" color={C.raspberry} bg="#e9f2ea" text="В тебя выстрелили" />}
      {me.savedLast && <BigSign icon="mark-saved" color={C.emerald} bg="#E6F4EE" text="В тебя стреляли — доктор спас" />}
      {me.healedPastLast && <BigSign icon="mark-saved" color={C.emerald} bg="#E6F4EE" text="Доктор снял с тебя один выстрел" />}
      {me.suspSavedLast && <BigSign icon="mark-saved" color={C.emerald} bg="#E6F4EE" text="Тебя подозревал город — доктор спас" />}
      {me.suspectedLast && <BigSign icon="mark-suspect" color={C.goldDeep} bg="#eef3ed" text="Тебя подозревает город" />}
      {me.ghost && <BigSign icon="role-ghost" color={C.ghost} bg="#EEEEF2" text="Ты фантом: говоришь, но не отмечаешь" />}
      {view.result && (view.result.eliminated || []).some((e) => e.id === me.id) && elimCard}
      {view.result && (view.result.caught || []).some((e) => e.id === me.id) && openMafCard}
      <ResultPublic result={view.result} players={players} />
      <Card style={{ color: C.inkSoft }}>Ждём ведущего: следующий круг.</Card>
    </Page>
  );

  return <Page>{headerWithRules}<Card>Ждём ведущего…</Card></Page>;
}

const inp = { width: "100%", boxSizing: "border-box", padding: "12px 14px", fontSize: 17, borderRadius: 10, border: `1.5px solid ${C.line}`, fontFamily: SERIF, marginBottom: 10, background: "#fff" };
const pill = { background: "#fff", border: `1px solid ${C.line}`, borderRadius: 20, padding: "5px 10px" };
const chip = { border: `1px solid ${C.line}`, borderRadius: 16, padding: "5px 10px", background: "#fff", fontFamily: SERIF, fontSize: 14, cursor: "pointer" };

