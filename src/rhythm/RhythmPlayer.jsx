import { useCallback, useMemo, useRef, useState } from 'react'
import { Pause, Play, Tag, Maximize2, Minimize2, RotateCcw } from 'lucide-react'
import { Grid } from '../guide/Shared'
import Heart from '../heart/Heart'
import useCycle, { useClock } from '../heart/useCycle'
import useLabels from '../heart/useLabels'
import { recenter } from '../heart/leadCamera'
import useOverlay from '../useOverlay'
import useScrub from '../useScrub'
import Slider from '../Slider'
import Conduction from './Conduction'
import { moment, simulation, stripPath } from './engine'

const colors = { P: '#0f9f62', QRS: '#0f9f62', AV: '#c48a00', T: '#7c3aed' }
// Papel de reserva sobre el trazado. La hoja de estilos muestra el que necesita la etiqueta.
const above = 40
const seconds = (t) => t.toFixed(2).replace('.', ',')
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
// Tramos que se iluminan en un instante, como texto para saber si cambiaron.
function litAt(sim, t) {
  const now = moment(sim, t)
  const lit = now.active.filter((w) => colors[w.kind])
  if (!lit.length && (sim.atrialMode || sim.ventMode))
    lit.push({ kind: 'P', start: now.t - 0.06, end: now.t + 0.06 })
  return JSON.stringify(
    lit.flatMap((w) => pieces(w.start, w.end, sim.duration).map(([a, b]) => [w.kind, a, b])),
  )
}

// El resalte va bajo el trazado y el tramo de color encima.
function Lit({ clock, sim, pps, height, path }) {
  const lit = JSON.parse(useClock(clock, (t) => litAt(sim, t)))
  return lit.map(([kind, a, b], i) =>
    path ? (
      <path
        key={i}
        d={path(a, b)}
        fill="none"
        stroke={colors[kind]}
        strokeWidth="4"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    ) : (
      <rect
        key={i}
        x={a * pps}
        y={-above}
        width={(b - a) * pps}
        height={height + above}
        fill={colors[kind]}
        opacity=".1"
      />
    ),
  )
}
function Cursor({ clock, pps, height }) {
  const x = useClock(clock) * pps
  return (
    <g transform={'translate(' + x + ' 0)'}>
      <path d={'M0 -' + above + 'V' + height} stroke="#b01647" strokeWidth="2" />
      {/* En los extremos la esquina redondeada cortaría el punto. */}
      {x > 8 && x < 992 && <circle cy={height - 6} r="5" fill="#b01647" />}
    </g>
  )
}
function Strip({ sim, clock, seek }) {
  const d = sim.duration
  const pps = 1000 / d,
    mm = pps * 0.04
  const height = Math.round(mm * 24)
  const path = useCallback(
    (from, to) => stripPath(sim, pps, mm * 10, mm * sim.baselineMm, from, to),
    [sim, pps, mm],
  )
  const trace = useMemo(() => path(), [path])
  const scrub = useScrub((e) => {
    const matrix = e.currentTarget.getScreenCTM()
    if (!matrix) return
    const x = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse()).x
    seek(Math.max(0, Math.min(d - 0.001, (d * x) / 1000)))
  })
  return (
    <svg
      className={'rhythm-strip' + (sim.id === 'tv-polimorfica' ? ' crowded' : '')}
      viewBox={'0 0 1000 ' + height}
      preserveAspectRatio="xMidYMax meet"
      role="img"
      aria-label="ECG didáctico sincronizado en DII"
      {...scrub}
    >
      <Grid size={mm} top={-above} />
      <Lit clock={clock} sim={sim} pps={pps} height={height} />
      <path d={trace} fill="none" stroke="#3a2833" strokeWidth="2.2" strokeLinejoin="round" />
      <Lit clock={clock} sim={sim} path={path} />
      <Cursor clock={clock} pps={pps} height={height} />
      <text x="10" y="22" fontSize="17" fontWeight="700" fill="#7b4b5f">
        DII
      </text>
    </svg>
  )
}
function Now({ clock, sim }) {
  const [mood, text] = useClock(clock, (t) => {
    const now = moment(sim, t)
    return now.mood + '|' + now.text
  }).split('|')
  // El texto más largo del ritmo aparta su sitio: el panel cambia sin mover el resto.
  const longest = useMemo(
    () =>
      sim.windows
        .map((w) => moment(sim, w.start).text)
        .reduce((a, b) => (b.length > a.length ? b : a), ''),
    [sim],
  )
  return (
    <p className={'now ' + mood} aria-live="off" data-longest={longest}>
      <span>{text}</span>
    </p>
  )
}
function Scrub({ clock, sim, seek }) {
  const time = useClock(clock)
  return (
    <Slider
      className="rhythm-scrub"
      aria-label="Instante del ritmo"
      aria-valuetext={seconds(time) + ' s · ' + moment(sim, time).text}
      min={0}
      max={Math.floor(sim.duration * 1000) - 1}
      value={Math.round(time * 1000)}
      onChange={(e) => seek(Number(e.target.value) / 1000)}
    />
  )
}
function Elapsed({ clock, sim }) {
  return (
    <output aria-live="off">
      {useClock(clock, seconds)} / {seconds(sim.duration)} s
    </output>
  )
}
// El dibujo original solo se usa como alternativa si falta WebGL.
function Scheme({ clock, ...props }) {
  return <Conduction time={useClock(clock)} {...props} />
}

