import { useId, useState, useEffect } from 'react'
import { Box, MousePointerClick } from 'lucide-react'
import { basic, groups, more, names, noted, variants, wave } from './waves'
import { Heading, Grid } from './Shared'
import WaveNotes from './WaveNotes'
import focusNext from '../focusNext'

function Trace({ data, extended }) {
  return (
    <>
      <path d={data.path} />
      <path d={data.end} transform={'translate(' + data.delay + ' 0)'} />
      {extended && (
        <g transform="translate(800 0)">
          <path d={data.path} />
          <path d={data.end} />
        </g>
      )}
    </>
  )
}

function Diagram({ part, shape, compare, select }) {
  const id = useId()
  const data = wave(shape)
  const [start, stop] = data.spans[part]
  const extended = part === 'RR' || part === 'TP'
  const w = extended ? 1440 : 900 + data.delay
  const center = (start + stop) / 2
  const label = part === 'J' ? 'J' : part === 'QTc' ? 'QT' : part === 'segPR' ? 'PR' : part
  const labelX = Math.max(90, Math.min(w - 90, center))
  // Con dos latidos el dibujo se reduce: los rótulos crecen, los segmentos pasan bajo la línea
  // y se añade papel arriba para que QRS quepa sobre el pico. Con el PR prolongado se añade en
  // proporción a lo que se alarga: el dibujo conserva su alto y los botones no se mueven.
  const zoom = extended ? 1.5 : 1
  const top = extended ? -32 : 526 * (1 - w / 900)
  const spots = [
    ['P', 145, shape === 'P alta' ? 125 : 195],
    ['QRS', 300 + data.delay, extended ? 16 : 35],
    ['T', 554 + data.delay, shape === 'T hiperaguda' || shape === 'T puntiaguda' ? 56 : 153],
    ['U', 750 + data.delay, 214],
    // Los segmentos van al final: su etiqueta asoma sobre la onda vecina y debe quedar encima.
    ['segPR', (data.spans.P[1] + data.spans.PR[1]) / 2, extended ? 372 : 225],
    [
      'ST',
      (data.spans.ST[0] + data.spans.ST[1]) / 2 + (extended ? 22 : 0),
      extended ? 372 : shape === 'Supradesnivel' ? 153 : 220,
    ],
  ]
  const handlers = (key) => ({
    onClick: () => select(key),
    onKeyDown: (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        select(key)
      }
    },
    tabIndex: 0,
    role: 'button',
    'aria-label': names[key],
    'aria-pressed': key === part,
  })
  return (
    <svg
      className="ecg-explorer"
      viewBox={'0 ' + top + ' ' + w + ' ' + (526 - top)}
      role="group"
      aria-label="Trazado de ECG seleccionable"
    >
      <Grid size={40} top={top} />
      <clipPath id={id}>
        <rect x={start - 2} y="0" width={stop - start + 4} height="465" />
      </clipPath>
      <rect
        x={start}
        y={top}
        width={Math.max(4, stop - start)}
        height={460 - top}
        fill="currentColor"
        opacity=".09"
      />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {shape && compare && (
          <g stroke="#978b93" strokeWidth="4" strokeDasharray="9 9">
            <Trace data={wave()} />
          </g>
        )}
        <g stroke="#382932" strokeWidth={extended ? 6 : 4.6}>
          <Trace data={data} extended={extended} />
        </g>
        <g stroke="currentColor" strokeWidth="7" clipPath={'url(#' + id + ')'}>
          <Trace data={data} extended={extended} />
        </g>
        <path d={'M' + start + ' 442v19H' + stop + 'v-19'} stroke="currentColor" strokeWidth="3" />
        {/* Segmentos e intervalos marcan con líneas dónde empiezan y terminan. */}
        {bounded.includes(part) && (
          <path
            d={'M' + start + ' 60V442M' + stop + ' 60V442'}
            stroke="currentColor"
            strokeWidth="3"
            strokeDasharray="10 9"
            opacity=".75"
          />
        )}
      </g>
      {part === 'J' && <circle cx={start} cy="300" r="10" fill="currentColor" />}
      {spots.map(([key, x, y]) => {
        const [lo, hi] = data.spans[key]
        const width = (key === 'QRS' ? 100 : 66) * zoom
        return (
          <g key={key} className="pick-wave" {...handlers(key)}>
            <rect x={lo} y="60" width={hi - lo} height="375" fill="transparent" />
            <rect
              className="wave-label"
              x={x - width / 2}
              y={y - 24 * zoom}
              width={width}
              height={48 * zoom}
              rx={17 * zoom}
            />
            <text
              textAnchor="middle"
              fontSize={28 * zoom}
              fontWeight="700"
              x={x}
              y={y + 10 * zoom}
            >
              {key === 'segPR' ? 'PR' : key}
            </text>
          </g>
        )
      })}
      {extended && (
        <g transform="translate(800 0)">
          {spots.map(([key]) => {
            const [lo, hi] = data.spans[key]
            if (lo > 640) return null
            return (
              <rect
                key={key}
                className="pick-wave"
                x={lo}
                y="60"
                width={hi - lo}
                height="375"
                fill="transparent"
                onClick={() => select(key)}
              />
            )
          })}
        </g>
      )}
      <text
        x={labelX}
        y="503"
        fontSize={27 * zoom}
        fontWeight="700"
        textAnchor="middle"
        fill="currentColor"
      >
        {part === 'segPR' ? 'Segmento PR' : part === 'PR' ? 'Intervalo PR' : label}
        {shape === 'Sin onda U' ? ' · ausente' : ''}
      </text>
    </svg>
  )
}

