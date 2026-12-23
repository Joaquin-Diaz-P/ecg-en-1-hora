import { useState } from 'react'
import { Grid, Heading, AnalysisSteps } from './Shared'
import { axisAngles, frontal, projection } from './leads'
import { AxisTable, Causes } from './AxisNotes'
import { stripPath } from '../signal'
import { irregularStrip } from '../frequency/measure'
import Heart from '../heart/Heart'
import Slider from '../Slider'

function Rhythm() {
  const [regular, set] = useState(true)
  const times = regular ? [0.4, 1.2, 2, 2.8, 3.6] : irregularStrip(1, 4).times
  return (
    <>
      <Heading title="Análisis inicial">
        Alterna entre ritmo regular e irregular y compara las distancias entre ondas R.
      </Heading>
      <div className="study-split work">
        <AnalysisSteps active={0} />
        <div className="sheet">
          <div className="between chart-info">
            <div className="segmented" role="group" aria-label="Ritmo">
              {['Regular', 'Irregular'].map((name, i) => (
                <button key={name} aria-pressed={regular === !i} onClick={() => set(!i)}>
                  {name}
                </button>
              ))}
            </div>
            <span>25&nbsp;mm/s · 10&nbsp;mm/mV</span>
          </div>
          <svg
            className="chart rr-chart"
            viewBox="0 0 1000 270"
            role="img"
            aria-label="Comparación de intervalos R-R"
          >
            <Grid />
            <path
              d={stripPath(times, 4, 1000, 194, 100)}
              stroke="#382932"
              strokeWidth="2.6"
              fill="none"
              strokeLinejoin="round"
            />
            {times.map((t, i) => (
              <g key={t} transform={'translate(' + 250 * t + ' 0)'} fill="currentColor">
                <path stroke="currentColor" strokeDasharray="4 4" d="M0 50V90" />
                <circle cy="50" r="5" />
                {i > 0 && (
                  <g>
                    <path
                      d={'M0 50h' + 250 * (times[i - 1] - t)}
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <text
                      x={125 * (times[i - 1] - t)}
                      y="37"
                      fontWeight="700"
                      fontSize="20"
                      textAnchor="middle"
                    >
                      {Math.round((t - times[i - 1]) * 1000)} ms
                    </text>
                  </g>
                )}
              </g>
            ))}
          </svg>
          <div className="rhythm-steps">
            <p>Se comparan varios R-R seguidos (con dos R hay un solo intervalo).</p>
            <p className={regular ? 'lit' : ''}>
              Si la distancia se repite, es <strong>regular</strong>.
            </p>
            <p className={!regular ? 'lit' : ''}>
              Si varía, es <strong>irregular</strong>.
            </p>
          </div>
        </div>
        <section className="sheet study-text">
          <h2>Antes de medir</h2>
          <p>
            Antes de empezar, confirma que el ECG esté bien registrado y correctamente calibrado.
            Velocidad estándar de <strong>25&nbsp;mm/s</strong> y sensibilidad de <strong>10&nbsp;mm/mV</strong>{' '}
            (es decir, <strong>1&nbsp;mV&nbsp;=&nbsp;10&nbsp;mm</strong>).
          </p>
          <p>
            <strong>OJO:</strong> regular no significa sinusal. Una taquicardia regular puede venir de
            otro foco (flutter, reentrada). Lo sinusal se confirma con la{' '}
            <a className="text-link" href="#por-partes/P">
              onda P
            </a>
            .
          </p>
        </section>
      </div>
    </>
  )
}

