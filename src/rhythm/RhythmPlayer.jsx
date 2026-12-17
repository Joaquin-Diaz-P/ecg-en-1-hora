import { useMemo, useState, useRef } from 'react'
import useLabels from '../heart/useLabels'
import { Pause, Play, Tag, Maximize2, Minimize2, RotateCcw } from 'lucide-react'
import { Grid } from '../guide/Shared'
import Heart from '../heart/Heart'
import useCycle from '../heart/useCycle'
import Conduction from './Conduction'
import { surfaceSignal, chambers, moment, simulation, stripPath } from './engine'

const colors = { P: '#0f9f62', QRS: '#0f9f62', AV: '#c48a00', T: '#7c3aed' }
// Separa un intervalo que cruza el final del bucle en dos tramos visibles.
function pieces(start, end, d) {
  const a = ((start % d) + d) % d,
    b = a + (end - start)
  return b <= d
    ? [[a, b]]
    : [
        [a, d],
        [0, b - d],
      ]
}

function Strip({ sim, time, seek }) {
  const d = sim.duration
  const pps = 1000 / d,
    mm = pps * 0.04,
    ppm = mm * 10
  const height = Math.round(mm * 24),
    base = mm * sim.baselineMm
  const trace = useMemo(() => stripPath(sim, pps, ppm, base), [sim, pps, ppm, base])
  const now = moment(sim, time)
  const lit = now.active.filter((w) => colors[w.kind])
  if (!lit.length && (sim.atrialMode || sim.ventMode))
    lit.push({ kind: 'P', start: now.t - 0.06, end: now.t + 0.06 })
  function pick(e) {
    const matrix = e.currentTarget.getScreenCTM()
    if (!matrix) return
    const x = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse()).x
    seek(Math.max(0, Math.min(d - 0.001, (d * x) / 1000)))
  }
  return (
    <svg
      className="rhythm-strip"
      viewBox={'0 0 1000 ' + height}
      role="img"
      aria-label="ECG didáctico sincronizado en DII"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        pick(e)
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) pick(e)
      }}
    >
      <Grid size={mm} />
      {lit.flatMap((w, i) =>
        pieces(w.start, w.end, d).map(([a, b], j) => (
          <rect
            key={i + '-' + j}
            x={a * pps}
            width={(b - a) * pps}
            height={height}
            fill={colors[w.kind]}
            opacity=".1"
          />
        )),
      )}
      <path d={trace} fill="none" stroke="#3a2833" strokeWidth="2.2" strokeLinejoin="round" />
      {lit.flatMap((w, i) =>
        pieces(w.start, w.end, d).map(([a, b], j) => (
          <path
            key={i + '-' + j}
            d={stripPath(sim, pps, ppm, base, a, b)}
            fill="none"
            stroke={colors[w.kind]}
            strokeWidth="4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )),
      )}
      <path d={'M' + now.t * pps + ' 0V' + height} stroke="#b01647" strokeWidth="2" />
      <circle cx={now.t * pps} cy={height - 6} r="5" fill="#b01647" />
      <text x="10" y="22" fontSize="17" fontWeight="700" fill="#7b4b5f">
        DII
      </text>
    </svg>
  )
}