export default function RhythmPlayer({ item, note, titleId, compact = false, initialRatio }) {
  const [chosen, setRatio] = useState(null)
  const origin = item.id + initialRatio
  const [previous, setPrevious] = useState(origin)
  if (origin !== previous) {
    setPrevious(origin)
    setRatio(null)
  }
  const ratio = chosen ?? initialRatio
  const sim = simulation(item.id, ratio)
  const { clock, view, playing, toggle, speed, setSpeed, seek } = useCycle(0, {
    length: sim.duration,
    autoplay: true,
    pace: sim.atrialMode ? 0.1 : 0.5,
    identity: item.id,
  })
  const [large, expand] = useState(false)
  const controls = useRef()
  const [opened, setOpened] = useState(true)
  const [failed, setFailed] = useState(false)
  const [labels, toggleLabels] = useLabels()
  const leave = useCallback(() => expand(false), [])
  const fail = useCallback(() => setFailed(true), [])
  useOverlay(view, large, leave)

  return (
    <div
      ref={view}
      className={'rhythm-player' + (large ? ' player-large' : compact ? ' compact' : '')}
      {...(large && { role: 'dialog', 'aria-modal': true, 'aria-labelledby': titleId })}
    >
      <div className="record-head">
        <h2 id={titleId}>{item.name}</h2>
        {note && <span className="type">{note}</span>}
      </div>
      <div className="rhythm-3d">
        <Heart
          clock={clock}
          sim={sim}
          electric
          controlsRef={controls}
          wheel={large}
          arrows={labels}
          showNames={labels}
          cut={opened}
          onFail={fail}
          fallback={<Scheme clock={clock} sim={sim} labels={labels} />}
        />
        <div className="heart-tools">
          {failed ? (
            <strong>Esquema</strong>
          ) : (
            <button
              className="outline open-heart"
              aria-pressed={opened}
              onClick={() => setOpened(!opened)}
            >
              {opened ? 'Cerrar corazón' : 'Abrir corazón'}
            </button>
          )}
          {!failed && (
            <button
              className="icon-btn"
              aria-label="Restablecer vista"
              onClick={() => recenter(controls.current)}
            >
              <RotateCcw size={17} />
            </button>
          )}
          <button
            className="icon-btn labels-toggle"
            disabled={!opened && !failed}
            aria-pressed={labels && (opened || failed)}
            aria-label="Etiquetas"
            title={labels ? 'Ocultar etiquetas y flechas' : 'Mostrar etiquetas y flechas'}
            onClick={toggleLabels}
          >
            <Tag size={17} />
          </button>
          <button
            className="icon-btn"
            aria-label={large ? 'Reducir simulación' : 'Ampliar simulación'}
            onClick={() => expand(!large)}
          >
            {large ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
          </button>
        </div>
      </div>
      <div className="rhythm-side">
        {sim.ratio && (
          <div className="flutter-switch">
            <span>Conducción AV</span>
            <div className="segmented" role="group" aria-label="Conducción AV">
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
          <span>QRS {sim.ventMode === 'vf' ? 'no identificable' : sim.wide ? 'ancho' : 'angosto'}</span>
        </div>
        <Now clock={clock} sim={sim} />
        {labels && sim.labels.length > 0 && (
          <p className="rhythm-key">{sim.labels.map(([name]) => name).join(' · ')}</p>
        )}
        <p className="side-mechanism">{item.desc}</p>
        <div className="legend rhythm-legend">
          <span className="dep">Despolarización</span>
          <span hidden={!opened && !failed} className="av">
            Nodo AV · His
          </span>
          {sim.ventricles.some((v) => v.hasT) && <span className="rep">Repolarización</span>}
          {(sim.blocked.length > 0 || sim.id.startsWith('bloqueo-av-3')) && (
            <span hidden={!opened && !failed} className="block">
              Bloqueo
            </span>
          )}
        </div>
      </div>
      <div className="strip-box" style={{ '--ratio': (0.04 * 24) / sim.duration }}>
        <div className="playback">
          <button
            className="primary play"
            aria-label={playing ? 'Pausar' : 'Reproducir'}
            onClick={toggle}
          >
            {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
          </button>
          <div className="chart-info">
            <strong>ECG didáctico</strong>
            <span>25&nbsp;mm/s · 10&nbsp;mm/mV · toca el trazado para detenerlo</span>
          </div>
          <Elapsed clock={clock} sim={sim} />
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
        <Strip sim={sim} clock={clock} seek={seek} />
        <Scrub sim={sim} clock={clock} seek={seek} />
      </div>
    </div>
  )
}
