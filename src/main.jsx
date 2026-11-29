import React from 'react'
import ReactDOM from 'react-dom/client'
import SimuladorJugador from './SimuladorJugador'
import { MafiaPlayer } from './Mafia'
import { MafiaTrain } from './MafiaTrain'

// «Мафия»: ?mafia=train — тренировка с ботами; ?mafia — пульт игрока (сюда же переводит обычный вход «живой игры» по коду «Мафии»). Остальное — как было.
const mafia = (() => { try { return new URLSearchParams(window.location.search).get('mafia') } catch (e) { return null } })()
const App = mafia === 'train' ? MafiaTrain : mafia !== null ? MafiaPlayer : SimuladorJugador

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
