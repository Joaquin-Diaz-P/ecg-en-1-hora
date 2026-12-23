import { ArrowRight } from 'lucide-react'
import useEntry from '../useEntry'
import { Grid, Heading } from './Shared'
import { leadPath } from './leads'
const order = [
  ['Ritmo', 'analisis-inicial'],
  ['Frecuencia', 'frecuencia'],
  ['Eje eléctrico', 'eje'],
  ['Generación del ritmo', 'por-partes/P'],
  ['Conducción', 'por-partes/PR'],
  ['Isquemia / Infarto', 'cardiopatia-isquemica'],
  ['Hipertrofia y crecimiento de cavidades', 'por-partes/P'],
]
const leads = ['DI', 'aVR', 'V1', 'V4', 'DII', 'aVL', 'V2', 'V5', 'DIII', 'aVF', 'V3', 'V6']
function Example({ step }) {
  const span = [
    [220, 90],
    [260, 800],
    [220, 90],
    [60, 90],
    [60, 160],
    [310, 300],
    [220, 90],
  ][step]
  const color = '#b01647'
  return (
    <svg
      viewBox="0 -12 960 564"
      className="chart leads-chart"
      role="img"
      aria-label="Ejemplo esquemático de doce derivaciones con tira larga en DII"
    >
      <Grid size={4} top={-12} />
      {leads.concat('DII').map((name, i) => {
        const long = i === 12
        const focus =
          step < 2
            ? long
            : step === 2
              ? ['DI', 'DII', 'aVF'].includes(name) && !long
              : step < 5
                ? long
                : !long
        const count = long ? 12 : 3
        return (
          <g
            key={i}
            transform={'translate(' + (i % 4) * 240 + ' ' + (Math.floor(i / 4) * 138 + 86) + ')'}
          >
            <text x="10" y="-62" fill={focus ? color : '#493341'} fontSize="18" fontWeight="700">
              {name}
            </text>
            {Array.from({ length: count }, (_, j) => (
              <g key={j} transform={'translate(' + 80 * j + ' 0)'}>
                {focus && step === 6 && (
                  <rect x="6" width="9" y="-59" height="106" fill={color} opacity=".14" />
                )}
                {focus && (step !== 1 || j === 4) && (
                  <rect
                    x={span[0] / 10}
                    width={span[1] / 10}
                    y="-59"
                    height="106"
                    fill={color}
                    opacity=".14"
                  />
                )}
                <path
                  d={leadPath(name)}
                  transform="scale(.1 .4)"
                  vectorEffect="non-scaling-stroke"
                  stroke={focus ? color : '#594a54'}
                  strokeWidth={focus ? 1.8 : 1.12}
                  fill="none"
                  strokeLinejoin="round"
                />
              </g>
            ))}
          </g>
        )
      })}
    </svg>
  )
}
export default function Reading() {
  const [step, set] = useEntry('step', 0)
  return (
    <>
      <Heading title="Cómo leer un ECG">
        La sistematización es la clave para no pasar nada por alto.
      </Heading>
      <div className="study-split reading">
        <section className="sheet">
          <div className="between chart-info">
            <strong>ECG de 12 derivaciones</strong>
            <span>Ejemplo didáctico</span>
          </div>
          <Example step={step} />
          <div className="between step-link">
            <span>Paso {step + 1} de 7</span>
            {step === 6 ? (
              <>
                <a className="text-link" href="#por-partes/P">
                  Aurículas · P <ArrowRight size={17} />
                </a>
                <a className="text-link" href="#por-partes/QRS">
                  Ventrículos · QRS <ArrowRight size={17} />
                </a>
              </>
            ) : (
              <a className="text-link" href={'#' + order[step][1]}>
                Estudiar este paso <ArrowRight size={17} />
              </a>
            )}
          </div>
        </section>
        <section className="sheet reading-steps">
          <p className="kicker">El orden ideal · RFE RCIH</p>
          <p>Antes de ir en busca de cosas patológicas, revisa lo básico.</p>
          {order.map(([title], i) => (
            <div key={title}>
              {i === 3 && <p>Luego busca los cuatro elementos patológicos principales.</p>}
              <button aria-pressed={step === i} onClick={() => set(i)}>
                <b>{i + 1}</b>
                {title}
              </button>
            </div>
          ))}
        </section>
      </div>
      <details className="fold">
        <summary>Mnemotecnia · FREE RICH</summary>
        <p>
          <strong>F</strong>recuencia&nbsp;· <strong>R</strong>itmo&nbsp;· <strong>E</strong>je
        </p>
        <p>
          <strong>R</strong>itmo (generación)&nbsp;· <strong>I</strong>squemia&nbsp;·{' '}
          <strong>C</strong>onducción&nbsp;· <strong>H</strong>ipertrofia
        </p>
        <p>
          Recordar que además de esto, debemos reconocer otras patologías como arritmias, pericarditis,
          derrame, etc.
        </p>
      </details>
    </>
  )
}
