// ============================================================
// «Мафия» — пульт игрока (?mafia). Пульт ведущего — в общем пульте ведущего (репо ciudad-host).
// Игрок попадает сюда из обычного входа «живой игры» по коду комнаты.
// Сервер: api/mafia.js · логика: api/_mafiaEngine.js · тексты: src/mafiaTexts.js
// Опрос состояния раз в 2 секунды; после перезагрузки страницы пульт
// возвращается в партию (код и ключ лежат на устройстве).
// ============================================================
import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { VISITKA, SPEECHES, GHOST_PHRASES, QUESTION_TOPICS, ROLE_HINTS, GHOST_HINT, MARKS_HINT, MOVES, REASONS_SUPPORT, REASONS_ACCUSE, ABOUT_MARKS, ELIMINATION, REVEAL, REVEAL_BY_ROLE } from "./mafiaTexts.js";

const C = {
  cream: "#FAF3E6", creamDeep: "#F3E8D2", card: "#FFFFFF",
  ink: "#3D2B1F", inkSoft: "#6B5544",
  gold: "#C9A24B", goldDeep: "#A67C2E", goldSoft: "#EBD9A8",
  raspberry: "#A81B3E", raspberryDeep: "#7E1430",
  emerald: "#16795B", emeraldDeep: "#0F5E47", line: "#E6D6B8", ghost: "#8C8C99",
};
const SERIF = "Georgia, 'Iowan Old Style', 'Times New Roman', serif";
const ROLE = {
  mafia: { name: "Мафия", icon: "🔫", color: C.raspberry },
  doctor: { name: "Доктор", icon: "🩺", color: C.emerald },
  detective: { name: "Детектив", icon: "🕵️", color: C.goldDeep },
  civil: { name: "Мирный", icon: "🏠", color: C.inkSoft },
};
const NEEDS = { 3: 1, 5: 2, 7: 4 };
const SECRET_Q = { mafia: "в кого стреляешь?", doctor: "кого защищаешь?", detective: "кого подозреваешь?", civil: "кто, по-твоему, мафия?" };

async function api(payload) {
  try {
    const r = await fetch("/api/mafia", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    return await r.json();
  } catch (e) { return { ok: false, error: "Нет связи — пробуем ещё раз", offline: true }; }
}
const load = (k) => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } };
const save = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch (e) { /* приватный режим */ } };

