import { AnalysisSteps, Heading } from '../guide/Shared'
import { useState } from 'react'
import { Check, Shuffle, RotateCcw, MoveHorizontal } from 'lucide-react'
import Slider from '../Slider'
import useScrub from '../useScrub'
import { stripPath } from '../signal'
import { regularStrip, irregularStrip, minRate, maxRate, stops } from './measure'
const fmt = (n) => Number(n.toFixed(2)).toLocaleString('es-CL')

function Paper({ strip, pair, onMove, selected, mark, small }) {
  const { times, duration, rr } = strip
  const width = 960,
    unit = width / duration,
    step = unit / 25
  const baseline = rr ? 204 : 150
  const path = stripPath(times, duration, width, baseline, step * 10, rr ? Math.min(1, rr / 0.57) : 1)
  const left = rr ? times[pair] * unit : 0
  const scrub = useScrub((e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const t = (duration * (e.clientX - rect.left)) / rect.width
    onMove(Math.max(0, Math.min(times.length - 2, Math.floor((t - times[0]) / rr))))
  })
  return (
    <div className="paper-scroll">
      <div className={'trace' + (rr ? ' regular' : ' irregular')}>
        <svg
          viewBox="0 0 960 264"
          aria-label="Trazado de práctica"
          role="img"
          {...(rr && scrub)}
        >
          <defs>
            <pattern id="mm" width={step} height={step} patternUnits="userSpaceOnUse">
              <path d={'M' + step + ' 0H0V' + step} fill="none" stroke="#efc6d1" strokeWidth="1.1" />
            </pattern>
            <pattern
              id="cm"
              patternTransform={`translate(${left} 0)`}
              width={step * 5}
              height={step * 5}
              patternUnits="userSpaceOnUse"
            >
              <rect width={step * 5} height={step * 5} fill="url(#mm)" />
              <path
                d={'M' + step * 5 + ' 0H0V' + step * 5}
                fill="none"
                stroke="#dd8ea3"
                strokeWidth="1.45"
              />
            </pattern>
          </defs>
          <rect width="960" height="264" fill="url(#cm)" />
          {rr && (
            <g transform={'translate(' + left + ' 0)'}>
              {Array.from({ length: Math.ceil(rr * (small ? 25 : 5)) }, (_, i) => {
                const side = step * (small ? 1 : 5)
                return (
                  <rect
                    key={i}
                    y="47"
                    x={i * side}
                    width={Math.min(side, rr * unit - i * side)}
                    height="217"
                    fill="currentColor"
                    opacity={i % 2 ? 0.055 : 0.14}
                  />
                )
              })}
              {!small &&
                stops.some((s) => s.rate === Math.round(60 / rr)) &&
                Array.from({ length: Math.round(5 * rr) }, (_, i) => (
                  <text
                    key={'box' + i}
                    x={(i + 0.5) * 5 * step}
                    y="251"
                    fontSize="15"
                    fill="currentColor"
                    textAnchor="middle"
                    fontWeight="700"
                  >
                    {i + 1}
                  </text>
                ))}
              <path
                stroke="currentColor"
                strokeWidth="1.7"
                d={'M0 264V47H' + rr * unit + 'V264'}
                fill="none"
              />
              {[0, rr * unit].map((x) => (
                <g key={x} className={rr * unit < 170 ? 'tight' : undefined}>
                  <circle cx={x} cy="47" r="5" fill="currentColor" />
                  <text
                    x={x}
                    y="32"
                    textAnchor="middle"
                    fontWeight="700"
                    fill="currentColor"
                    fontSize="17"
                  >
                    R
                  </text>
                </g>
              ))}
              <g className="rule-tag">
                <rect
                  x={(rr * unit) / 2 - 40}
                  y="30"
                  width="80"
                  height="34"
                  rx="17"
                  fill="currentColor"
                />
                <text
                  x={(rr * unit) / 2}
                  y="52"
                  textAnchor="middle"
                  fontSize="15"
                  fill="white"
                  fontWeight="700"
                >
                  {Math.round(rr * 1000)} ms
                </text>
              </g>
            </g>
          )}
          <path
            d={path}
            fill="none"
            stroke="#382932"
            strokeWidth={rr ? 2.5 : 1.8}
            strokeLinejoin="round"
          />
          {!rr && (
            <g fill="#915267" fontSize="15">
              {Array.from({ length: duration + 1 }, (_, i) => (
                <text
                  key={i}
                  x={i === 0 ? 10 : i === duration ? width - 10 : i * unit}
                  y="245"
                  textAnchor={i === 0 ? 'start' : i === duration ? 'end' : 'middle'}
                >
                  {i} s
                </text>
              ))}
            </g>
          )}
        </svg>
        {rr ? (
          times.length > 2 && (
            <input
              type="range"
              className="sr-only"
              min="0"
              max={times.length - 2}
              value={pair}
              onChange={(e) => onMove(+e.target.value)}
              aria-label="Desplazar regla entre ondas R"
            />
          )
        ) : (
          times.map((t, i) => (
            <button
              key={i}
              className="peak-button"
              style={{ left: (t / duration) * 100 + '%', width: Math.min(7, 55 / duration) + '%' }}
              onClick={() => mark(i)}
              aria-label={'Marcar QRS ' + (i + 1)}
              aria-pressed={selected.has(i)}
            >
              <span>{selected.has(i) ? <Check size={16} /> : ''}</span>
            </button>
          ))
        )}
      </div>
    </div>
  )
}

