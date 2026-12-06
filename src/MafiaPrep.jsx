// «Мафия» · ТАЙНАЯ КОМНАТА · подготовка к игре (уровень 1: ser, estar, hay).
// Вход — дверь в здании «Глагольной вселенной» и ?mafia=prep (из тренировки).
// Решения Оксаны 30.11.2026 — в src/mafiaPrep.js. Оформление — как у «Мафии» (mafia-ui.css).
import React, { useMemo, useState } from "react";
import { Art, Avatar } from "./mafia-ui.jsx";
import { RulesButton, TapText, SayRow } from "./MafiaRules.jsx";
import {
  PREP_ROLES, DIARY_START, DIARY_END, CROSS, TABLE_ANSWERS, TABLE, isLaterQ, HOST_Q,
  STOLEN, STOLEN_OPTIONS, STOLEN_WHY, OTHER, TOMORROW, WHOSE, fillPrep,
} from "./mafiaPrep.js";

const KEY = "mafia_prep_v1";
// Taller de Lengua (ступень kurs «mafia1»): прогресс — в профиле ученика (тот же ключ, что у модуля 1, данные модуля не трогаем),
// шаг = раздел комнаты, блок «mf-<раздел>»; дома открыты только разделы, которые задала Оксана.
const TLC = typeof window !== "undefined" ? (window.__TALLER__ || null) : null;
const tlProfile = () => { try { const o = JSON.parse(localStorage.getItem(TLC.key) || "null"); return (o && o.profiles && (o.profiles[TLC.nick] || o.profiles[o.cur])) || {}; } catch (e) { return {}; } };
const load = () => {
  if (TLC) return tlProfile().mafiaPrep || {};
  try { return JSON.parse(localStorage.getItem(KEY) || "null") || {}; } catch (e) { return {}; }
};
const save = (v) => {
  try {
    if (!TLC) { localStorage.setItem(KEY, JSON.stringify(v)); return; }
    const p = tlProfile(); p.mafiaPrep = v; p.blocks = p.blocks || {};
    Object.keys(v.done || {}).forEach((k) => { const id = "mf-" + k.split(":")[1]; if (!(p.blocks[id] && p.blocks[id].stars)) p.blocks[id] = { stars: 1, t: Date.now() }; });
    localStorage.setItem(TLC.key, JSON.stringify({ v: (TLC.state && TLC.state.v) || 1, cur: TLC.nick, profiles: { [TLC.nick]: p } }));
  } catch (e) { /* приватный режим */ }
};
const allowed = (id) => !(TLC && Array.isArray(TLC.allowSteps) && !TLC.lesson) || TLC.allowSteps.includes("mf-" + id);
const firstName = () => {
  if (TLC && TLC.nick && !TLC.preview) return TLC.nick;
  try { const p = JSON.parse(localStorage.getItem("mafia_player_v1") || "null"); if (p && p.name) return p.name; } catch (e) { /* ничего */ }
  try { const u = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initDataUnsafe && window.Telegram.WebApp.initDataUnsafe.user; if (u && u.first_name) return u.first_name; } catch (e) { /* ничего */ }
  return "";
};
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const C = { soft: "#4a6558", deep: "#315d4b", ok: "#206348", bad: "#a2475b", line: "#c1d0c2" };

const Page = ({ children }) => <div className="mf-page"><main className="mf-wrap">{children}</main></div>;
const Card = ({ children, style }) => <section className="mf-card" style={style}>{children}</section>;
const H = ({ children }) => <h2 className="mf-label">{children}</h2>;
const Sub = ({ children }) => <div style={{ fontWeight: 800, color: C.deep, margin: "10px 0 2px", fontSize: 15 }}>{children}</div>;
const Hint = ({ children }) => <div style={{ color: C.soft, fontSize: 14, margin: "4px 0 8px" }}>{children}</div>;
function Btn({ children, onClick, disabled, kind = "main", style }) {
  return <button className={`mf-btn ${kind === "line" ? "is-line" : ""}`} onClick={onClick} disabled={disabled} style={style}>{children}</button>;
}
const Chip = ({ on, onClick, children }) => <button className="mf-choice" onClick={onClick} aria-pressed={!!on}>{children}</button>;