// ---------- общие кусочки ----------
const Page = ({ children }) => (
  <div style={{ minHeight: "100vh", background: C.cream, color: C.ink, fontFamily: SERIF, padding: "18px 14px 60px" }}>
    <div style={{ maxWidth: 560, margin: "0 auto" }}>{children}</div>
  </div>
);
const Card = ({ children, style }) => (
  <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 14, padding: 16, marginBottom: 14, boxShadow: "0 2px 10px rgba(61,43,31,0.06)", ...style }}>{children}</div>
);
const H = ({ children }) => <div style={{ fontSize: 13, letterSpacing: 1, textTransform: "uppercase", color: C.goldDeep, fontWeight: 700, marginBottom: 8 }}>{children}</div>;
function Btn({ children, onClick, disabled, kind = "main", style }) {
  const bg = kind === "main" ? C.raspberry : kind === "ok" ? C.emerald : kind === "soft" ? C.goldSoft : "#fff";
  const color = kind === "soft" || kind === "line" ? C.ink : "#fff";
  return <button onClick={onClick} disabled={disabled} style={{ background: disabled ? "#D8CBB4" : bg, color: disabled ? "#fff" : color, border: kind === "line" ? `1.5px solid ${C.line}` : "none", borderRadius: 12, padding: "13px 16px", fontSize: 16, fontWeight: 700, fontFamily: SERIF, cursor: disabled ? "default" : "pointer", width: "100%", marginTop: 8, ...style }}>{children}</button>;
}
const Empty = () => <div style={{ color: C.inkSoft, fontStyle: "italic" }}>Текст появится позже.</div>;
// Род говорящего: игрок выбирает один раз в пульте (решение Оксаны 28.11), хранится на устройстве.
// {муж.|жен.} → нужная форма; пока род не выбран — «муж./жен.».
const GenderCtx = createContext(null);
const genderize = (t, gen) => String(t).replace(/\{([^|{}]*)\|([^|{}]*)\}/g, (_, m, f) => gen === "m" ? m : gen === "f" ? f : `${m}/${f}`);
function List({ items }) {
  const gen = useContext(GenderCtx);
  const g = (t) => genderize(t, gen);
  return items && items.length
  ? <div>{items.map((t, i) => <div key={i} style={{ padding: "8px 0", borderBottom: i < items.length - 1 ? `1px dashed ${C.line}` : "none" }}>
      {typeof t === "string" ? g(t) : <>
        <div style={{ fontWeight: 600 }}>{g(t.es)}</div>
        {t.ru && <div style={{ color: C.inkSoft, fontSize: 14 }}>{t.ru}</div>}
      </>}
    </div>)}</div>
  : <Empty />;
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
const Sub = ({ children }) => <div style={{ marginTop: 14, marginBottom: 2, fontWeight: 700, color: C.goldDeep }}>{children}</div>;

// Карточки игроков
function Cards({ players, allowed, picked, onPick, dim = [] }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 10 }}>
      {players.map((p) => {
        const ok = allowed.includes(p.id);
        const on = picked === p.id;
        const off = !ok || dim.includes(p.id);
        return (
          <button key={p.id} disabled={!ok} onClick={() => onPick(p.id)} style={{
            padding: "16px 10px", borderRadius: 12, fontFamily: SERIF, fontSize: 16, fontWeight: 700,
            border: on ? `2.5px solid ${C.raspberry}` : `1.5px solid ${C.line}`,
            background: on ? "#FBE9EE" : p.ghost ? "#EEEEF2" : "#fff",
            color: p.ghost ? C.ghost : C.ink, opacity: off && !on ? 0.4 : 1, cursor: ok ? "pointer" : "default",
          }}>{p.ghost ? "👻 " : ""}{p.name}</button>
        );
      })}
    </div>
  );
}

// ---------- игровые карточки: нажал — значок «пам!» на карточке ----------
const ACT_MARK = {
  mafia: { icon: "🎯", color: C.raspberry, q: "В кого стреляешь?", roleIcon: "🔫" },
  doctor: { icon: "🛡", color: C.emerald, q: "Кого защищаешь?", roleIcon: "🩺" },
  detective: { icon: "🔍", color: C.goldDeep, q: "Кого подозреваешь?", roleIcon: "🕵️" },
  civil: { icon: "❓", color: C.inkSoft, q: "Кто, по-твоему, мафия?", roleIcon: "🏠" },
};
function GameStyle() {
  return <style>{`
    @keyframes mPop { 0% { transform: scale(.2) rotate(-25deg); opacity: 0 } 65% { transform: scale(1.3) rotate(8deg); opacity: 1 } 100% { transform: scale(1) rotate(0) } }
    @keyframes mGlow { 0%, 100% { box-shadow: 0 0 0 0 rgba(168,27,62,.0) } 50% { box-shadow: 0 0 0 6px rgba(168,27,62,.18) } }
    @keyframes mIn { from { transform: translateY(8px); opacity: 0 } to { transform: none; opacity: 1 } }
    .m-card { transition: transform .08s ease; }
    .m-card:active { transform: scale(.94); }
  `}</style>;
}
function GameCards({ players, allowed, picked, onPick, mark, color = C.raspberry, locked }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(108px, 1fr))", gap: 10, opacity: locked ? 0.35 : 1, pointerEvents: locked ? "none" : "auto" }}>
      {players.map((p) => {
        const ok = allowed.includes(p.id);
        const on = picked === p.id;
        return (
          <button key={p.id} className="m-card" disabled={!ok} onClick={() => onPick(p.id)} style={{
            position: "relative", padding: "14px 6px 10px", borderRadius: 16, fontFamily: SERIF, cursor: ok ? "pointer" : "default",
            border: on ? `3px solid ${color}` : `1.5px solid ${C.line}`, background: on ? "#FFF8EC" : p.ghost ? "#EEEEF2" : "#fff",
            opacity: ok || on ? 1 : 0.35, animation: on ? "mGlow 1.6s ease-in-out infinite" : "none",
          }}>
            <div style={{ width: 54, height: 54, margin: "0 auto", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, fontWeight: 800, color: "#fff", background: p.ghost ? C.ghost : on ? color : C.goldDeep }}>
              {p.ghost ? "👻" : (p.name || "?").replace(/[^\p{L}]/gu, "").slice(0, 1).toUpperCase() || "?"}
            </div>
            <div style={{ marginTop: 6, fontSize: 15, fontWeight: 800, color: C.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
            {on && <span key={p.id + mark} style={{ position: "absolute", top: -12, right: -8, fontSize: 38, animation: "mPop .35s ease-out both", filter: "drop-shadow(0 2px 3px rgba(0,0,0,.25))" }}>{mark}</span>}
          </button>
        );
      })}
    </div>
  );
}
function StepTitle({ n, icon, text, active }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "6px 0 10px" }}>
      <span style={{ width: 30, height: 30, borderRadius: "50%", background: active ? C.raspberry : C.line, color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 800 }}>{n}</span>
      <span style={{ fontSize: 26 }}>{icon}</span>
      <span style={{ fontSize: 19, fontWeight: 800 }}>{text}</span>
    </div>
  );
}

