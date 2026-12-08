// ============================================================
// «Мафия» · ТРЕНИРОВКА С БОТАМИ (?mafia=train). Решение Оксаны 29.11.2026.
// Игрок один, за столом боты. Выбор роли (мирный / доктор / детектив / мафия)
// и числа игроков (3/5/7). Круги, вопросы, действие, итог — как в живой игре.
// Всё считается на телефоне, без сервера. Логика ботов: src/mafiaBots.js.
// ============================================================
import React, { useRef, useState } from "react";
import { Art, Avatar, CityButton, Marks, Seat } from "./mafia-ui.jsx";
import { RulesButton, TapText, GameWords, SayRow, SAY_HINT } from "./MafiaRules.jsx";
import * as M from "./mafiaTrainEngine.js";
import * as BOT from "./mafiaBots.js";
import { MarkStrip, DedCard, DeduceStep, ConfirmTask, GapTask, Builder } from "./MafiaTrainPlus.jsx";
import * as DD from "./mafiaDeduce.js";
import * as X from "./mafiaTrainExtra.js";
import { MultiGap, FrameTask } from "./MafiaTrainExtra.jsx";
import { VISITKA, SPEECHES, GHOST_PHRASES, OPEN_MAFIA_PHRASES, MOVES, REASONS_SUPPORT, REASONS_ACCUSE, ABOUT_MARKS, SELF_DEFENSE, ROLE_HINTS, GHOST_HINT, MARKS_HINT } from "./mafiaTexts.js";

const C = { inkSoft: "#4a6558", gold: "#adc8b6", goldDeep: "#315d4b", raspberry: "#8caa97", emerald: "#206348", line: "#c1d0c2" };
const SERIF = "system-ui, sans-serif";
const ROLE = {
  civil: { name: "Мирный", icon: "role-civil", act: "Кто, по-твоему, мафия?" },
  doctor: { name: "Доктор", icon: "role-doctor", act: "Кого защищаешь?" },
  detective: { name: "Детектив", icon: "role-detective", act: "Кого подозреваешь?" },
  mafia: { name: "Мафия", icon: "role-mafia", act: "В кого стреляешь?" },
};
const ME = BOT.ME;
// Чистая игра (решение Оксаны 02.12): переключатель для всех игроков — на старте и в шапке тренировки.
// Включён: нет упражнений (конструктор фраз, хроника ночи, выводы, ser/estar, задания между выступлениями, «Мой довод»),
// фразы сразу идут в историю, остаются вопросы и ответы. Выбор запоминается на устройстве.
const NOEX_KEY = "mf_noex";
function readNoEx() {
  try { return !!localStorage.getItem(NOEX_KEY); } catch (e) { return false; }
}
let NOEX = readNoEx();
function setNoEx(v) { NOEX = !!v; try { if (v) localStorage.setItem(NOEX_KEY, "1"); else localStorage.removeItem(NOEX_KEY); } catch (e) { /* ничего */ } }
function ModeSwitch({ onChange, compact }) {
  const opt = (on, label) => <button className={"mf-choice mf-small" + (NOEX === on ? " is-on" : "")} aria-pressed={NOEX === on}
    style={{ fontWeight: NOEX === on ? 800 : 500, background: NOEX === on ? "#2f6f5e" : undefined, color: NOEX === on ? "#fff" : undefined }}
    onClick={() => { if (NOEX !== on) { setNoEx(on); onChange && onChange(on); } }}>{label}</button>;
  return <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
    {!compact && <span style={{ fontWeight: 700 }}>Режим:</span>}
    {opt(false, "📚 С упражнениями")}{opt(true, "🎭 Чистая игра")}
  </div>;
}
const TRAIN_PORTRAITS = [
  { portrait: "bun", tone: "rose" },    // Ana
  { portrait: "crop", tone: "blue" },   // Luis
  { portrait: "bob", tone: "lilac" },   // Carmen
  { portrait: "curls", tone: "ochre" }, // Diego
  { portrait: "braids", tone: "aqua" }, // Lucía
  { portrait: "shaved", tone: "plum" }, // Pablo
];