function Regular({ rate, setRate }) {
  const strip = regularStrip(rate)
  const [small, setSmall] = useState(false)
  const [rule, move] = useState({})
  const rr = strip.rr
  return (
    <>
      <div className="between instructions">
        <p>
          <MoveHorizontal size={18} />{' '}
          {strip.times.length > 2
            ? 'Desliza la regla entre dos ondas R consecutivas.'
            : 'Mide la distancia entre las dos ondas R.'}
        </p>
        <span>25&nbsp;mm/s · 10&nbsp;mm/mV</span>
      </div>
      <Paper
        strip={strip}
        small={small}
        pair={rule.rate === rate ? rule.pair : strip.middle}
        onMove={(pair) => move({ rate, pair })}
      />
      <div className="rate-row">
        <label htmlFor="rate">
          Frecuencia <strong>{rate} lpm</strong>
        </label>
        <div className="rate-control">
          <Slider
            id="rate"
            min={minRate}
            max={maxRate}
            value={rate}
            aria-valuetext={rate + ' lpm'}
            onChange={(e) => setRate(+e.target.value)}
          />
          <div className="rate-marks">
            {[...stops.map((s) => s.rate), maxRate]
              .sort((a, b) => a - b)
              .map((n) => (
                <button
                  key={n}
                  aria-label={n + ' lpm'}
                  aria-pressed={rate === n}
                  onClick={() => setRate(n)}
                  style={{ left: (100 * (n - minRate)) / (maxRate - minRate) + '%' }}
                >
                  {n}
                </button>
              ))}
          </div>
        </div>
      </div>
      <div className="rate-jumps" role="group" aria-label="Distancia entre ondas R">
        <span>Cuadrados grandes</span>
        {stops.map(({ boxes, rate: n }) => (
          <button
            key={boxes}
            onClick={() => setRate(n)}
            aria-pressed={rate === n}
            aria-label={boxes + ' cuadrados grandes, ' + n + ' lpm'}
            title={n + ' lpm'}
          >
            {boxes}
          </button>
        ))}
      </div>
      <div className="formulas">
        {[
          ['Cuadrados grandes', 300, 5],
          ['Cuadritos pequeños', 1500, 25],
        ].map(([name, div, n]) => (
          <button key={name} aria-pressed={small === (n === 25)} onClick={() => setSmall(n === 25)}>
            <span>{name} entre&nbsp;R&nbsp;y&nbsp;R</span>
            <p>
              {div} ÷ {fmt(rr * n)} {Math.abs(rr * n - +(rr * n).toFixed(2)) < 1e-8 ? '=' : '≈'}{' '}
              <strong>{rate} lpm</strong>
            </p>
          </button>
        ))}
      </div>
    </>
  )
}