const SECTIONS = [
  { id: "diary", icon: "📓", title: "Мой тайный дневник", sub: "Читай вслух. Нажимай на слова — перевод и словарь." },
  { id: "cross", icon: "💬", title: "Перекрёстный допрос", sub: "Тебя спрашивают — ты отвечаешь. Потом спрашиваешь ты." },
  { id: "host", icon: "🎤", title: "Вопросы ведущего", sub: "Отвечай вслух по своему дневнику." },
  { id: "stolen", icon: "⏳", title: "Украденные глаголы", sub: "soy, es, estoy, está или hay?" },
  { id: "other", icon: "🎭", title: "Скажи о другом", sub: "yo → él / ella: так обвиняют за столом." },
  { id: "tomorrow", icon: "🌙", title: "Сегодня → завтра", sub: "Hoy estoy… → Mañana voy a estar…" },
  { id: "whose", icon: "🔍", title: "Чей это дневник?", sub: "Узнай роль по одной фразе." },
];

export function MafiaPrep({ onBack }) {
  const [st, setSt] = useState(() => ({ name: firstName(), city: "", gender: null, role: null, done: {}, ...load() }));
  const [screen, setScreen] = useState(() => (load().role ? "menu" : "setup"));
  const upd = (patch) => { const v = { ...st, ...patch }; setSt(v); save(v); };
  const markDone = (id) => upd({ done: { ...(st.done || {}), [id]: true } });
  const f = (t) => fillPrep(t, st);
  const role = PREP_ROLES.find((r) => r.id === st.role);
  const back = () => setScreen("menu");

  const header = (
    <>
      <header className="mf-header">
        <div><div className="mf-kicker">Тайная комната · уровень 1 · ser, estar, hay</div><h1>Мафия</h1></div>
        {(onBack || !(screen === "menu" || screen === "setup")) && <button className="mf-choice mf-small" onClick={screen === "menu" || screen === "setup" ? onBack : back}>{screen === "menu" || screen === "setup" ? "‹ Выйти" : "‹ Комната"}</button>}
      </header>
      <div style={{ display: "flex", justifyContent: "flex-end", margin: "-4px 0 8px" }}><RulesButton tab="game" /></div>
    </>
  );

  // ---------- вход: кто ты ----------
  if (screen === "setup") {
    const ok = st.name.trim() && st.city.trim() && st.gender && st.role;
    return (
      <Page>{header}
        <Card><H>🗝 Тайная комната</H>
          <div>Здесь ты готовишься к игре: читаешь тайный дневник своей роли, отвечаешь на вопросы и тренируешь ser, estar, hay. Дневник — твой: в нём твоё имя и твой город.</div>
        </Card>
        <Card><H>Как тебя зовут</H><input className="mf-input" value={st.name} onChange={(e) => upd({ name: e.target.value.slice(0, 20) })} placeholder="Имя" style={inp} /></Card>
        <Card><H>Откуда ты</H><Hint>Город по-испански, например: Madrid, Valencia, Moscú.</Hint><input value={st.city} onChange={(e) => upd({ city: e.target.value.slice(0, 24) })} placeholder="Ciudad" style={inp} /></Card>
        <Card><H>Как ты говоришь о себе</H><Chip on={st.gender === "m"} onClick={() => upd({ gender: "m" })}>Я — он</Chip><Chip on={st.gender === "f"} onClick={() => upd({ gender: "f" })}>Я — она</Chip></Card>
        <Card><H>Какую роль тренируешь</H>
          <div className="mf-seats">{PREP_ROLES.map((r) => <Chip key={r.id} on={st.role === r.id} onClick={() => upd({ role: r.id })}><Art name={r.icon} size={30} /> {r.name}</Chip>)}</div>
          <Hint>Каждой роли — свой дневник. Потом можно сменить роль и прочитать другой.</Hint>
        </Card>
        <Btn disabled={!ok} onClick={() => setScreen("menu")}>Открыть тайную комнату →</Btn>
      </Page>
    );
  }

  // ---------- меню комнаты ----------
  if (screen === "menu") return (
    <Page>{header}
      <div className="mf-personal"><Art name={role.icon} size={33} /><strong>{st.name} · {role.name}</strong>
        <button className="mf-choice mf-small" onClick={() => setScreen("setup")}>Сменить</button></div>
      {SECTIONS.map((s) => (
        <button key={s.id} className="mf-card" disabled={!allowed(s.id)} title={allowed(s.id) ? undefined : "🔒 Этот раздел задаст учитель"} onClick={() => setScreen(s.id)} style={{ display: "flex", gap: 12, alignItems: "center", width: "100%", textAlign: "left", cursor: allowed(s.id) ? "pointer" : "default", opacity: allowed(s.id) ? 1 : 0.4 }}>
          <span style={{ fontSize: 28 }}>{s.icon}</span>
          <span style={{ flex: 1 }}><b>{s.title}</b><br /><span style={{ color: C.soft, fontSize: 14 }}>{s.sub}</span></span>
          {st.done && st.done[`${st.role}:${s.id}`] ? <span style={{ color: C.ok, fontWeight: 800 }}>✓</span> : <span style={{ color: C.soft }}>›</span>}
        </button>
      ))}
      {!TLC && <Btn kind="line" onClick={() => { window.location.search = "?mafia=train"; }}>🎯 Сыграть партию с ботами</Btn>}
    </Page>
  );

  const finish = (id) => { markDone(`${st.role}:${id}`); back(); };

  // ---------- 1 · дневник ----------
  if (screen === "diary") return (
    <Page>{header}
      <Card>
        <H><Art name={role.icon} size={28} /> Mi diario secreto</H>
        <Hint>Читай вслух. Нажми на слово — увидишь перевод и сможешь добавить его в «Мой словарь».</Hint>
        <Sub>🗝 Начало · у всех одинаковое</Sub>
        {DIARY_START.map((p, i) => <p key={i} className="mf-feed-es" style={{ lineHeight: 1.6, margin: "10px 0" }}><TapText text={f(p)} /></p>)}
      </Card>
      {/* Окончания по ролям раздельно, с подзаголовками (Оксана, 30.11): своя роль раскрыта, остальные — по нажатию */}
      {[role, ...PREP_ROLES.filter((r) => r.id !== st.role)].map((r) => (
        <details key={r.id} className="mf-card" open={r.id === st.role} style={{ padding: "10px 14px" }}>
          <summary style={{ cursor: "pointer", fontWeight: 800, display: "flex", alignItems: "center", gap: 8 }}>
            <Art name={r.icon} size={28} /> Если ты — {r.name.toLowerCase()}{r.id === st.role ? <span style={{ color: C.ok, fontWeight: 700 }}> · твоя роль</span> : null}
          </summary>
          {DIARY_END[r.id].map((p, i) => <p key={i} className="mf-feed-es" style={{ lineHeight: 1.6, margin: "10px 0" }}><TapText text={f(p)} /></p>)}
        </details>
      ))}
      <Btn onClick={() => finish("diary")}>Прочитал(а) вслух ✓</Btn>
    </Page>
  );

  if (screen === "cross") return <Page>{header}<Cross st={st} f={f} onDone={() => finish("cross")} /></Page>;
  if (screen === "host") return <Page>{header}<HostQ st={st} f={f} onDone={() => finish("host")} /></Page>;
  if (screen === "stolen") return <Page>{header}<Quiz title="⏳ Украденные глаголы" hint="Из фразы украли глагол. Выбери форму — потом скажи всю фразу вслух."
    items={[...STOLEN.common, ...STOLEN[st.role]].map((x) => ({ show: f(x.s), opts: STOLEN_OPTIONS, ok: x.a, full: f(x.s).replace("___", x.a).replace(/^([a-záéíóú])/, (m) => m.toUpperCase()), why: STOLEN_WHY[x.a] }))}
    onDone={() => finish("stolen")} /></Page>;
  if (screen === "other") return <Page>{header}<Quiz title="🎭 Скажи о другом" hint="Это говорит о себе игрок. Как сказать то же самое о нём? Так ты обвиняешь за столом: «Creo que Carmen es de la mafia…»."
    items={OTHER.map((x) => ({ show: x.yo, opts: shuffle([x.ok, ...x.bad]), ok: x.ok, full: x.ok, long: true }))} onDone={() => finish("other")} /></Page>;
  if (screen === "tomorrow") return <Page>{header}<Quiz title="🌙 Сегодня → завтра" hint="Игра завтра. Скажи, что будет: voy a + глагол (va a haber — «будет»)."
    items={TOMORROW.map((x) => ({ show: f(x.hoy), opts: shuffle([x.ok, ...x.bad].map(f)), ok: f(x.ok), full: f(x.ok), long: true }))} onDone={() => finish("tomorrow")} /></Page>;
  if (screen === "whose") return <Page>{header}<Quiz title="🔍 Чей это дневник?" hint="Прочитай фразу. Кто её написал?"
    items={WHOSE.map((x) => ({ show: x.s, opts: PREP_ROLES.map((r) => r.id), ok: x.r, why: x.why, roles: true }))} onDone={() => finish("whose")} /></Page>;
  return null;
}

