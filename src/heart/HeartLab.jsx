import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Play, Pause, RotateCcw, Maximize2, Minimize2, Zap } from 'lucide-react'
import { cycle, phases } from '../signal'
import { frontal, leadPath } from '../guide/leads'
import { orient, recenter } from './leadCamera'
import LeadControls from './LeadControls'
import Heart from './Heart'
import useLabels from './useLabels'
import { stageAt, steps } from './guidance'
import useCycle, { useClock } from './useCycle'
import useOverlay from '../useOverlay'
import useScrub from '../useScrub'

const names = ['Onda P', 'Segmento PR', 'Complejo QRS', 'Segmento ST', 'Onda T']
const qrsTimes = { Q: 0.237, R: 0.26, S: 0.286 }
const stops = [0.105, 0.18, 0.26, 0.35, 0.517]
const phaseAt = (t) => phases.findIndex(([, start, end]) => t >= start && t < end)
const waveAt = (t) => (phaseAt(t) !== 2 ? -1 : t < 0.24 ? 0 : t < 0.279 ? 1 : 2)
const milliseconds = (t) => Math.round(t * 1000)
const linked = () => location.hash.split('/')[1]
const baselines = { aVR: 85, V1: 110, V2: 125, V3: 200, V4: 270, V5: 300, V6: 248 }

function Timeline({ clock, lead, height, phase, color, seek }) {
  const id = useId()
  const time = useClock(clock)
  const x = (time / cycle) * 400
  const width = phase === 2 ? 8 : 32
  const trace = {
    transform: 'translate(0 ' + (baselines[lead] ?? 238) + ') scale(.5 2)',
    vectorEffect: 'non-scaling-stroke',
    d: leadPath(lead),
    strokeLinejoin: 'round',
    fill: 'none',
  }
  // El instante se mide sobre el latido, aunque el gesto empiece en el papel que lo rodea.
  const scrub = useScrub(({ clientX, currentTarget: paper }) => {
    const { left, width } = paper.lastElementChild.getBoundingClientRect()
    seek(Math.round(Math.max(0, Math.min(1, (clientX - left) / width)) * 800) / 1000)
  })
  // Tras el clic, las flechas del teclado afinan el instante.
  const refine = (e) => e.currentTarget.querySelector('input').focus({ preventScroll: true })
  return (
    <div className="timeline" onClick={refine} {...scrub}>
      <span aria-hidden="true">{lead + ' · 25\u00a0mm/s · 10\u00a0mm/mV'}</span>
      <input
        type="range"
        className="sr-only"
        min="0"
        max="800"
        value={milliseconds(time)}
        aria-label="Instante del ciclo en milisegundos"
        aria-valuetext={milliseconds(time) + ' ms · ' + (names[phase] ?? 'Línea de base')}
        onChange={(e) => seek(+e.target.value / 1000)}
      />
      <svg className="beat" viewBox={'0 0 400 ' + height} aria-hidden="true">
        <defs>
          <pattern id={id + 'fine'} width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M20 0H0V20" stroke="#f4d9df" fill="none" />
          </pattern>
          <pattern id={id + 'coarse'} width="100" height="100" patternUnits="userSpaceOnUse">
            <rect width="100" height="100" fill={'url(#' + id + 'fine)'} />
            <path d="M100 0H0V100" stroke="#e8b9c6" fill="none" strokeWidth="1.5" />
          </pattern>
          <clipPath id={id + 'now'}>
            <rect x={x - width / 2} width={width} height={height} />
          </clipPath>
        </defs>
        {/* El papel sigue a ambos lados del latido hasta llenar la columna. */}
        <rect x="-400" width="1200" height={height} fill={'url(#' + id + 'coarse)'} />
        <path {...trace} stroke="#442331" strokeWidth="2.4" />
        <g clipPath={'url(#' + id + 'now)'}>
          <path {...trace} stroke={color} strokeWidth="3.5" />
        </g>
        <rect x={x - width / 2} width={width} height={height} fill={color} opacity=".09" />
        <path d={'M' + x + ' 0v' + height} stroke={color} strokeWidth="1.7" />
        <circle cx={x} cy={height - 7} r="5" fill={color} />
      </svg>
    </div>
  )
}
function Elapsed({ clock }) {
  return <output aria-live="off">{useClock(clock, milliseconds)} / 800 ms</output>
}