const Page = ({ children, quiet }) => <div className="mf-page"><main className="mf-wrap"><CityButton quiet={quiet} />{children}</main></div>;
const Card = ({ children, style }) => <section className="mf-card" style={style}>{children}</section>;
const H = ({ children }) => <h2 className="mf-label">{children}</h2>;
function Btn({ children, onClick, disabled, kind = "main", style }) {
  return <button className={`mf-btn ${kind === "line" ? "is-line" : ""}`} onClick={onClick} disabled={disabled} style={style}>{children}</button>;
}
const Chip = ({ on, onClick, children, disabled }) => <button className="mf-choice" onClick={onClick} disabled={disabled} aria-pressed={!!on}>{children}</button>;
const Phrase = ({ es, onClick, label }) => <SayRow es={es} onSay={onClick} label={label} />;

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
      <Page quiet>
        <header className="mf-header"><div><div className="mf-kicker">La Ciudad de los Sentidos</div><h1>Мафия · тренировка</h1></div></header>
        <div style={{ color: C.inkSoft, marginBottom: 14 }}>Ты один за столом, остальные — боты. Задаёшь вопросы, отвечаешь, проговариваешь фразы и ищешь мафию — как в живой игре.</div>
        <Card><H>Твоё имя за столом</H><input value={s.name} onChange={(e) => setSetup({ ...s, name: e.target.value.slice(0, 20) })} placeholder="Имя" style={{ width: "100%", boxSizing: "border-box", padding: "11px 13px", fontSize: 17, borderRadius: 10, border: `1.5px solid ${C.line}`, fontFamily: SERIF }} /></Card>
        <Card><H>Какую роль тренируем</H>{Object.keys(ROLE).map((r) => <Chip key={r} on={s.role === r} onClick={() => setSetup({ ...s, role: r, size: r === "civil" && s.size === 3 ? 5 : s.size })}><Art name={ROLE[r].icon} size={36} /> {ROLE[r].name}</Chip>)}</Card>
        <Card><H>Сколько игроков за столом</H>{[3, 4, 5, 6, 7].map((n) => <Chip key={n} on={s.size === n} disabled={n === 3 && s.role === "civil"} onClick={() => setSetup({ ...s, size: n })}>{n}</Chip>)}
          {s.role === "civil" && <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 4 }}>При 3 игроках мирных нет: только мафия, доктор и детектив.</div>}
          {s.size === 7 && <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 4 }}>На 7 игроков — две мафии: знают друг друга, стреляют по очереди, один выстрел на двоих.</div>}</Card>
        <Card><H>Как тренируемся</H><ModeSwitch compact onChange={rerender} />
          <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 6 }}>{NOEX ? "Чистая игра: без упражнений, только вопросы и ответы. Звёзд за задания нет." : "С упражнениями: фразы из плашек, хроника ночи, выводы, ser / estar. За каждое задание без ошибок — звезда."}</div></Card>
        <Card><H>Как ты говоришь о себе</H><Chip on={s.gender === "m"} onClick={() => setSetup({ ...s, gender: "m" })}>Я — он</Chip><Chip on={s.gender === "f"} onClick={() => setSetup({ ...s, gender: "f" })}>Я — она</Chip></Card>
        <Btn disabled={!s.gender || !s.name.trim()} onClick={() => { try { localStorage.setItem("mafia_gender_v1", JSON.stringify(s.gender)); } catch (e) { /* ничего */ } ref.current = BOT.newTraining({ ...s, name: s.name.trim() }); setUi({}); rerender(); }}>Начать тренировку</Btn>
        {(() => { const rec = X.loadTraining(); return rec ? <Card style={{ borderColor: C.emerald, borderWidth: 2 }}><H>⏸ Тренировка на паузе</H>
          <div style={{ color: C.inkSoft, marginBottom: 8 }}>{ROLE[rec.role] ? ROLE[rec.role].name : ""} · {rec.size} игроков · круг {rec.circle}. Продолжишь с начала этого круга, с теми же картами.</div>
          <Btn onClick={() => { ref.current = X.restoreTraining(rec); setUi({}); rerender(); }}>▶ Продолжить тренировку</Btn>
          <Btn kind="line" onClick={() => { X.clearTraining(); rerender(); }}>Начать заново</Btn></Card> : null; })()}
        <RulesButton tab="train" wide />
        <button className="mf-btn is-line" onClick={() => { window.location.search = "?mafia=prep"; }}>🗝 Тайная комната · уровень 1 · ser, estar, hay: дневник твоей роли</button>
        <button className="mf-btn is-line" onClick={() => { window.location.search = "?mafia=prep2"; }}>🗝 Тайная комната · уровень 2 · presente: -ar, -er, -ir + irregulares</button>
        <Btn kind="line" onClick={() => { window.location.search = "?mafia"; }} style={{ textAlign: "center" }}>← К живой игре</Btn>
      </Page>
    );
  }

  const g = T.g, gen = T.gen[ME];
  const nm = (pid) => T.names[pid];
  const gz = (t) => BOT.genderize(t, gen);
  const myRole = g.roles[ME];
  const iAmGhost = g.ghosts.includes(ME);
  const mafs = M.mafiaIds(g);
  const myMate = myRole === "mafia" ? mafs.find((x) => x !== ME) : null; // напарник по мафии (на 7)
  const push = (who, es, ru, kind = "say") => { T.feed.push({ who, es, ru, kind, circle: g.circle }); };
  const restart = () => { X.clearTraining(); ref.current = null; setUi({}); rerender(); };
  const pause = () => { X.saveTraining(T); ref.current = null; setUi({}); rerender(); };
  // Пауза (Оксана 01.12): тренировка сохраняется в начале каждого круга
  if (g.stage === "circle" && g.speakerIdx === 0 && T.savedC !== g.circle) { T.savedC = g.circle; X.saveTraining(T); }
  // Доктор по кругу: после каждого действия отмечаем, кого защитили
  if ((g.history || []).length !== (T.hseen || 0)) { T.hseen = g.history.length; X.afterAction(T); }

  const identities = {
    [ME]: { portrait: gen === "m" ? "part" : "waves", tone: "jade" },
    ...Object.fromEntries(T.bots.map((id, i) => [id, TRAIN_PORTRAITS[i]])),
  };
  const avatar = (id) => <Avatar identity={identities[id]} ghost={g.ghosts.includes(id)} />;
  const seatChoice = (id, selected, onClick) => (
    <Seat key={id} name={nm(id)} identity={identities[id]} ghost={g.ghosts.includes(id)} selected={selected} onClick={onClick} />
  );
  const stage = g.stage === "end" ? "Финал" : g.stage === "roles" ? "Ранжир" :
    g.stage === "revote" ? "Переголосование" : g.stage === "action" ? `Действие ${g.actionNo}` : `Круг ${g.circle}`;
  // Переключение посреди партии: незаконченное упражнение не теряем — фраза уходит в историю, игра идёт дальше
  const switchMode = (on) => {
    if (on) {
      if (g.stage === "result" && T.post) { T.post = null; BOT.afterResult(T); M.nextCircle(g, T.rng); T.answered = []; setUi({}); rerender(); return; }
      if (T.turn && T.turn.ex && T.turn.pending) { T.turn.pending.forEach((x) => T.feed.push(x)); T.turn.pending = null; }
      if (ui.build && !ui.said) { T.buildCb(); setUi({ ...ui, build: null, said: true }); rerender(); return; }
      if (ui.move === "frame") { setUi({ ...ui, move: null }); rerender(); return; }
    }
    rerender();
  };
  const header = (
    <>
      <header className="mf-header">
        <div><div className="mf-kicker">Тренировка</div><h1>Мафия</h1></div>
        <span className="mf-stage">{stage}</span>
        {g.stage !== "end" && <button className="mf-choice mf-small" onClick={pause}>⏸ Пауза</button>}
        <button className="mf-choice mf-small" onClick={restart}>Заново</button>
      </header>
      <div style={{ display: "flex", justifyContent: "flex-end", margin: "-4px 0 8px" }}><RulesButton tab="train" /></div>
      {g.stage !== "end" && <div style={{ marginBottom: 8 }}><ModeSwitch onChange={switchMode} /></div>}
      {myRole && <div className="mf-personal">
        <Art name={ROLE[myRole].icon} size={33} /><strong>Ты — {ROLE[myRole].name}</strong>
        {iAmGhost ? <><Art name="role-ghost" size={26} /> Фантом</> : <Marks wounds={g.B[ME]} suspicions={g.P[ME]} />}
        <span style={{ marginLeft: "auto", fontWeight: 800, whiteSpace: "nowrap" }} title="Звёзды за задания без ошибок">⭐ {T.stars || 0}</span>
      </div>}
      {g.stage !== "end" && <MarkStrip T={T} identities={identities} current={g.stage === "circle" ? g.order[g.speakerIdx] : null} />}
      {g.roles[ME] && (g.stage === "circle" || g.stage === "action" || g.stage === "revote") && <DedCard T={T} rerender={rerender} />}
    </>
  );
  const Feed = () => {
    const items = T.feed.filter((x) => x.circle === g.circle);
    const old = T.feed.filter((x) => x.circle < g.circle);
    if (!items.length && !old.length) return null;
    return (
      <Card>
        {old.length > 0 && <details style={{ marginBottom: 8 }}><summary style={{ cursor: "pointer", color: C.goldDeep, fontWeight: 700 }}>Прошлые круги — что говорили</summary>
          {old.map((x, i) => <div key={i} style={{ fontSize: 14, padding: "3px 0" }}><b>{x.kind === "ask" ? `${nm(x.who)} → ${nm(x.to)}` : nm(x.who)}</b> <span style={{ color: C.inkSoft }}>(круг {x.circle})</span>: <TapText text={x.es} /></div>)}
        </details>}
        <H>За столом · круг {g.circle}</H>
        {items.map((x, i) => (
          <div key={i} className="mf-feed-row">
            {avatar(x.who)}
            <div className="mf-feed-copy">
              <strong>{x.kind === "ask" ? `${nm(x.who)} → ${nm(x.to)}` : x.kind === "answer" ? `${nm(x.who)} отвечает` : nm(x.who)}</strong>
              <div className="mf-feed-es" lang="es"><TapText text={x.es} /></div>
            </div>
          </div>
        ))}
      </Card>
    );
  };

  // Весь разговор партии раскрывается сверху на экранах действия и переголосования (пожелание Оксаны 29.11):
  // голос зависит от сказанного — кто кого обвинял, кто что спросил и ответил.
  const TalkAll = () => T.feed.length ? (
    <details className="mf-card" style={{ padding: "10px 14px" }}>
      <summary style={{ cursor: "pointer", fontWeight: 700, color: C.goldDeep }}>💬 Разговор — кто что сказал ({T.feed.length})</summary>
      {T.feed.map((x, i) => <div key={i} style={{ fontSize: 14, padding: "4px 0", borderTop: i ? `1px dashed ${C.line}` : "none" }}>
        <b>{x.kind === "ask" ? `${nm(x.who)} → ${nm(x.to)}` : x.kind === "answer" ? `${nm(x.who)} отвечает` : nm(x.who)}</b>
        <span style={{ color: C.inkSoft }}> (круг {x.circle})</span>: <TapText text={x.es} />
      </div>)}
    </details>
  ) : null;

  // ---------- конец ----------
  if (g.stage === "end") {
    if (!T.cleared) { T.cleared = 1; X.clearTraining(); }
    const mafiaAll = mafs;
    const win = g.end.winner === "mafia";
    const iWon = (myRole === "mafia") === win;
    // Очки партии (Оксана 02.12, как в детской игре Taller): звезда за задание без ошибок, +5 за победу; итог копится на этом устройстве
    const stars = T.stars || 0, pts = stars + (iWon ? 5 : 0);
    if (!T.recorded) { T.recorded = 1; X.addScore(pts, iWon); }
    const tot = X.readScore();
    return (
      <Page>{header}
        <Card style={{ textAlign: "center" }}>
          <Art name={win ? "role-mafia" : "role-civil"} size={64} />
          <div style={{ fontSize: 22, fontWeight: 700 }}>{win ? "Победила мафия" : "Город поймал мафию"}</div>
          <div style={{ color: C.inkSoft }}>{g.end.reason}</div>
          <div style={{ marginTop: 8, fontWeight: 700, color: iWon ? C.emerald : C.raspberry }}>{iWon ? "Твоя сторона победила!" : "В этот раз не вышло — попробуй ещё."}</div>
        </Card>
        <Card style={{ textAlign: "center" }}>
          <H>Очки за партию</H>
          <div style={{ fontSize: 22, fontWeight: 700 }}>⭐ {stars}{iWon ? " + 5 за победу" : ""} = {pts}</div>
          <div style={{ marginTop: 6, color: C.inkSoft }}>Мои тренировки: партий {tot.games}, побед {tot.wins}, очков всего {tot.points}</div>
          <div style={{ marginTop: 4, color: C.inkSoft, fontSize: 14 }}>Звезда — за задание без ошибок, +5 — за победу. Пропущенное задание звезды не даёт.</div>
        </Card>
        <Card><H>Кто был кем</H>{g.players.map((p) => <div key={p.id} className="mf-reveal-row">{avatar(p.id)} <b>{nm(p.id)}</b><Art name={ROLE[g.roles[p.id]].icon} size={34} />{ROLE[g.roles[p.id]].name}<Marks wounds={g.B[p.id]} suspicions={g.P[p.id]} /></div>)}</Card>
        <Card><H>Разбор: где врала мафия ({mafiaAll.map(nm).join(", ")})</H>
          {T.lies.filter((l) => mafiaAll.includes(l.who)).length ? T.lies.filter((l) => mafiaAll.includes(l.who)).map((l, i) => <div key={i} style={{ padding: "5px 0" }}>🎭 {mafiaAll.length > 1 ? <b>{nm(l.who)}: </b> : null}{l.text}</div>) : <div style={{ color: C.inkSoft }}>Мафия почти не врала — её выдавали только голоса.</div>}
        </Card>
        {T.myGuesses.length > 0 && <Card><H>Твои догадки</H>{T.myGuesses.map((x, i) => <div key={i}>Действие {x.n}: {nm(x.pid)} {mafiaAll.includes(x.pid) ? "✅" : "✖️"}</div>)}</Card>}
        <GameWords lines={T.feed.map((x) => x.es)} />
        <Btn onClick={restart}>Ещё тренировка</Btn>
      </Page>
    );
  }

  // ---------- Ранжир ----------
  if (g.stage === "roles") return (
    <Page>{header}
      <Card style={{ textAlign: "center" }}>
        <H>Ранжир · твоя роль</H>
        <Art name={ROLE[myRole].icon} size={100} />
        <div style={{ fontSize: 26, fontWeight: 700 }}>{ROLE[myRole].name}</div>
        <div style={{ marginTop: 10, color: C.inkSoft }}>{ROLE_HINTS[myRole]}</div>
        {myMate && <div style={{ marginTop: 10, fontWeight: 700 }}>Вторая мафия — <b>{nm(myMate)}</b>. Стреляете по очереди: оба предлагаете цель, решает тот, чья очередь.</div>}
        <div style={{ marginTop: 8, color: C.inkSoft, fontSize: 14 }}>{MARKS_HINT}</div>
      </Card>
      <Btn onClick={() => { M.nextCircle(g, T.rng); T.answered = []; rerender(); }}>Круг 2 →</Btn>
    </Page>
  );

  // ---------- итог действия ----------
  if (g.stage === "result" && T.post) {
    const goOn = () => { T.post = null; BOT.afterResult(T); M.nextCircle(g, T.rng); T.answered = []; setUi({}); rerender(); };
    if (T.post === "cronica") {
      T.cr = T.cr && T.crN === g.history.length ? T.cr : X.cronica(T); T.crN = g.history.length;
      return <Page>{header}<MultiGap key={"cr" + g.history.length} title={`🌙 Crónica de la noche · действие ${g.history[g.history.length - 1].n}`} sub="Дон Вербо рассказывает, что случилось ночью. Смотри на карты и вставляй формы ser, estar, hay." text={T.cr} onDone={(e) => { if (!e) T.stars = (T.stars || 0) + 1; T.post = "deduce"; rerender(); }} /></Page>;
    }
    if (T.post === "deduce") return <Page>{header}<DeduceStep T={T} onNext={() => {
      T.asked = T.asked || {}; T.task = DD.confirmTask(g, ME, T.names, T.gen, T.asked, T.prevFacts, g.history.length, T.rng);
      T.post = T.task ? "confirm" : null; if (!T.task) goOn(); else rerender(); }} /></Page>;
    return <Page>{header}<ConfirmTask key={g.history.length} task={T.task} T={T} onDone={(e) => { if (!e) T.stars = (T.stars || 0) + 1; goOn(); }} /></Page>;
  }
  if (g.stage === "result") {
    const last = g.history[g.history.length - 1];
    const r = g.result;
    return (
      <Page>{header}
        {last.dB[ME] ? <Card><div className="mf-alert"><Art name="mark-wound" size={36} />В тебя выстрелили</div></Card> : null}
        {last.shot === ME && last.protect === ME ? <Card><div className="mf-alert"><Art name="mark-saved" size={36} />В тебя стреляли — доктор спас</div></Card> : null}
        {last.protect === ME && (last.susp === ME || last.cityChoice === ME) ? <Card><div className="mf-alert"><Art name="mark-saved" size={36} />Тебя подозревали — доктор спас</div></Card> : null}
        {last.dP[ME] ? <Card><div className="mf-alert"><Art name="mark-suspect" size={36} />Тебя подозревают</div></Card> : null}
        <Card><H>Итог действия {r.n}</H>
          <div style={{ fontSize: 18, lineHeight: 1.5 }}>
            {!r.voteHeld ? "🗳 В первом действии голосования нет." : r.cityChoice ? <>🗳 Город выбрал: <b>{nm(r.cityChoice)}</b></> : "🗳 Большинства нет — метки нет."}
            {[["Голоса против", r.voteCount], ["Переголосование", r.revoteCount]].map(([lb, c]) => c && Object.keys(c).length ? <div key={lb} style={{ fontSize: 15, color: C.inkSoft }}><b>{lb}</b>{Object.keys(c).sort((a, b) => c[b] - c[a]).map((p) => <div key={p} className="mf-vote-row">{avatar(p)}<span>{nm(p)}</span><b>{c[p]}</b></div>)}</div> : null)}
            <br />
            {r.eliminated.length ? r.eliminated.map((e) => <div key={e.id}><Art name="role-ghost" /> Выбывает <b>{nm(e.id)}</b> — <Art name={ROLE[e.role].icon} /> {ROLE[e.role].name}</div>) : (r.caught || []).length ? null : "Никто не выбыл."}
            {(r.caught || []).map((e) => <div key={"c" + e.id} style={{ fontWeight: 700 }}><Art name="role-mafia" /> Поймана мафия: <b>{nm(e.id)}</b>! Вторая мафия ещё за столом.</div>)}
          </div>
        </Card>
        <Btn onClick={() => { if (NOEX) { T.post = null; BOT.afterResult(T); M.nextCircle(g, T.rng); T.answered = []; setUi({}); rerender(); } else { T.post = "cronica"; rerender(); } }}>{NOEX ? `Круг ${g.circle + 1} →` : "🌙 Хроника ночи →"}</Btn>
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
      <Page>{header}<TalkAll />
        <Card><H>Переголосование</H>
          <div style={{ marginBottom: 8 }}>Поровну голосов у: <b>{cands.map(nm).join(", ")}</b>. Голосуем только между ними.</div>
          {iAmGhost || cands.filter((c) => c !== ME).length === 0
            ? <Btn onClick={() => finish(null)}>Дальше</Btn>
            : <div className="mf-seats">{cands.filter((c) => c !== ME).map((c) => seatChoice(c, false, () => finish(c)))}</div>}
        </Card>
      </Page>
    );
  }

  // ---------- действие ----------
  if (g.stage === "action") {
    const vo = M.voteOpen(g);
    const done = () => {
      const inputs = X.fixBotDoctor(T, BOT.botActs(T, myRole === "mafia" ? ui.target : null));
      if (!iAmGhost) {
        const c = M.checkAct(g, ME, { vote: ui.vote, target: ui.target });
        if (c.ok) inputs[`act:${g.actionNo}:${ME}`] = c.value;
        if (myRole === "civil" && ui.target) T.myGuesses.push({ n: g.actionNo, pid: ui.target });
      }
      T.prevFacts = [...DD.facts(g, ME).keys()];
      M.closeAction(g, inputs, true); setUi({}); rerender();
    };
    if (iAmGhost) return <Page>{header}<Card><H>Действие {g.actionNo}</H>Ты фантом: голоса и тайного хода нет. Остальные нажимают.</Card><Btn onClick={done}>👻 Я фантом — дальше</Btn></Page>;
    const vt = M.voteTargets(g, ME), st = myRole === "doctor" ? X.docTargets(T, ME) : M.secretTargets(g, ME);
    const docNote = myRole === "doctor" ? <div style={{ fontSize: 14, color: C.inkSoft, marginBottom: 6 }}>Защищаешь по кругу: каждого по разу, порядок выбираешь сам. Себя — когда захочешь, но не в первом действии и не два действия подряд. Без просьбы никого два действия подряд. Кто попросил защиты — того можно вне очереди и даже второй раз подряд, раз за круг.{(T.cycle || []).length ? <> Уже защищены в этом круге: <b>{T.cycle.map(nm).join(", ")}</b>.</> : null}{(T.req || []).length ? <> Просят защиты: <b>{[...new Set(T.req.map((q) => nm(q.who)))].join(", ")}</b>.</> : null}</div> : null;
    const ok = (!vo || ui.vote) && ui.target;
    // две мафии: напарник предлагает, решает тот, чья очередь
    const mateLive = myMate && !g.ghosts.includes(myMate);
    const iShoot = mateLive && M.mafiaShooter(g) === ME;
    const mateProp = mateLive ? BOT.botProposal(T, myMate) : null;
    const mafNote = mateLive ? <div style={{ fontSize: 15, marginBottom: 8, padding: "8px 10px", borderRadius: 10, background: "#fbeef0" }}>
      {iShoot ? <>🔫 <b>Сейчас решаешь ты.</b> {nm(myMate)} предлагает: <b>{nm(mateProp)}</b>. Выбери цель — свою или предложенную.</>
        : <>🤝 <b>Сейчас решает {nm(myMate)}.</b> {T.gen[myMate] === "f" ? "Она" : "Он"} предлагает: <b>{nm(mateProp)}</b>. Предложи свою цель — {nm(myMate)} решит, чью взять.</>}
    </div> : null;
    return (
      <Page>{header}<TalkAll />
        <div style={{ textAlign: "center", color: C.goldDeep, fontWeight: 700, letterSpacing: 1, margin: "4px 0 10px" }}>ДЕЙСТВИЕ {g.actionNo} · 👁 ГЛАЗА В ПУЛЬТ</div>
        {vo && <Card><H><Art name="mark-vote" /> 1 · Кого подозревает город?</H><div className="mf-seats">{vt.map((p) => seatChoice(p, ui.vote === p, () => setUi({ ...ui, vote: p })))}</div></Card>}
        <Card><H><Art name={ROLE[myRole].icon} /> {vo ? "2" : "1"} · {mateLive && !iShoot ? "Кого предлагаешь?" : ROLE[myRole].act}</H>{docNote}{mafNote}<div className="mf-seats">{st.map((p) => seatChoice(p, ui.target === p, () => setUi({ ...ui, target: p })))}</div></Card>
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

  // ser / estar с прилагательными, раз за круг (с круга 2), перед действием
  T.adjDone = T.adjDone || {};
  if (circleOver && g.circle >= 2 && !T.adjDone[g.circle] && !NOEX) {
    T.adj = T.adj && T.adjC === g.circle ? T.adj : X.adjTask(T); T.adjC = g.circle;
    return <Page>{header}<MultiGap key={"adj" + g.circle} title="✏️ Ser или estar? Меняется смысл" sub="Одно и то же слово, другой смысл. Прочитай всю фразу, потом выбирай." text={T.adj.txt} rule={T.adj.rule} onDone={(e) => { if (!e) T.stars = (T.stars || 0) + 1; T.adjDone[g.circle] = 1; rerender(); }} /></Page>;
  }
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
      const items = [];
      const sp = BOT.botSpeech(T, speaker);
      items.push({ who: speaker, es: sp.es, ru: sp.ru, kind: "say", circle: g.circle });
      // Карты на стол (с круга 3): бот открывает карту, мафия может соврать, просит защиты
      X.botOpen(T, speaker).forEach((x) => items.push({ who: x.who || speaker, es: x.es, ru: "", kind: "say", circle: g.circle }));
      if (g.circle >= 2) {
        const q = BOT.botAsk(T, speaker);
        const qx = BOT.findQ(q.qid);
        T.answered.push(q.to);
        items.push({ who: speaker, to: q.to, es: qx.es, ru: qx.ru, kind: "ask", circle: g.circle });
        if (q.to !== ME) { const a = BOT.botAnswer(T, q.to, q.qid, speaker); items.push({ who: q.to, es: a.es, ru: "", kind: "answer", circle: g.circle }); }
        else T.turn = { askedMe: q.qid, asker: speaker };
      }
      // Упражнение круга (Оксана 01.12): одна реплика бота за круг — пропуск ser / estar / hay или «найди ошибку», виды чередуются
      T.exDone = T.exDone || {};
      const exItem = !NOEX && g.circle >= 2 && !T.exDone[g.circle] && items.find((x) => DD.gapify(x.es));
      if (exItem) { T.exDone[g.circle] = 1; T.turn.ex = { who: nm(exItem.who), es: exItem.es, mode: g.circle % 2 ? "err" : "gap" }; T.turn.pending = items; }
      else items.forEach((x) => T.feed.push(x));
    }
    const turn = T.turn;
    const qq = turn.askedMe ? BOT.findQ(turn.askedMe) : null;
    if (turn.ex && turn.pending) return (
      <Page>{header}<Feed />
        <GapTask key={key} who={turn.ex.who} es={turn.ex.es} mode={turn.ex.mode} onDone={(e) => { if (!e) T.stars = (T.stars || 0) + 1; turn.pending.forEach((x) => T.feed.push(x)); turn.pending = null; rerender(); }} />
      </Page>
    );
    return (
      <Page>{header}<Feed />
        {qq && !ui.answered ? (
          <Card style={{ borderColor: C.gold, borderWidth: 2 }}>
            <H>{avatar(turn.asker)} Тебя спрашивает {nm(turn.asker)}</H>
            <div style={{ fontSize: 18, fontWeight: 700 }}><TapText text={qq.es} /></div>
            <div style={{ fontSize: 14, color: C.inkSoft, marginBottom: 6 }}>Проговори ответ вслух — правду или ложь, решаешь ты — и жми ▶ справа.</div>
            <div style={{ fontWeight: 700, margin: "6px 0" }}>Sí…</div>{qq.si.map((t, i) => <Phrase key={"s" + i} label="ответ" es={gz(t)} onClick={() => { push(ME, gz(t), "", "answer"); setUi({ ...ui, answered: true }); }} />)}
            <div style={{ fontWeight: 700, margin: "6px 0" }}>No…</div>{qq.no.map((t, i) => <Phrase key={"n" + i} label="ответ" es={gz(t)} onClick={() => { push(ME, gz(t), "", "answer"); setUi({ ...ui, answered: true }); }} />)}
            <Btn kind="line" onClick={() => setUi({ ...ui, answered: true })}>Ответил(а) своими словами</Btn>
          </Card>
        ) : <Btn onClick={next}>Дальше ▶</Btn>}
      </Page>
    );
  }

  // мой ход
  const live = M.alive(g).filter((x) => x !== ME);
  const said = ui.said;
  // Своя фраза собирается из плашек (Оксана 01.12): выбрал смысл → конструктор → фраза в историю
  const sayB = (es0, ru, side) => { const es = g.circle === 1 ? es0.replace("…", nm(ME)).replace(/ ([.,])/g, "$1") : es0; if (NOEX) { push(ME, es, ru); if (side) side(); setUi({ ...ui, said: true }); return; } T.buildCb = () => { push(ME, es, ru); if (side) side(); }; setUi({ ...ui, build: { es, ru } }); };
  // Мой довод (с круга 3): рамка растёт от круга к кругу
  if (ui.move === "frame" && !said && !ui.build) {
    T.frameK = T.frameK || {};
    if (!T.frameK[g.circle]) T.frameK[g.circle] = X.frameKind(T);
    const k = T.frameK[g.circle];
    return <Page>{header}<Feed />
      <FrameTask key={"fr" + g.circle} T={T} kind={k} onCancel={() => setUi({ ...ui, move: null })} onDone={(e, es, v) => {
        if (!e) T.stars = (T.stars || 0) + 1; push(ME, es, "");
        const t = X.frameTarget(T, k, v); if (t) BOT.playerAccuse(T, t);
        setUi({ ...ui, said: true, move: null }); }} />
    </Page>;
  }
  if (ui.build && !said) return (
    <Page>{header}<Feed />
      <Builder key={ui.build.es} es={ui.build.es} ru={ui.build.ru} onCancel={() => setUi({ ...ui, build: null })} onDone={(e) => { if (!e) T.stars = (T.stars || 0) + 1; T.buildCb(); setUi({ ...ui, build: null, said: true }); }} />
    </Page>
  );
  let speechBlock;
  if (g.circle === 1) speechBlock = VISITKA.map((p) => <Phrase key={p.id} es={gz(p.es)} ru={p.ru} onClick={() => sayB(gz(p.es), p.ru)} />);
  else if (iAmGhost || g.circle === 2) speechBlock = (iAmGhost ? (myRole === "mafia" ? OPEN_MAFIA_PHRASES : GHOST_PHRASES) : SPEECHES[myRole][2]).map((p) => <Phrase key={p.id} es={gz(p.es)} ru={p.ru} onClick={() => sayB(gz(p.es), p.ru)} />);
  else {
    const mv = ui.move, tg = ui.tgt;
    const reasons = mv === "acc" ? REASONS_ACCUSE : REASONS_SUPPORT;
    speechBlock = <>
      <div style={{ color: C.inkSoft, fontSize: 14, marginBottom: 6 }}>Защити себя, поддержи другого или обвини.</div>
      <Chip on={mv === "acc"} onClick={() => setUi({ ...ui, move: "acc", tgt: null })}>Обвиняю</Chip>
      <Chip on={mv === "sup"} onClick={() => setUi({ ...ui, move: "sup", tgt: null })}>Поддерживаю</Chip>
      <Chip on={mv === "me"} onClick={() => setUi({ ...ui, move: "me", tgt: null })}>О себе</Chip>
      <Chip on={mv === "open"} onClick={() => setUi({ ...ui, move: "open", tgt: null })}>🃏 Карты на стол</Chip>
      {!NOEX && <Chip on={mv === "frame"} onClick={() => setUi({ ...ui, move: "frame", tgt: null })}>🗣 Мой довод</Chip>}
      {mv === "open" && X.openPhrases(T).map((p) => <Phrase key={p.id} es={p.es} ru={p.ru} onClick={() => sayB(p.es, p.ru, () => X.sayOpen(T, p))} />)}
      {mv === "acc" && tg && (() => { const p = X.knowPhrase(T, tg); return <Phrase key="know" es={p.es} ru={p.ru} onClick={() => sayB(p.es, p.ru, () => BOT.playerAccuse(T, tg))} />; })()}
      {mv === "sup" && tg && ["doctor", "detective"].filter((r) => r !== myRole).map((r) => { const p = X.guessPhrase(T, tg, r); return <Phrase key={"g" + r} es={p.es} ru={p.ru} onClick={() => sayB(p.es, p.ru)} />; })}
      {(mv === "acc" || mv === "sup") && <div className="mf-seats">{live.map((p) => seatChoice(p, tg === p, () => setUi({ ...ui, tgt: p })))}</div>}
      {(mv === "acc" || mv === "sup") && tg && reasons.filter((r) => !r.es.includes("…")).map((r) => {
        const es = `Creo que ${nm(tg)} ${mv === "acc" ? "es" : "no es"} de la mafia, porque ${r.es}`;
        const ru = `Думаю, ${nm(tg)} ${mv === "acc" ? "—" : "не"} мафия, потому что ${r.ru}`;
        return <Phrase key={r.id} es={es} ru={ru} onClick={() => sayB(es, ru, () => (mv === "acc" ? BOT.playerAccuse(T, tg) : BOT.playerSupport(T, tg)))} />;
      })}
      {mv === "me" && [...SELF_DEFENSE, ...ABOUT_MARKS, ...SPEECHES[myRole][3]].map((p) => <Phrase key={p.id + p.es} es={gz(p.es)} ru={p.ru} onClick={() => sayB(gz(p.es), p.ru)} />)}
    </>;
  }
  const canAsk = g.circle >= 2;
  const targets = BOT.askTargetsFor(T, ME);
  const askBlock = canAsk && said && !ui.asked && (
    <Card style={{ borderColor: C.raspberry }}>
      <H><Art name="mark-question" /> Задай вопрос</H>
      <div style={{ color: C.inkSoft, fontSize: 14, marginBottom: 6 }}>Кого спросить:</div>
      <div className="mf-seats">{targets.map((p) => seatChoice(p, ui.qTo === p, () => setUi({ ...ui, qTo: p, topic: null })))}</div>
      {ui.qTo && <div style={{ marginTop: 6 }}>{BOT.questionsFor(T, ui.qTo).map((t) => <Chip key={t.id} on={ui.topic === t.id} onClick={() => setUi({ ...ui, topic: t.id })}>{t.title}</Chip>)}</div>}
      {ui.qTo && ui.topic && BOT.questionsFor(T, ui.qTo).find((t) => t.id === ui.topic).questions.map((q) => (
        <Phrase key={q.id} label="спросить" es={q.es} onClick={() => {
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
      {!said && <Card style={{ borderColor: C.raspberry, borderWidth: 2 }}><H>{avatar(ME)} Твоя очередь{iAmGhost ? " · фантом" : ""}</H>{iAmGhost && <div style={{ color: C.inkSoft, fontSize: 14, marginBottom: 6 }}>{GHOST_HINT}</div>}<div style={{ color: C.inkSoft, fontSize: 14, marginBottom: 6 }}>Проговори фразу вслух и жми ▶ справа — она попадёт в историю. На слово нажимай, чтобы узнать перевод. Сказал(а) своё — жми «Сказал(а) своими словами».</div>{speechBlock}{(g.circle <= 2 || iAmGhost || ui.move) && <Btn kind="line" onClick={() => setUi({ ...ui, said: true })}>Сказал(а) своими словами</Btn>}</Card>}
      {askBlock}
      {said && (!canAsk || ui.asked) && <Btn onClick={next}>Дальше ▶</Btn>}
    </Page>
  );
}

