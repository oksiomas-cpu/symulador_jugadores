import React from 'react'
import ReactDOM from 'react-dom/client'
import SimuladorJugador, { KursModuleFrame, KURS_MAFIA2 } from './SimuladorJugador'
import { MafiaPlayer } from './Mafia'
import { MafiaTrain } from './MafiaTrain'
import { MafiaPrep } from './MafiaPrep'

// «Мафия»: ?mafia=train — тренировка с ботами; ?mafia — пульт игрока (сюда же переводит обычный вход «живой игры» по коду «Мафии»). Остальное — как было.
const mafia = (() => { try { return new URLSearchParams(window.location.search).get('mafia') } catch (e) { return null } })()
// ?mafia=prep — тайная комната (подготовка к игре); основной вход — дверь в здании курса глаголов.
const PrepPage = () => <MafiaPrep onBack={() => { window.location.search = '?mafia=train' }} />
// ?mafia=prep2 — тайная комната уровня 2 «El armario abierto» (Оксана 06.12.2026): вход и из тренировки «Мафии», не только из здания курса.
// Та же рамка, что в здании: прогресс сохраняется за телеграм-аккаунтом (вне Telegram — ?tgId=…).
const tgIdNow = () => { try { const u = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initDataUnsafe && window.Telegram.WebApp.initDataUnsafe.user; if (u && u.id) return u.id; const q = new URLSearchParams(window.location.search).get('tgId'); return q && /^\d+$/.test(q) ? Number(q) : null } catch (e) { return null } }
const Prep2Page = () => <KursModuleFrame mod={{ ...KURS_MAFIA2, src: KURS_MAFIA2.src + '?from=train', back: '← К тренировке' }} tgId={tgIdNow()} onClose={() => { window.location.search = '?mafia=train' }} />
const App = mafia === 'train' ? MafiaTrain : mafia === 'prep' ? PrepPage : mafia === 'prep2' ? Prep2Page : mafia !== null ? MafiaPlayer : SimuladorJugador

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