function Queue({ order, idx, players, meId }) {
  const nm = (id) => (players.find((p) => p.id === id) || {}).name || "?";
  const gh = (id) => (players.find((p) => p.id === id) || {}).ghost;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
      {order.map((id, i) => (
        <span key={id} style={{
          padding: "5px 10px", borderRadius: 20, fontSize: 14,
          background: i === idx ? C.raspberry : i < idx ? C.creamDeep : "#fff",
          color: i === idx ? "#fff" : i < idx ? C.inkSoft : C.ink,
          border: `1px solid ${i === idx ? C.raspberry : C.line}`, fontWeight: id === meId ? 700 : 400,
        }}>{i + 1}. {gh(id) ? "👻 " : ""}{nm(id)}{id === meId ? " (ты)" : ""}</span>
      ))}
    </div>
  );
}

// Шкала до выбывания: 3 ячейки, заполняются 💥 (рана) и 🔍 (подозрение)
function Pips({ B, P }) {
  const cells = [];
  for (let i = 0; i < B; i++) cells.push("💥");
  for (let i = 0; i < P; i++) cells.push("🔍");
  while (cells.length < 3) cells.push(null);
  return (
    <div style={{ display: "flex", gap: 6 }}>
      {cells.map((c, i) => (
        <span key={i} style={{ width: 38, height: 38, borderRadius: 10, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 22, background: c ? (c === "💥" ? "#FBE3E9" : "#FFF3D6") : "#fff", border: `1.5px ${c ? "solid" : "dashed"} ${c ? (c === "💥" ? C.raspberry : C.gold) : C.line}` }}>{c || ""}</span>
      ))}
    </div>
  );
}
function BigSign({ icon, text, color, bg }) {
  return (
    <div style={{ background: bg, border: `2px solid ${color}`, borderRadius: 14, padding: "14px 16px", marginBottom: 14, display: "flex", alignItems: "center", gap: 14 }}>
      <span style={{ fontSize: 48 }}>{icon}</span>
      <span style={{ fontSize: 20, fontWeight: 700, color }}>{text}</span>
    </div>
  );
}

const findQ = (qid) => { for (const t of QUESTION_TOPICS) for (const q of t.questions || []) if (q.id === qid) return { t, q }; return null; };
const nameIn = (players, id) => (players.find((p) => p.id === id) || {}).name || "?";