const bounded = ['PR', 'segPR', 'ST', 'TP', 'QT', 'QTc', 'RR']

function Parts({ part, select }) {
  return (
    <div className="sheet parts" role="group" aria-label="Onda por partes">
      <p className="kicker">Onda por partes</p>
      {groups.map(([title, hint, keys]) => (
        <div className="part-group" key={title}>
          <h2 title={hint}>{title}</h2>
          <div className="part-grid">
            {keys.map((key) => (
              <button
                key={key}
                className={noted.includes(key) ? 'noted' : undefined}
                aria-pressed={part === key}
                title={names[key]}
                aria-label={key === 'QTc' ? 'QTc · QT corregido' : names[key]}
                onClick={() => select(key)}
              >
                {key === 'segPR' ? 'PR' : key}
              </button>
            ))}
          </div>
        </div>
      ))}
      <p className="parts-key">
        <i /> Con apuntes de la ayudantía
      </p>
    </div>
  )
}

// Etapa del modelo 3D que corresponde a cada parte.
const stages = {
  P: '/P',
  PR: '/PR',
  QRS: '/QRS',
  Q: '/Q',
  R: '/R',
  S: '/S',
  'R′': '/QRS',
  segPR: '/PR',
  ST: '/ST',
  T: '/T',
}
const regions = { Q: 'QRS', R: 'QRS', S: 'QRS', 'R′': 'QRS', J: 'ST', segPR: 'PR', QTc: 'QT' }
const rangeLabels = {
  PR: 'Empieza al inicio de P → termina al inicio del QRS',
  segPR: 'Final de P → inicio del QRS',
  QT: 'Empieza al inicio del QRS → termina al final de T',
  QTc: 'QT del ejemplo, antes de corregir',
  RR: 'De un pico R al siguiente',
  TP: 'Final de T → inicio de la siguiente P',
  J: 'Final del QRS · inicio del ST',
  Q: 'Primera deflexión negativa antes de R',
  R: 'Primera deflexión positiva del QRS',
  S: 'Deflexión negativa después de R',
  'R′': 'Segunda deflexión positiva del complejo',
}
function fromHash() {
  const requested = location.hash.split('/')[1]?.replace(/R%E2%80%B2/i, 'R′')
  return basic.includes(requested) || more.includes(requested) ? requested : 'P'
}
export default function WaveExplorer() {
  const [part, setPart] = useState(fromHash)
  const [variant, setVariant] = useState('')
  const [compare, toggle] = useState(true)
  const shape = part === 'R′' ? 'R′' : variant
  const options = variants[part]
  function select(key) {
    if (location.hash.startsWith('#por-partes'))
      history.replaceState(history.state, '', '#por-partes/' + key)
    setPart(key)
    setVariant('')
  }
  // El botón desaparece junto con el detalle anterior: el foco sigue en el título del nuevo.
  function follow(key) {
    select(key)
    focusNext('.study-text h2')
  }
  useEffect(() => {
    const sync = () => select(fromHash())
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  return (
    <>
      <Heading
        title="Onda por partes"
        action={
          <a
            className="outline"
            href={'#corazon' + (stages[part] ?? '')}
          >
            <Box size={18} />
            Ver en 3D
          </a>
        }
      >
        Selecciona una onda, un segmento o un intervalo para estudiarlo.
      </Heading>
      <div className="study-split work">
        <Parts part={part} select={select} />
        <section className="sheet wave-sheet">
          <div className="between chart-info">
            <strong className="desktop-wave">{names[part]}</strong>
            <select
              className="mobile-wave"
              aria-label="Parte del trazado"
              value={part}
              onChange={(e) => select(e.target.value)}
            >
              {groups.map(([title, , keys]) => (
                <optgroup key={title} label={title}>
                  {keys.map((key) => (
                    <option key={key} value={key}>
                      {key === 'QTc' ? 'QTc · QT corregido' : names[key]}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <span>Ejemplo · 25&nbsp;mm/s</span>
          </div>
          <Diagram part={part} shape={shape} select={select} compare={compare} />
          <div className="between under-chart">
            <span>
              <MousePointerClick size={16} /> Toca el trazado
            </span>
            {part !== 'J' && shape !== 'Sin onda U' && (
              <span>
                {part === 'QTc' ? 'QT del ejemplo' : 'Duración del ejemplo'} ·{' '}
                {wave(shape).spans[part][1] - wave(shape).spans[part][0]} ms
              </span>
            )}
          </div>
          <p className="caption">
            Los tiempos corresponden a este trazado y pueden variar. No son valores fijos de normalidad.
          </p>
          {options && (
            <div className="variant">
              <div className="between">
                <strong>Comparar formas</strong>
                {shape && (
                  <label>
                    <input
                      type="checkbox"
                      checked={compare}
                      onChange={(e) => toggle(e.target.checked)}
                    />{' '}
                    Superponer referencia
                  </label>
                )}
              </div>
              <div className="choices compact" role="group" aria-label="Comparar formas">
                {['', ...options].map((v) => (
                  <button key={v} aria-pressed={variant === v} onClick={() => setVariant(v)}>
                    {v || 'Referencia'}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
        <article className="sheet study-text" key={part}>
          <p className="kicker">Detalle del trazado</p>
          <h2 tabIndex={-1}>{names[part]}</h2>
          {rangeLabels[part] && <p className="measure-note">{rangeLabels[part]}</p>}
          {part === 'segPR' && (
            <p>Tramo isoeléctrico entre el final de la onda P y el inicio del complejo QRS.</p>
          )}
          <WaveNotes part={part} />
          {regions[part] && (
            <button className="text-link" onClick={() => follow(regions[part])}>
              Ver {names[regions[part]]} →
            </button>
          )}
          {part === 'RR' && (
            <a className="text-link" href="#frecuencia">
              Calcular la frecuencia →
            </a>
          )}
          {part === 'QT' && (
            <button className="text-link" onClick={() => follow('QTc')}>
              Ver QTc →
            </button>
          )}
        </article>
      </div>
    </>
  )
}