export default function HeartLab() {
  const [target] = useState(linked)
  const start = qrsTimes[target] ?? stops[phases.findIndex(([key]) => key === target)]
  const focus = ['P', 'PR', 'QRS', 'Q', 'R', 'S'].includes(target)
  const { clock, view, playing, toggle, speed, setSpeed, seek, repeat, loop } = useCycle(start, {
    autoplay: start === undefined,
    pace: focus ? 'guide' : 1,
  })
  const stage = useClock(clock, stageAt)
  const phase = useClock(clock, phaseAt)
  const wave = useClock(clock, waveAt)
  const [labels, toggleLabels] = useLabels()
  const [mapping, setMapping] = useState(target === 'derivaciones')
  const [failed, setFailed] = useState(false)
  const [lens, setLens] = useState(qrsTimes[target] || target === 'QRS' ? 'V6' : 'DII')
  const [opened, setOpened] = useState(focus)
  const cut = opened && !mapping && !failed
  const [visible, setVisible] = useState(frontal)
  const [lead, setLead] = useState('aVF')
  const [electric, setElectric] = useState(true)
  const [full, setFull] = useState(false)
  const controls = useRef()
  // Sin modelo no hay etapas que repetir.
  const fail = () => {
    loop(null)
    setFailed(true)
  }
  const leave = useCallback(() => setFull(false), [])
  useOverlay(view, full, leave)
  // Los enlaces a #corazon/derivaciones también funcionan si ya se está en esta página.
  useEffect(() => {
    const sync = () => setMapping(linked() === 'derivaciones')
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  function show(leads) {
    setMapping(leads)
    history.replaceState(history.state, '', leads ? '#corazon/derivaciones' : '#corazon')
  }
  function selectStage(instant) {
    if (!opened && speed === 1) setSpeed('guide')
    setOpened(true)
    setElectric(true)
    seek(instant)
  }
  function look(name) {
    setLead(name)
    if (!visible.includes(name)) setVisible([...visible, name])
    orient(controls.current, name)
  }
  const active = mapping ? (visible.includes(lead) ? lead : visible[0] || 'DII') : lens
  const color = phase === 4 ? '#8040c4' : phase === 0 || phase === 2 ? '#007f55' : '#b61e4c'
  return (
    <div
      ref={view}
      className={'wrap lesson heart-lab' + (full ? ' expanded' : '')}
      {...(full && { role: 'dialog', 'aria-modal': true, 'aria-label': 'Corazón 3D' })}
    >
      <div className="between title-row">
        <div>
          <p className="kicker">Simulación interactiva</p>
          <h1>Corazón 3D</h1>
        </div>
        <div className="between">
          {!failed && (
            <div className="segmented" role="group" aria-label="Vista">
              <button
                aria-pressed={!mapping}
                onClick={() => {
                  show(false)
                  orient(controls.current, 'frontal')
                }}
              >
                Ciclo
              </button>
              <button
                aria-pressed={mapping}
                onClick={() => {
                  loop(null)
                  show(true)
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
        <div className="anatomy">
          <Heart
            clock={clock}
            cut={cut}
            arrows={labels}
            showNames={labels}
            controlsRef={controls}
            wheel
            electric={electric}
            onFail={fail}
            probes={mapping && !failed ? { visible, lead: active, color, onSelect: look } : null}
          />
          {!failed && (
            <div className="heart-tools">
              <button
                className="outline power"
                aria-label="Actividad eléctrica"
                aria-pressed={electric}
                onClick={() => {
                  if (electric) loop(null)
                  setElectric(!electric)
                }}
              >
                <Zap size={16} />
                <span>Actividad eléctrica</span>
              </button>
              {!mapping && (
                <button
                  className="outline labels-toggle"
                  disabled={!cut || !electric}
                  aria-pressed={labels && cut && electric}
                  title="Mostrar u ocultar etiquetas y flechas"
                  onClick={toggleLabels}
                >
                  Etiquetas
                </button>
              )}
              {!mapping && (
                <button
                  className="outline open-heart"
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
                onClick={() => recenter(controls.current)}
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
            <strong>75&nbsp;lpm</strong>
          </div>
          {mapping && !failed ? (
            <>
              <p className="guide-status">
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
                  : 'Elige una etapa para ver el impulso por dentro. Compara V1\u00a0y\u00a0V6.'}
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
                <div className="segmented" role="group" aria-label="Derivación del trazado">
                  {['DII', 'V1', 'V6'].map((name) => (
                    <button key={name} aria-pressed={lens === name} onClick={() => setLens(name)}>
                      {name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="choices compact" role="group" aria-label="Etapas">
                {steps.slice(0, 4).map((s) => (
                  <button key={s[3]} aria-pressed={cut && stage === s} onClick={() => selectStage(s[2])}>
                    {s[3]}
                  </button>
                ))}
              </div>
              <div className="choices compact" role="group" aria-label="Etapas del QRS">
                {Object.entries(qrsTimes).map(([key, instant], i) => (
                  <button
                    key={key}
                    aria-pressed={cut && wave === i}
                    onClick={() => selectStage(instant)}
                  >
                    {
                      (lens === 'V1'
                        ? ['r · Septo', 'S · Masa ventricular', 'Final']
                        : ['q · Septo', 'R · Masa ventricular', 's · Final'])[i]
                    }
                  </button>
                ))}
              </div>
            </div>
          )}
          <Timeline
            clock={clock}
            lead={active}
            height={mapping ? 380 : 320}
            phase={phase}
            color={color}
            seek={seek}
          />
          <div className="phase-row" role="group" aria-label="Fases del latido">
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
            <Elapsed clock={clock} />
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
