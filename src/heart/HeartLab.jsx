import { useEffect, useState, useRef } from 'react'
import { Play, Pause, RotateCcw, Maximize2, Minimize2, Zap } from 'lucide-react'
import { cycle, phases } from '../signal'
import { frontal, leadPath } from '../guide/leads'
import { orient } from './leadCamera'
import LeadControls from './LeadControls'
import Heart from './Heart'
import useLabels from './useLabels'
import { stageAt, steps } from './guidance'
import useCycle from './useCycle'

const names = ['Onda P', 'Segmento PR', 'Complejo QRS', 'Segmento ST', 'Onda T']
const qrsTimes = { Q: 0.237, R: 0.26, S: 0.286 }
const stops = [0.105, 0.18, 0.26, 0.35, 0.517]
export default function HeartLab() {
  const target = location.hash.split('/')[1]
  const focus = ['P', 'PR', 'QRS', 'Q', 'R', 'S'].includes(target)
  const { time, playing, toggle, speed, setSpeed, seek, repeat, loop } = useCycle(
    qrsTimes[target] ?? stops[phases.findIndex(([key]) => key === target)],
    cycle,
    undefined,
    focus ? 'guide' : 1,
  )
  function selectStage(instant) {
    if (!opened && speed === 1) setSpeed('guide')
    setOpened(true)
    setElectric(true)
    seek(instant)
  }
  const stage = stageAt(time)
  const [labels, toggleLabels] = useLabels()
  const [mapping, setMapping] = useState(target === 'derivaciones')
  const [failed, setFailed] = useState(false)
  const [view, setView] = useState(qrsTimes[target] || target === 'QRS' ? 'V6' : 'DII')
  const [opened, setOpened] = useState(focus)
  const cut = opened && !mapping && !failed
  const [visible, setVisible] = useState(frontal)
  const [lead, setLead] = useState('aVF')
  // Los enlaces a #corazon/derivaciones también funcionan si ya se está en esta página.
  useEffect(() => {
    const sync = () => {
      const next = location.hash.split('/')[1]
      if (next === 'derivaciones') setMapping(true)
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  function look(name) {
    setLead(name)
    if (!visible.includes(name)) setVisible([...visible, name])
    orient(controls.current, name)
  }
  const active = mapping ? (visible.includes(lead) ? lead : visible[0] || 'DII') : view
  const graph = leadPath(active)
  const chartHeight = mapping ? 380 : 320
  const baseline = { aVR: 85, V1: 110, V2: 125, V3: 200, V4: 270, V5: 300, V6: 248 }[active] ?? 238
  const transform = 'translate(0 ' + baseline + ') scale(.5 2)'
  const [electric, setElectric] = useState(true)
  const [full, setFull] = useState(false)
  const controls = useRef()
  const phase = phases.findIndex(([, start, end]) => time >= start && time < end)
  const x = (time / cycle) * 400
  const color = phase === 4 ? '#8040c4' : phase === 0 || phase === 2 ? '#007f55' : '#b61e4c'
  return (
    <div
      className={'wrap lesson heart-lab' + (full ? ' expanded' : '')}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setFull(false)
      }}
    >
      <div className="between title-row">
        <div>
          <p className="kicker">Simulación interactiva</p>
          <h1>Corazón 3D</h1>
        </div>
        <div className="between">
          {!failed && (
            <div className="segmented">
              <button
                aria-pressed={!mapping}
                onClick={() => {
                  setMapping(false)
                  orient(controls.current, 'frontal')
                }}
              >
                Ciclo
              </button>
              <button
                aria-pressed={mapping}
                onClick={() => {
                  loop(null)
                  setMapping(true)
                }}
              >
                Derivaciones
              </button>
            </div>
          )}
          <button
            className="icon-btn"
            aria-label={full ? 'Salir de pantalla completa' : 'Pantalla completa'}
            onClick={() => setFull(!full)}
          >
            {full ? <Minimize2 /> : <Maximize2 />}
          </button>
        </div>
      </div>
      <div className={'lab-panel' + (mapping && !failed ? ' mapping' : '')}>
        <div className={mapping ? 'anatomy' : 'anatomy cycle-view'}>
          <div className="orbit" />
          <Heart
            cut={cut}
            arrows={labels}
            showNames={labels}
            time={time}
            controlsRef={controls}
            electric={electric}
            onFail={() => setFailed(true)}
            probes={mapping && !failed ? { visible, lead: active, color, onSelect: look } : null}
          />
          {!failed && (
            <div className="between">
              <button
                className="outline power"
                aria-label="Actividad eléctrica"
                aria-pressed={electric}
                onClick={() => setElectric(!electric)}
              >
                <Zap size={16} />
                <span>Actividad eléctrica</span>
              </button>
              {!mapping && (
                <button
                  className="outline labels-toggle"
                  disabled={!cut || !electric}
                  aria-pressed={labels}
                  title="Mostrar u ocultar etiquetas y flechas"
                  onClick={toggleLabels}
                >
                  Etiquetas
                </button>
              )}
              {!mapping && (
                <button
                  className="outline"
                  aria-pressed={cut}
                  onClick={() => {
                    if (opened) loop(null)
                    if (!opened && speed === 1) setSpeed('guide')
                    setOpened(!opened)
                  }}
                >
                  {cut ? 'Cerrar corazón' : 'Abrir corazón'}
                </button>
              )}
              <button
                className="icon-btn"
                aria-label="Restablecer cámara"
                onClick={() => {
                  if (controls.current) {
                    cancelAnimationFrame(controls.current.flight)
                    controls.current.reset()
                  }
                }}
              >
                <RotateCcw size={17} />
              </button>
            </div>
          )}
        </div>
        <div className="readout">
          <div className="between">
            <h2>
              {!mapping && cut && electric
                ? stage[3]
                : playing
                  ? 'Un latido'
                  : names[phase] || 'Línea de base'}
            </h2>
            <strong>75 lpm</strong>
          </div>
          {mapping && !failed ? (
            <>
              <p>
                Gira el corazón o toca una pantalla para verla de frente. Activa u oculta las
                derivaciones aquí.
              </p>
              <LeadControls
                visible={visible}
                setVisible={setVisible}
                controlsRef={controls}
                active={active}
                onSelect={look}
              />
            </>
          ) : (
            <p className="guide-status">
              {failed
                ? 'Sigue las fases sobre el trazado.'
                : cut && electric
                  ? stage[4]
                  : 'Elige una etapa para ver el impulso por dentro. Compara V1 y V6.'}
            </p>
          )}
          {!mapping && !failed && (
            <div className="septum-steps">
              <div className="between">
                <button
                  className="outline repeat-stage"
                  aria-pressed={!!repeat}
                  onClick={() => {
                    setOpened(true)
                    setElectric(true)
                    loop(repeat ? null : stage)
                  }}
                >
                  {repeat ? 'Salir del bucle' : 'Repetir etapa'}
                </button>
                <div className="segmented">
                  {['DII', 'V1', 'V6'].map((name) => (
                    <button key={name} aria-pressed={view === name} onClick={() => setView(name)}>
                      {name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="choices compact">
                {steps.slice(0, 4).map((s) => (
                  <button key={s[3]} aria-pressed={cut && stage === s} onClick={() => selectStage(s[2])}>
                    {s[3]}
                  </button>
                ))}
              </div>
              <div className="choices compact">
                {Object.entries(qrsTimes).map(([key, instant], i) => (
                  <button
                    key={key}
                    aria-pressed={
                      cut &&
                      phase === 2 &&
                      (i === 0 ? time < 0.24 : i === 1 ? time >= 0.24 && time < 0.279 : time >= 0.279)
                    }
                    onClick={() => selectStage(instant)}
                  >
                    {
                      (view === 'V1'
                        ? ['r · Septo', 'S · Masa ventricular', 'Final']
                        : ['q · Septo', 'R · Masa ventricular', 's · Final'])[i]
                    }
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="timeline">
            <svg viewBox={'0 0 400 ' + chartHeight} aria-hidden="true">
              <defs>
                <pattern id="fine" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M20 0H0V20" stroke="#f4d9df" fill="none" />
                </pattern>
                <pattern id="coarse" width="100" height="100" patternUnits="userSpaceOnUse">
                  <rect width="100" height="100" fill="url(#fine)" />
                  <path d="M100 0H0V100" stroke="#e8b9c6" fill="none" strokeWidth="1.5" />
                </pattern>
                <clipPath id="now">
                  <rect
                    x={x - (phase === 2 ? 4 : 16)}
                    width={phase === 2 ? 8 : 32}
                    height={chartHeight}
                  />
                </clipPath>
              </defs>
              <rect width="400" height={chartHeight} fill="url(#coarse)" />
              <text x="385" textAnchor="end" y="25" fontSize="14" fill="#805467">
                {active} · 25 mm/s · 10 mm/mV
              </text>
              <path
                transform={transform}
                vectorEffect="non-scaling-stroke"
                d={graph}
                stroke="#442331"
                strokeWidth="2.4"
                strokeLinejoin="round"
                fill="none"
              />
              <g clipPath="url(#now)">
                <path
                  transform={transform}
                  vectorEffect="non-scaling-stroke"
                  d={graph}
                  stroke={color}
                  strokeWidth="3.5"
                  fill="none"
                />
              </g>
              <rect
                x={x - (phase === 2 ? 4 : 16)}
                width={phase === 2 ? 8 : 32}
                height={chartHeight}
                fill={color}
                opacity=".09"
              />
              <path d={'M' + x + ' 0v' + chartHeight} stroke={color} strokeWidth="1.7" />
              <circle cx={x} cy={chartHeight - 7} r="5" fill={color} />
            </svg>
            <input
              type="range"
              min="0"
              max="800"
              value={Math.round(time * 1000)}
              aria-label="Instante del ciclo en milisegundos"
              onChange={(e) => seek(+e.target.value / 1000)}
            />
          </div>
          <div className="between phase-row">
            {phases.map(([name], i) => (
              <button
                key={name}
                title={names[i]}
                aria-pressed={i === phase}
                onClick={() => seek(stops[i])}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="playback">
            <button
              className="primary play"
              aria-label={playing ? 'Pausar' : 'Reproducir'}
              onClick={toggle}
            >
              {playing ? (
                <Pause size={19} fill="currentColor" />
              ) : (
                <Play size={19} fill="currentColor" />
              )}
            </button>
            <output>{Math.round(time * 1000)} / 800 ms</output>
            <select
              aria-label="Velocidad de reproducción"
              disabled={!!repeat}
              value={repeat ? 'loop' : speed}
              onChange={(e) => setSpeed(e.target.value === 'guide' ? 'guide' : +e.target.value)}
            >
              <option value="guide">Guiado</option>
              {repeat && <option value="loop">Bucle</option>}
              {[1, 0.5, 0.35, 0.25, 0.1].map((s) => (
                <option key={s} value={s}>
                  {String(s).replace('.', ',')}×
                </option>
              ))}
            </select>
          </div>
          {!failed && (
            <div className="legend" style={{ visibility: electric ? 'visible' : 'hidden' }}>
              <span>Despolarización</span>
              <span>Repolarización</span>
            </div>
          )}
        </div>
      </div>
      <p className="caption">
        El modo guiado ralentiza las etapas breves sin cambiar los tiempos del ECG. Usa «Etiquetas» para
        ocultar los nombres y las flechas y seguir el frente de activación. Simulación didáctica. El
        movimiento y los colores representan de forma aproximada el ciclo cardíaco. Las cavidades y vías
        de conducción son reconstrucciones esquemáticas.{' '}
        {mapping &&
          'Las varillas indican los ejes de observación eléctrica. Las posiciones precordiales son esquemáticas. Los trazados son ejemplos sincronizados.'}
      </p>
    </div>
  )
}