export default function RhythmPlayer({ item, compact = false, initialRatio }) {
  const [chosen, setRatio] = useState(null)
  const [previous, setPrevious] = useState(initialRatio)
  if (initialRatio !== previous) {
    setPrevious(initialRatio)
    setRatio(null)
  }
  const ratio = chosen ?? initialRatio
  const sim = simulation(item.id, ratio)
  const { time, playing, toggle, speed, setSpeed, seek } = useCycle(
    0,
    sim.duration,
    true,
    sim.atrialMode ? 0.1 : 0.5,
    item.id,
  )
  const [large, expand] = useState(false)
  const controls = useRef()
  const [opened, setOpened] = useState(true)
  const [fallback, setFallback] = useState(false)
  const [labels, toggleLabels] = useLabels()
  const now = moment(sim, time)

  return (
    <div
      className={'rhythm-player' + (large ? ' player-large' : compact ? ' compact' : '')}
      onKeyDown={(e) => {
        if (e.key === 'Escape') expand(false)
      }}
    >
      <div className="rhythm-stage">
        <div className="rhythm-visual">
          {large && <strong className="player-title">{item.name}</strong>}
          <div className="between">
            {fallback ? (
              <strong>Esquema</strong>
            ) : (
              <button
                className="outline rhythm-cut"
                aria-pressed={opened}
                onClick={() => setOpened(!opened)}
              >
                {opened ? 'Cerrar corazón' : 'Abrir corazón'}
              </button>
            )}
            <div className="player-tools">
              {!fallback && (
                <button
                  className="icon-btn"
                  aria-label="Restablecer vista"
                  onClick={() => controls.current?.reset()}
                >
                  <RotateCcw size={15} />
                </button>
              )}
              <button
                className="icon-btn"
                disabled={!opened && !fallback}
                aria-pressed={labels && (opened || fallback)}
                aria-label="Etiquetas"
                title={labels ? 'Ocultar etiquetas y flechas' : 'Mostrar etiquetas y flechas'}
                onClick={toggleLabels}
              >
                <Tag size={16} />
              </button>
              <button
                className="icon-btn"
                aria-label={large ? 'Reducir simulación' : 'Ampliar simulación'}
                onClick={() => expand(!large)}
              >
                {large ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              </button>
            </div>
          </div>
          {/* El dibujo original solo se usa como alternativa si falta WebGL. */}
          <div className="rhythm-3d">
            <Heart
              time={time}
              electric
              rhythm={{ ...chambers(sim, time), surface: surfaceSignal(sim, now) }}
              controlsRef={controls}
              arrows={labels}
              cut={opened}
              onFail={() => setFallback(true)}
              sim={sim}
              showNames={labels}
              poster={<Conduction sim={sim} time={time} labels={labels} />}
            />
          </div>
        </div>
        <div className="rhythm-side">
          {sim.ratio && (
            <div className="flutter-switch">
              <span>Conducción AV</span>
              <div className="segmented">
                {[4, 2].map((n) => (
                  <button key={n} aria-pressed={ratio === n} onClick={() => setRatio(n)}>
                    {n}:1
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="facts">
            <span>{item.type === 'REGULAR' ? 'Regular' : 'Irregular'}</span>
            <span>{sim.rate ? '≈ ' + sim.rate + ' lpm' : 'Sin frecuencia medible'}</span>
            <span>
              QRS {sim.ventMode === 'vf' ? 'no identificable' : sim.wide ? 'ancho' : 'angosto'}
            </span>
          </div>
          <p className={'now ' + now.mood} aria-live="off">
            {now.text}
          </p>
          {labels && sim.labels.length > 0 && (
            <p className="rhythm-key">{sim.labels.map(([name]) => name).join(' · ')}</p>
          )}
          <p className="side-mechanism">{item.desc}</p>
          <div className="legend rhythm-legend">
            <span className="dep">Despolarización</span>
            <span hidden={!opened && !fallback} className="av">
              Nodo AV · His
            </span>
            {sim.ventricles.some((v) => v.hasT) && <span className="rep">Repolarización</span>}
            {(sim.blocked.length > 0 || sim.id.startsWith('bloqueo-av-3')) && (
              <span hidden={!opened && !fallback} className="block">
                Bloqueo
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="strip-box">
        <div className="between chart-info">
          <strong>ECG didáctico</strong>
          <span>25 mm/s · 10 mm/mV · toca el trazado para detenerlo</span>
        </div>
        <Strip sim={sim} time={time} seek={seek} />
        <div className="playback">
          <button
            className="primary play"
            aria-label={playing ? 'Pausar' : 'Reproducir'}
            onClick={toggle}
          >
            {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
          </button>
          <input
            className="rhythm-scrub"
            type="range"
            aria-label="Instante del ritmo"
            min={0}
            max={Math.floor(sim.duration * 1000) - 1}
            value={Math.round(now.t * 1000)}
            onChange={(e) => seek(Number(e.target.value) / 1000)}
          />
          <output>
            {now.t.toFixed(2).replace('.', ',')} / {sim.duration.toFixed(2).replace('.', ',')} s
          </output>
          <select
            aria-label="Velocidad de reproducción"
            value={speed}
            onChange={(e) => setSpeed(+e.target.value)}
          >
            {[1, 0.5, 0.35, 0.25, 0.1].map((s) => (
              <option key={s} value={s}>
                {String(s).replace('.', ',')}×
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  )
}