// La rueda se recorta por arriba, donde no hay rótulos. El centro queda a 182 de 412.
const wheel = { above: 182, height: 412 }
function Axis() {
  const [angle, setAngle] = useState(60)
  const [model, show] = useState(false)
  const side = angle === -180 || angle > 90 ? 1 : angle < -90 ? 2 : angle < -30 ? 0 : -1
  function move(e) {
    const rect = e.currentTarget.getBoundingClientRect()
    const dx = e.clientX - rect.left - rect.width / 2,
      dy = e.clientY - rect.top - rect.height / 2
    if (Math.hypot(dx, dy) > 12) setAngle(Math.round((Math.atan2(dy, dx) * 180) / Math.PI))
  }
  return (
    <>
      <Heading title="Análisis inicial">
        Gira el vector para ver cómo cambia el QRS en las seis derivaciones frontales.
      </Heading>
      <div className="study-split work axis-work">
        <AnalysisSteps active={2} />
        <section className="sheet">
          <div className="between chart-info">
            <strong>{angle}°</strong>
            <div className="segmented" role="group" aria-label="Vista">
              <button aria-pressed={!model} onClick={() => show(false)}>
                Plano frontal
              </button>
              <button aria-pressed={model} onClick={() => show(true)}>
                Con corazón&nbsp;3D
              </button>
            </div>
          </div>
          <div className="axis-wheel">
            {model && <Heart time={0.26} />}
            <svg
              viewBox={'-230 ' + -wheel.above + ' 460 ' + wheel.height}
              role="img"
              aria-label="Sistema hexaxial"
            >
              <circle r="162" stroke="#ebcad5" fill="none" />
              {frontal.map((lead) => {
                const degrees = axisAngles[lead],
                  theta = (degrees * Math.PI) / 180
                return (
                  <g key={lead}>
                    <g transform={'rotate(' + degrees + ')'} stroke="#bf9fa9">
                      <path d="M-162 0H0" strokeDasharray="5 5" />
                      <path d="M0 0H162" />
                      <circle cx="162" r="3" fill="#bf9fa9" />
                    </g>
                    <text
                      x={196 * Math.cos(theta)}
                      y={193 * Math.sin(theta) - 3}
                      fill="#573547"
                      fontWeight="700"
                      textAnchor="middle"
                      fontSize="18"
                    >
                      {lead}
                      <tspan x={196 * Math.cos(theta)} dy="18" fontWeight="500" fontSize="15">
                        {degrees}°
                      </tspan>
                    </text>
                  </g>
                )
              })}
              <g
                transform={'rotate(' + angle + ')'}
                fill="currentColor"
                stroke="white"
                strokeWidth="1.5"
              >
                <path d="M0 -4H143V-13L168 0 143 13V4H0Z" />
                <circle r="8" />
              </g>
            </svg>
            {/* Solo el círculo gira el vector: alrededor, el dedo sigue desplazando la página. */}
            <div
              className="axis-grip"
              onPointerDown={(e) => {
                if (e.button || !e.isPrimary) return
                e.currentTarget.setPointerCapture(e.pointerId)
                move(e)
              }}
              onPointerMove={(e) => {
                if (e.isPrimary && e.currentTarget.hasPointerCapture(e.pointerId)) move(e)
              }}
            />
          </div>
          <div className="choices compact axis-presets" role="group" aria-label="Orientación del eje">
            {[
              [60, 'Normal'],
              [-60, 'Izquierda'],
              [120, 'Derecha'],
              [-135, 'Extrema'],
            ].map(([a, name], i) => (
              <button key={name} aria-pressed={i === side + 1} onClick={() => setAngle(a)}>
                {name}
              </button>
            ))}
          </div>
          <Slider
            plain
            aria-label="Ángulo del eje"
            aria-valuetext={angle + '°'}
            min={-180}
            max={180}
            value={angle}
            onChange={(e) => setAngle(+e.target.value)}
          />
        </section>
        <section className="sheet axis-results">
          <p className="kicker">Proyección del QRS</p>
          <h2>
            {['Desviación izquierda', 'Desviación derecha', 'Desviación extrema'][side] || 'Eje normal'}
          </h2>
          <div className="projection">
            {frontal.map((lead) => {
              const v = projection(lead, angle)
              const sign = Math.abs(v) < 1e-6 ? 'isoeléctrico' : v > 0 ? 'positivo' : 'negativo'
              return (
                <button
                  key={lead}
                  data-sign={sign}
                  aria-label={lead + ' · QRS ' + sign}
                  title={'Orientar a ' + lead}
                  onClick={() => setAngle(axisAngles[lead])}
                >
                  <span>{lead}</span>
                  <svg viewBox="11 0 66 62" aria-hidden="true">
                    <path
                      d={
                        'M1 31H30L36 ' +
                        (31 + 3 * v) +
                        ' 43 ' +
                        (26 - 20 * v) +
                        ' 50 ' +
                        (36 - 19 * v) +
                        ' 57 31H89'
                      }
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>{Math.abs(v) < 1e-6 ? '±' : v > 0 ? '+' : '−'}</span>
                </button>
              )
            })}
          </div>
          <div className="signs">
            <span data-sign="positivo">+ Positivo</span>
            <span data-sign="negativo">− Negativo</span>
            <span>± Isoeléctrico</span>
          </div>
          <p className="caption">
            Mnemotecnia de perpendiculares&nbsp;· <strong>FLoR</strong>
          </p>
          <p>
            aV<strong>F</strong> ⊥ DI · aV<strong>L</strong> ⊥ DII · aV<strong>R</strong> ⊥ DIII
          </p>
        </section>
      </div>
      <Causes index={side} />
      <AxisTable />
    </>
  )
}
export default function Analysis({ axis }) {
  return axis ? <Axis /> : <Rhythm />
}