function HistoryList({ history, players, roles }) {
  const nm = (id) => id ? nameIn(players, id) : "—";
  return (
    <div>
      {history.map((h) => (
        <div key={h.n} style={{ padding: "10px 0", borderBottom: `1px dashed ${C.line}`, fontSize: 15 }}>
          <b>Действие {h.n}</b> (после круга {h.circle || "?"})<br />
          🩺 защита: {nm(h.protect)} · 🔫 выстрел: {nm(h.shot)} · 🔍 подозрение: {nm(h.susp)}<br />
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
  ? <div style={{ fontSize: 16, color: C.inkSoft, marginTop: 4 }}>{label}: {Object.keys(count).sort((a, b) => count[b] - count[a]).map((pid) => `${nameIn(players, pid)} — ${count[pid]}`).join(" · ")}</div>
  : null;
function ResultPublic({ result, players }) {
  if (!result) return null;
  return (
    <Card>
      <H>Итог действия {result.n}</H>
      <div style={{ fontSize: 20, lineHeight: 1.5 }}>
        {!result.voteHeld ? "🗳 В первом действии голосования нет."
          : result.cityChoice ? <>🗳 Город выбрал: <b>{nameIn(players, result.cityChoice)}</b></>
          : result.tie ? "🗳 После переголосования снова поровну — метки нет."
          : "🗳 Большинства нет — метки нет."}
        <VoteCount count={result.voteCount} players={players} label="Голоса против" />
        <VoteCount count={result.revoteCount} players={players} label="Переголосование" />
        {result.eliminated.length
          ? result.eliminated.map((e) => <div key={e.id}>👻 Выбывает <b>{e.name}</b> — {ROLE[e.role].icon} {ROLE[e.role].name}</div>)
          : "Никто не выбыл."}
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
    return load("mafia_player_v1");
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
      const d = await api({ action: "state", code: conn.code, playerId: conn.playerId, key: conn.key });
      if (dead) return;
      if (d.ok) setView(d.view);
      else if (d.gone || /не найдена/.test(d.error || "")) leave();
    };
    tick();
    const t = setInterval(tick, 2000);
    return () => { dead = true; clearInterval(t); };
  }, [conn && conn.code, conn && conn.playerId]);

  // новый этап → сброс выбора
  useEffect(() => {
    if (!view) return;
    const s = `${view.stage}:${view.actionNo}:${view.circle}:${view.speakerIdx}`;
    if (s !== stamp.current) {
      stamp.current = s;
      setVote(view.myAct ? view.myAct.vote : null); setTarget(view.myAct ? view.myAct.target : null);
      setAskTo(null); setTopic(null);
    }
  }, [view && view.stage, view && view.actionNo, view && view.circle, view && view.speakerIdx]);

  if (!conn) {
    return (
      <Page>
        <h1 style={{ fontSize: 30, margin: "10px 0 16px" }}>🎭 Мафия</h1>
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
          <Btn kind="ok" onClick={() => { window.location.search = "?mafia=train"; }}>🎯 Тренироваться</Btn>
        </Card>
      </Page>
    );
  }
  if (!view) return <Page><Card>Подключаемся к партии {conn.code}…</Card></Page>;

  const me = view.me || {};
  const players = view.players || [];
  const role = me.role;
  const speakerId = view.order ? view.order[view.speakerIdx] : null;
  const myTurn = view.stage === "circle" && speakerId === me.id;

  const header = (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
      <div><div style={{ fontSize: 24, fontWeight: 700 }}>🎭 Мафия</div><div style={{ fontSize: 13, color: C.inkSoft }}>партия {view.code} · {me.name}</div></div>
      <div style={{ display: "flex", gap: 6 }}>
      {gender && view.stage !== "end" && <button onClick={() => setGender(gender === "m" ? "f" : "m")} title="Сменить род в фразах" style={{ border: `1px solid ${C.line}`, background: "#fff", borderRadius: 20, padding: "6px 10px", fontFamily: SERIF, fontSize: 14 }}>{gender === "m" ? "он" : "она"}</button>}
      {role && view.stage !== "end" && (
        <button onClick={() => setShowRole(!showRole)} style={{ border: `1px solid ${C.line}`, background: "#fff", borderRadius: 20, padding: "6px 12px", fontFamily: SERIF, fontSize: 14 }}>
          {showRole ? `${ROLE[role].icon} ${ROLE[role].name}` : "👁 моя роль"}
        </button>
      )}
      </div>
    </div>
  );
  const counters = role && view.stage !== "end" && (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 12 }}>
      {me.ghost ? <span style={{ fontSize: 30 }}>👻</span> : <Pips B={me.B} P={me.P} />}
    </div>
  );
  const pickGender = !gender && view.stage !== "end" && view.stage !== "lobby" ? <GenderPick gender={gender} setGender={setGender} /> : null;
  const myElim = role && ELIMINATION[role];
  const elimCard = myElim ? (
    <Card style={{ borderColor: C.ghost, borderWidth: 2 }}>
      <H>👻 Тебя выбили — скажи всем свою роль</H>
      <List items={[myElim]} />
    </Card>
  ) : null;
  const errBox = err ? <div style={{ color: C.raspberry, margin: "8px 0" }}>{err}</div> : null;

  // ---- лобби
  if (view.stage === "lobby") return (
    <Page>{header}
      <Card><H>Ты в комнате</H>Вошли: {players.map((p) => p.name).join(", ")} ({players.length})<br /><span style={{ color: C.inkSoft }}>Ждём ведущего.</span></Card>
      <GenderPick gender={gender} setGender={setGender} />
      <Btn kind="line" onClick={leave}>Выйти</Btn>
    </Page>
  );

  // ---- конец
  if (view.stage === "end") return (
    <Page>{header}
      <Card style={{ textAlign: "center" }}>
        <div style={{ fontSize: 40 }}>{view.end.winner === "mafia" ? "🔫" : "🏙"}</div>
        <div style={{ fontSize: 24, fontWeight: 700 }}>{view.end.winner === "mafia" ? "Победила мафия" : "Победил город"}</div>
        <div style={{ color: C.inkSoft }}>{view.end.reason}</div>
      </Card>
      <ResultPublic result={view.result} players={players} />
      <Card><H>Роли</H>{players.map((p) => <div key={p.id}>{ROLE[view.roles[p.id]].icon} <b>{p.name}</b> — {ROLE[view.roles[p.id]].name} · 💥{view.B[p.id]} 🔍{view.P[p.id]}</div>)}</Card>
      <Card><H>История меток</H><HistoryList history={view.history} players={players} roles={view.roles} /></Card>
      <Btn kind="line" onClick={leave}>Выйти</Btn>
    </Page>
  );

  // ---- Ранжир: своя роль
  if (view.stage === "roles") return (
    <Page>{header}
      {pickGender}
      <Card style={{ textAlign: "center" }}>
        <H>Ранжир · твоя роль</H>
        <div style={{ fontSize: 56 }}>{ROLE[role].icon}</div>
        <div style={{ fontSize: 28, fontWeight: 700, color: ROLE[role].color }}>{ROLE[role].name}</div>
        <div style={{ marginTop: 10, color: C.inkSoft }}>{ROLE_HINTS[role]}</div>
        <div style={{ marginTop: 8, color: C.inkSoft, fontSize: 14 }}>{MARKS_HINT}</div>
        <div style={{ marginTop: 10, fontSize: 14, color: C.inkSoft }}>Роль видишь только ты. Мафия побеждает, если выбьет {NEEDS[view.size]} из {view.size}.</div>
      </Card>
    </Page>
  );

  // ---- круг выступлений
  if (view.stage === "circle") {
    const speech = view.circle === 1 ? VISITKA : me.ghost ? GHOST_PHRASES : ((SPEECHES[role] || {})[view.circle >= 3 ? 3 : 2] || []);
    const title = view.circle === 1 ? "Твоя визитка" : me.ghost ? "Фразы фантома" : view.circle === 2 ? "«Я не мафия, потому что…»" : "Твоё выступление";
    const canAsk = myTurn && view.circle >= 2 && (view.askTargets || []).length > 0;
    const topicObj = QUESTION_TOPICS.find((t) => t.id === topic);
    return (
      <Page>{header}{counters}
        {pickGender}
        {me.ghost && elimCard}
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
                <div style={{ fontSize: 18, fontWeight: 700 }}>{f.q.es}</div>
                {f.q.ru && <div style={{ color: C.inkSoft }}>{f.q.ru}</div>}
                <div style={{ marginTop: 6, fontSize: 14, color: C.inkSoft }}>Отвечай сразу — правду или ложь, решаешь ты.</div>
                <div style={{ marginTop: 10 }}><b>Sí…</b><List items={f.q.si} /></div>
                <div style={{ marginTop: 10 }}><b>No…</b><List items={f.q.no} /></div>
              </> : <div>Вопрос — устно. Отвечай правду или ложь.</div>}
            </Card>
          );
        })}
        {view.circle >= 3 && !me.ghost ? (
          <Card><H>{title}</H>
            <div style={{ color: C.inkSoft, fontSize: 14 }}>Защити себя, поддержи другого или обвини — одно или вместе.</div>
            <Sub>Три хода</Sub><List items={MOVES} />
            <Sub>Причины для поддержки (после porque …)</Sub><List items={REASONS_SUPPORT} />
            <Sub>Причины для обвинения (после porque …)</Sub><List items={REASONS_ACCUSE} />
            <Sub>О своих метках — можно сказать, можно промолчать</Sub><List items={ABOUT_MARKS} />
            <Sub>Твои фразы</Sub><List items={speech} />
            <details style={{ marginTop: 14 }}>
              <summary style={{ fontWeight: 700, color: C.goldDeep, cursor: "pointer" }}>Открыть роль — только в конце игры</summary>
              <div style={{ color: C.inkSoft, fontSize: 14, marginTop: 6 }}>Называй только итог — не кого и не когда. Пульт роль не подтверждает.</div>
              <List items={REVEAL.filter((r) => (REVEAL_BY_ROLE[role] || []).includes(r.id))} />
            </details>
          </Card>
        ) : (
          <Card><H>{title}</H>
            {me.ghost && view.circle >= 2 && <div style={{ color: C.inkSoft, fontSize: 14, marginBottom: 6 }}>{GHOST_HINT}</div>}
            <List items={speech} />
          </Card>
        )}
        {myTurn && view.circle >= 2 && (
          <Card style={{ borderColor: C.raspberry }}>
            <H>Задай вопрос</H>
            {view.myAsk ? <div>✓ Ты спросил(а): <b>{nameIn(players, view.myAsk.to)}</b>{findQ(view.myAsk.qid) ? ` — ${findQ(view.myAsk.qid).q.es}` : ""}</div> : canAsk ? <>
              <div style={{ marginBottom: 8, color: C.inkSoft }}>Кого спросить (погашены те, кто уже отвечал в этом круге):</div>
              <GameStyle /><GameCards players={players.filter((p) => p.id !== me.id)} allowed={view.askTargets} picked={askTo} onPick={setAskTo} mark="💬" color={C.goldDeep} />
              {QUESTION_TOPICS.length > 0 && <>
                <div style={{ margin: "12px 0 6px", color: C.inkSoft }}>Тема:</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {QUESTION_TOPICS.map((t) => <button key={t.id} onClick={() => setTopic(t.id)} style={{ ...chip, background: topic === t.id ? C.goldSoft : "#fff" }}>{t.title}</button>)}
                </div>
                {topicObj && <div style={{ marginTop: 8 }}>
                  {(topicObj.questions || []).map((q) => <Btn key={q.id} kind="line" disabled={!askTo} onClick={() => send({ action: "ask", to: askTo, qid: q.id, text: q.es })} style={{ textAlign: "left", fontWeight: 400 }}>{q.es}{q.ru ? <span style={{ color: C.inkSoft }}> · {q.ru}</span> : null}</Btn>)}
                </div>}
              </>}
              {QUESTION_TOPICS.length === 0 && <Btn disabled={!askTo} onClick={() => send({ action: "ask", to: askTo, qid: "" })}>Спрашиваю (вопрос устно)</Btn>}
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
      <Page>{header}{counters}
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
      <Page>{header}{counters}<GameStyle />
        <div style={{ textAlign: "center", margin: "0 0 10px", animation: "mIn .3s ease-out" }}>
          <div style={{ fontSize: 14, letterSpacing: 1, color: C.goldDeep, fontWeight: 700 }}>ДЕЙСТВИЕ {view.actionNo} · 👁 ГЛАЗА В ПУЛЬТ</div>
        </div>
        {view.voteOpen && (
          <Card>
            <StepTitle n={1} icon="🗳" text="Кого подозревает город?" active={!vote} />
            <GameCards players={others} allowed={view.voteTargets || []} picked={vote} onPick={(id) => fire(id, target)} mark="🗳" color={C.ink} />
          </Card>
        )}
        <Card style={{ borderColor: M.color, borderWidth: 2 }}>
          <StepTitle n={view.voteOpen ? 2 : 1} icon={M.roleIcon} text={M.q} active={!view.voteOpen || !!vote} />
          <GameCards players={others} allowed={view.secretTargets || []} picked={target} onPick={(id) => fire(vote, id)} mark={M.icon} color={M.color} locked={view.voteOpen && !vote} />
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
    if (me.ghost) return <Page>{header}{counters}<Card>Город переголосовывает между: {view.revote.candidates.map((id) => nameIn(players, id)).join(" / ")}.</Card></Page>;
    return (
      <Page>{header}{counters}
        <Card>
          <H>Переголосование</H>
          <div style={{ marginBottom: 10 }}>Поровну голосов у: <b>{view.revote.candidates.map((id) => nameIn(players, id)).join(", ")}</b>. Каждый скажет одну фразу в свою защиту, потом голосуем только между ними.</div>
          <GameStyle />
          <GameCards players={players.filter((p) => view.revote.candidates.includes(p.id))} allowed={view.revote.candidates.filter((id) => id !== me.id)} picked={view.myRevote || vote} onPick={(id) => { setVote(id); send({ action: "revote", target: id }); }} mark="⚖️" color={C.ink} />
          {view.myRevote && <div style={{ marginTop: 8, color: C.emerald }}>✓ Голос принят</div>}
          {errBox}
        </Card>
      </Page>
    );
  }

  // ---- итог
  if (view.stage === "result") return (
    <Page>{header}{counters}
      {me.shotLast && <BigSign icon="💥" color={C.raspberry} bg="#FBE9EE" text="В тебя выстрелили" />}
      {me.savedLast && <BigSign icon="🛡" color={C.emerald} bg="#E6F4EE" text="В тебя стреляли — доктор спас" />}
      {me.suspectedLast && <BigSign icon="🔍" color={C.goldDeep} bg="#FFF6E0" text="Тебя подозревают" />}
      {me.ghost && <BigSign icon="👻" color={C.ghost} bg="#EEEEF2" text="Ты фантом: говоришь, но не отмечаешь" />}
      {view.result && (view.result.eliminated || []).some((e) => e.id === me.id) && elimCard}
      <ResultPublic result={view.result} players={players} />
      <Card style={{ color: C.inkSoft }}>Ждём ведущего: следующий круг.</Card>
    </Page>
  );

  return <Page>{header}<Card>Ждём ведущего…</Card></Page>;
}

const inp = { width: "100%", boxSizing: "border-box", padding: "12px 14px", fontSize: 17, borderRadius: 10, border: `1.5px solid ${C.line}`, fontFamily: SERIF, marginBottom: 10, background: "#fff" };
const pill = { background: "#fff", border: `1px solid ${C.line}`, borderRadius: 20, padding: "5px 10px" };
const chip = { border: `1px solid ${C.line}`, borderRadius: 16, padding: "5px 10px", background: "#fff", fontFamily: SERIF, fontSize: 14, cursor: "pointer" };
