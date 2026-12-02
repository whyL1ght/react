import { useMemo, useRef, useState } from 'react'
import Playground from './Playground.jsx'
import { AudioEngine, SCALES } from './audio.js'

export default function App() {
  const audio = useMemo(() => new AudioEngine(), [])
  const pg = useRef(null)
  const [started, setStarted] = useState(false)
  const [stats, setStats] = useState({ balls: 0, platforms: 0, hits: 0 })
  const [panelOpen, setPanelOpen] = useState(() => window.innerWidth > 600)
  const [s, setS] = useState({
    tool: 'draw',
    scale: 'Пентатоника',
    bounce: 0.82,
    volume: 0.6,
    rain: false,
    gravityFlip: false,
    paused: false,
  })
  const set = (patch) => setS((prev) => ({ ...prev, ...patch }))

  const begin = () => {
    audio.start()
    setStarted(true)
    pg.current?.spawn(6)
  }

  return (
    <div className="app">
      <Playground ref={pg} settings={s} audio={audio} onStats={setStats} />

      <header className="hud">
        <h1>
          Gravity <span>Playground</span>
        </h1>
        <p className="stats">
          <b>{stats.hits}</b> нот · <b>{stats.balls}</b> шариков · <b>{stats.platforms}</b> платформ
        </p>
      </header>

      {!started && (
        <div className="intro">
          <div className="card">
            <h2>Физика, которая играет музыку</h2>
            <ul>
              <li><b>Потяни</b> по экрану — появится платформа. Короткая звучит высоко, длинная — низко.</li>
              <li><b>Тапни</b> — упадёт шарик.</li>
              <li>Каждый удар шарика о платформу — нота.</li>
            </ul>
            <button className="primary" onClick={begin}>▶ Начать играть</button>
            <small>Нужен звук 🔊</small>
          </div>
        </div>
      )}

      <button className="toggle" onClick={() => setPanelOpen((v) => !v)} aria-label="Панель">
        {panelOpen ? '✕' : '☰'}
      </button>

      <aside className={`panel ${panelOpen ? '' : 'hidden'}`}>
        <div className="row tools">
          <button className={s.tool === 'draw' ? 'on' : ''} onClick={() => set({ tool: 'draw' })}>✏️ Рисовать</button>
          <button className={s.tool === 'erase' ? 'on' : ''} onClick={() => set({ tool: 'erase' })}>🧽 Стереть</button>
        </div>

        <label className="field">
          <span>Гамма</span>
          <select value={s.scale} onChange={(e) => set({ scale: e.target.value })}>
            {Object.keys(SCALES).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Упругость <i>{Math.round(s.bounce * 100)}%</i></span>
          <input type="range" min="0.3" max="1" step="0.01" value={s.bounce} onChange={(e) => set({ bounce: +e.target.value })} />
        </label>

        <label className="field">
          <span>Громкость <i>{Math.round(s.volume * 100)}%</i></span>
          <input
            type="range" min="0" max="1" step="0.01" value={s.volume}
            onChange={(e) => { set({ volume: +e.target.value }); audio.setVolume(+e.target.value) }}
          />
        </label>

        <div className="row">
          <button className={s.rain ? 'on' : ''} onClick={() => set({ rain: !s.rain })}>🌧 Дождь</button>
          <button className={s.gravityFlip ? 'on' : ''} onClick={() => set({ gravityFlip: !s.gravityFlip })}>🔄 Гравитация</button>
        </div>
        <div className="row">
          <button onClick={() => pg.current?.spawn(10)}>🎲 +10 шариков</button>
          <button className={s.paused ? 'on' : ''} onClick={() => set({ paused: !s.paused })}>{s.paused ? '▶ Пуск' : '⏸ Пауза'}</button>
        </div>
        <div className="row">
          <button onClick={() => pg.current?.undo()}>↩ Отменить</button>
          <button className="danger" onClick={() => pg.current?.clear()}>🗑 Очистить</button>
        </div>
      </aside>
    </div>
  )
}