function Irregular({ seed, duration, setDuration }) {
  const strip = irregularStrip(seed, duration)
  const [selected, select] = useState(new Set())
  const total = strip.times.length
  const multiplier = 60 / duration
  function mark(i) {
    const next = new Set(selected)
    if (next.has(i)) next.delete(i)
    else next.add(i)
    select(next)
  }
  return (
    <>
      <div className="between instructions">
        <p>Marca cada QRS en la tira para contar las ondas R.</p>
        <div className="segmented" role="group" aria-label="Duración de la tira">
          {[6, 10].map((d) => (
            <button key={d} aria-pressed={duration === d} onClick={() => setDuration(d)}>
              {d} s
            </button>
          ))}
        </div>
      </div>
      <Paper strip={strip} mark={mark} selected={selected} />
      <div className="between count-row">
        <p aria-live="polite">
          Llevas{' '}
          <strong>
            {selected.size} de {total}
          </strong>{' '}
          QRS · {duration * 5} cuadrados grandes
        </p>
        <div className="count-actions">
          <button
            disabled={selected.size === total}
            onClick={(e) => {
              // Este botón se desactiva: el foco pasa a «Reiniciar».
              e.currentTarget.nextElementSibling.focus()
              select(new Set(strip.times.keys()))
            }}
          >
            <Check size={16} />
            Seleccionar todo
          </button>
          <button onClick={() => select(new Set())}>
            <RotateCcw size={15} />
            Reiniciar
          </button>
        </div>
      </div>
      <div className="formulas">
        <div>
          <span>
            Ondas R en {duration} segundos × {multiplier}
          </span>
          <p>
            {selected.size} × {multiplier} = <strong>{selected.size * multiplier}</strong>
          </p>
        </div>
        <div>
          <span>Frecuencia estimada</span>
          <p aria-live="polite">
            {selected.size === total ? (
              <strong>≈ {total * multiplier} lpm</strong>
            ) : (
              <span>Completa el conteo</span>
            )}
          </p>
        </div>
      </div>
    </>
  )
}

export default function Frequency() {
  const [regular, change] = useState(true)
  const [rate, setRate] = useState(75)
  const [seed, setSeed] = useState(0)
  const [duration, setDuration] = useState(6)
  function randomize() {
    if (regular)
      setRate(
        minRate +
          ((rate - minRate + 1 + Math.floor(Math.random() * (maxRate - minRate))) %
            (maxRate - minRate + 1)),
      )
    else setSeed((seed + 1 + Math.floor(Math.random() * 12)) % 13)
  }
  return (
    <section>
      <Heading
        title="Análisis inicial"
        action={
          <button className="outline" onClick={randomize}>
            <Shuffle size={17} />
            Otro ejemplo
          </button>
        }
      >
        Calcula la frecuencia cardíaca en un ritmo regular o irregular.
      </Heading>
      <div className="study-split work">
        <AnalysisSteps active={1} />
        <div className="freq-panel">
          <div className="segmented" role="group" aria-label="Ritmo">
            {['Regular', 'Irregular'].map((name, i) => (
              <button key={name} aria-pressed={regular === !i} onClick={() => change(!i)}>
                {name}
              </button>
            ))}
          </div>
          {regular ? (
            <Regular rate={rate} setRate={setRate} />
          ) : (
            <Irregular
              key={seed + '-' + duration}
              seed={seed}
              duration={duration}
              setDuration={setDuration}
            />
          )}
        </div>
        <section className="sheet study-text">
          <h2>Frecuencia cardíaca</h2>
          <p>
            Trazado de práctica · 25&nbsp;mm/s · 10&nbsp;mm/mV. En el ECG completo de 12 derivaciones también
            puedes usar una tira de 10&nbsp;segundos.
          </p>
          <p className="measure-note">
            {regular
              ? 'Cambia los lpm o elige cuántos cuadrados grandes quieres ver entre dos ondas R.'
              : 'Prueba con 6 o 10\u00a0segundos. Marca cada QRS o selecciónalos todos para ver el cálculo.'}
          </p>
        </section>
      </div>
    </section>
  )
}