const inp = { width: "100%", boxSizing: "border-box", padding: "11px 13px", fontSize: 17, borderRadius: 10, border: `1.5px solid ${C.line}` };

// ---------- 2 · перекрёстный допрос ----------
function Cross({ st, f, onDone }) {
  const data = CROSS[st.role];
  const [i, setI] = useState(0);
  const [asked, setAsked] = useState({});
  const meStep = i < data.me.length;
  if (meStep) {
    const item = data.me[i], who = TABLE[i % TABLE.length];
    return (
      <Card style={{ borderWidth: 2 }}>
        <H>💬 Меня спрашивают · {i + 1} из {data.me.length}</H>
        <div style={{ display: "flex", gap: 10, alignItems: "center", margin: "6px 0" }}><Avatar identity={who.identity} /><b>{who.name}</b></div>
        <div style={{ fontSize: 19, fontWeight: 700, margin: "4px 0 8px" }}><TapText text={item.q} /></div>
        {isLaterQ(item.q) && <Hint>Такой вопрос за столом задают после первого действия.</Hint>}
        <Hint>Ответь вслух и жми ▶. Можно своими словами.</Hint>
        <SayRow es={f(item.a)} label="ответ" onSay={() => setI(i + 1)} />
        {item.note && <Hint>{item.note}</Hint>}
        <Btn kind="line" onClick={() => setI(i + 1)}>Ответил(а) своими словами</Btn>
      </Card>
    );
  }
  const all = data.ask.every((q) => asked[q]);
  return (
    <>
      <Card style={{ borderWidth: 2 }}>
        <H>💬 Я спрашиваю</H>
        <Hint>Задай вопрос вслух и жми ▶ — игрок ответит. У каждого своя правда… или ложь.</Hint>
        {data.ask.map((q, k) => {
          const who = TABLE[(k + 1) % TABLE.length];
          const ans = asked[q];
          return <div key={q} style={{ margin: "10px 0" }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 4 }}><Avatar identity={who.identity} /><span>Спросить: <b>{who.name}</b></span></div>
            <SayRow es={q} label="спросить" done={!!ans} doneText="✓ спросил(а)" onSay={() => { if (!ans) { const opts = TABLE_ANSWERS[q] || ["No sé."]; setAsked({ ...asked, [q]: fillPrep(opts[Math.floor(Math.random() * opts.length)], { gender: who.g }) }); } }} />
            {ans && <div style={{ margin: "6px 0 0 12px" }}><b>{who.name}:</b> <TapText text={ans} /></div>}
          </div>;
        })}
      </Card>
      {all && <Btn onClick={onDone}>Готово ✓</Btn>}
      {!all && <Btn kind="line" onClick={() => setI(0)}>↺ Ещё раз: меня спрашивают</Btn>}
    </>
  );
}

