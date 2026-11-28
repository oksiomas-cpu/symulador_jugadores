import React from 'react'
import ReactDOM from 'react-dom/client'
import SimuladorJugador from './SimuladorJugador'
import { MafiaHost, MafiaPlayer, MafiaDemo } from './Mafia'

// «Мафия»: ?mafia=host — пульт ведущего, ?mafia — пульт игрока, ?mafia=demo — пробная партия с ботами. Остальное — как было.
const mafia = (() => { try { return new URLSearchParams(window.location.search).get('mafia') } catch (e) { return null } })()
const App = mafia === 'host' ? MafiaHost : mafia === 'demo' ? MafiaDemo : mafia !== null ? MafiaPlayer : SimuladorJugador

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