// ---------- 3 · вопросы ведущего ----------
function HostQ({ st, f, onDone }) {
  const list = [...HOST_Q.common, ...HOST_Q[st.role]];
  const [i, setI] = useState(0);
  const [hint, setHint] = useState(false);
  if (i >= list.length) return <><Card><H>🎤 Все вопросы позади</H>Отличная подготовка! На уроке эти же вопросы задаст ведущий.</Card><Btn onClick={onDone}>Готово ✓</Btn></>;
  const it = list[i];
  const next = () => { setHint(false); setI(i + 1); };
  return (
    <Card style={{ borderWidth: 2 }}>
      <H>🎤 Вопрос ведущего · {i + 1} из {list.length}</H>
      <div style={{ fontSize: 19, fontWeight: 700, margin: "6px 0 8px" }}><TapText text={it.q} /></div>
      <Hint>Ответь вслух полной фразой. Не помнишь — открой подсказку из дневника.</Hint>
      {hint ? <SayRow es={f(it.a)} label="ответ" onSay={next} />
        : <Btn kind="line" onClick={() => setHint(true)}>Подсказка из дневника</Btn>}
      <Btn onClick={next}>Ответил(а) ▶</Btn>
    </Card>
  );
}

// ---------- 4–7 · выбор ответа ----------
function Quiz({ title, hint, items, onDone }) {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState(null);
  const [right, setRight] = useState(0);
  const [firstTry, setFirstTry] = useState(true);
  const order = useMemo(() => items, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (i >= order.length) return <><Card><H>{title}</H><div style={{ fontSize: 18 }}>С первого раза: <b>{right} из {order.length}</b></div><Hint>Ошибки — не беда: это тренировка, не экзамен.</Hint></Card><Btn onClick={onDone}>Готово ✓</Btn></>;
  const it = order[i];
  const solved = pick === it.ok;
  const choose = (o) => { if (solved) return; setPick(o); if (o === it.ok && firstTry) setRight(right + 1); if (o !== it.ok) setFirstTry(false); };
  const next = () => { setPick(null); setFirstTry(true); setI(i + 1); };
  const label = (o) => it.roles ? <><Art name={`role-${o}`} size={26} /> {PREP_ROLES.find((r) => r.id === o).name}</> : <span lang="es">{o}</span>;
  return (
    <Card style={{ borderWidth: 2 }}>
      <H>{title} · {i + 1} из {order.length}</H>
      <Hint>{hint}</Hint>
      <div style={{ fontSize: 19, fontWeight: 700, margin: "6px 0 10px" }}><TapText text={it.show} /></div>
      <div style={{ display: it.long ? "grid" : "flex", flexWrap: "wrap", gap: 8 }}>
        {it.opts.map((o) => {
          const isPick = pick === o;
          const col = isPick ? (o === it.ok ? C.ok : C.bad) : null;
          return <button key={o} className="mf-choice" onClick={() => choose(o)} aria-pressed={isPick}
            style={{ textAlign: "left", borderColor: col || undefined, background: isPick ? (o === it.ok ? "#e3f1e8" : "#f6e6ea") : undefined }}>{label(o)}</button>;
        })}
      </div>
      {pick && !solved && <div style={{ color: C.bad, marginTop: 8 }}>Не то. Попробуй ещё раз.</div>}
      {solved && <div style={{ marginTop: 10 }}>
        {it.full && <div className="mf-feed-es" style={{ fontWeight: 700 }}>✓ <TapText text={it.full} /></div>}
        {it.why && <Hint>{it.why}</Hint>}
        {!it.roles && <Hint>Скажи всю фразу вслух.</Hint>}
        <Btn onClick={next}>Дальше ▶</Btn>
      </div>}
    </Card>
  );
}
