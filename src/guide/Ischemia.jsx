import { useState } from 'react'
import { Box } from 'lucide-react'
import { Heading, Grid, Zoom, Steps } from './Shared'
import Slider from '../Slider'
import useEntry from '../useEntry'
import focusNext from '../focusNext'
import Territories from './Territories'
import { wave } from './waves'
import { StCriteria } from './WaveNotes'

const examples = [
  [
    'Isquemia',
    'Fase reversible · Onda T',
    [
      [
        'Subendocárdica',
        'T hiperaguda',
        'Puede verse como T hiperaguda: alta, ancha o desproporcionada para el QRS, especialmente en fases tempranas de oclusión.',
      ],
      [
        'Subepicárdica',
        'T invertida',
        'Onda T negativa, simétrica y profunda en derivaciones contiguas. Si es dinámica aumenta la sospecha de isquemia.',
      ],
    ],
  ],
  [
    'Lesión',
    'Potencialmente reversible · Segmento ST',
    [
      ['Subendocárdica', 'Infradesnivel', 'Descenso del ST (infradesnivel).'],
      ['Subepicárdica', 'Supradesnivel', 'Elevación del ST (supradesnivel).'],
    ],
  ],
  [
    'Necrosis',
    'Irreversible · Ondas Q patológicas',
    [
      [
        'Q patológica',
        'Q profunda',
        'Q ancha y profunda en 2 o más derivaciones contiguas. Los umbrales cambian según la derivación (ver QRS → Q patológica). QS en V1 o Q aislada en DIII pueden ser normales.',
      ],
    ],
  ],
]

function Patterns({ index }) {
  const [qs, setQS] = useState(true)
  const [, description, items] = examples[index]
  return (
    <>
      <div className="sheet">
        <h2>{description}</h2>
        <div className="patterns-row">
          {items.map(([title, shape, text]) => {
            const data = wave(index === 2 && qs ? 'QS' : shape)
            const reference = wave()
            return (
              <article key={shape}>
                <h3>{title}</h3>
                {index === 2 && (
                  <div className="choices compact necrosis" role="group" aria-label={title}>
                    <button aria-pressed={qs} onClick={() => setQS(true)}>
                      QS · sin R
                    </button>
                    <button aria-pressed={!qs} onClick={() => setQS(false)}>
                      Q con R pequeña
                    </button>
                  </div>
                )}
                <svg
                  viewBox="0 0 900 500"
                  className="chart"
                  aria-label={index === 2 && qs ? 'Complejo QS' : shape}
                  role="img"
                >
                  <Grid size={40} />
                  <path
                    d={reference.path + reference.end}
                    fill="none"
                    stroke="#998b91"
                    strokeWidth="4"
                    strokeDasharray="11 8"
                  />
                  <path
                    d={data.path + data.end}
                    fill="none"
                    stroke="currentColor"
                    strokeLinejoin="round"
                    strokeWidth="6"
                  />
                </svg>
                <p>{text}</p>
              </article>
            )
          })}
          {index === 2 && (
            <article>
              <h3>Evolución</h3>
              <p>
                <strong>Agudo/reciente:</strong> Q patológica puede coexistir con ST elevado o T
                invertida, según el momento evolutivo.
              </p>
              <p>
                <strong>Antiguo:</strong> Q patológica persistente con ST ya normalizado. Si el ST sigue
                elevado semanas después, pensar también en aneurisma ventricular.
              </p>
            </article>
          )}
        </div>
        <p className="caption">
          Esquemas adaptados de LITFL · La línea gris discontinua muestra el trazado de referencia.
          Es la clasificación clásica: la forma de la T y del ST no dice por sí sola qué capa está
          afectada, si es reversible ni cuánto tiempo tiene el infarto.
        </p>
        {index === 1 && <StCriteria />}
        {index === 1 && (
          <details className="fold">
            <summary>Anatomía de lesiones SCASEST y SCACEST · LITFL</summary>
            <Zoom
              src="content-images/lesiones.png"
              size={[881, 327]}
              alt="Anatomía de lesiones SCASEST y SCACEST"
            />
          </details>
        )}
      </div>
    </>
  )
}

const steps = [
  ['Normal', 'M5 65H48L53 9 58 65H67Q78 51 89 65H106'],
  ['Agudo', 'M5 65H40L46 6 52 48Q72 8 88 65H106'],
  ['Horas', 'M5 65H30L36 76 43 27 49 50Q73 9 88 65H106'],
  ['Días 1 y 2', 'M5 65H28L36 85 43 27 49 52Q58 40 62 44C69 56 73 87 81 85Q90 84 94 65H106'],
  ['Días después', 'M5 65H28L36 85 43 27 49 65H67Q78 82 89 65H106'],
  ['Semanas después', 'M5 65H28L36 85 43 27 49 65H67Q78 48 89 65H106'],
]
const groups = [
  ['Referencia', 'Normal'],
  ['Infarto agudo', 'Supradesnivel del ST ± Q patológica'],
  ['Infarto reciente', 'Q patológica ± T invertida'],
  ['Infarto antiguo', 'Q patológica'],
]
function Infarction() {
  const [i, set] = useState(1)
  const group = i === 0 ? 0 : i <= 3 ? 1 : i - 2
  return (
    <div className="sheet infarction">
      <h2>Progresión temporal del infarto</h2>
      <p>
        Es la <strong>muerte de un tejido</strong> (necrosis) causada por la{' '}
        <strong>falta de aporte sanguíneo</strong> (isquemia) debido a la obstrucción de una arteria. El
        ejemplo más común es el <strong>infarto agudo de miocardio</strong> (IAM), cuando una arteria
        coronaria se bloquea y el músculo cardíaco muere.
      </p>
      <div className="table-scroll">
        <div className="iam">
          {steps.map(([title, d], j) => (
            <button key={title} aria-pressed={j === i} onClick={() => set(j)}>
              {title}
              <svg viewBox="0 0 110 94">
                <path d={d} fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinejoin="round" />
              </svg>
            </button>
          ))}
          {groups.map(([name], j) => (
            <span key={name} className={group === j ? 'lit' : ''}>
              {name}
            </span>
          ))}
        </div>
      </div>
      <Slider
        min={0}
        max={5}
        value={i}
        aria-label="Etapa del infarto"
        aria-valuetext={steps[i][0]}
        onChange={(e) => set(+e.target.value)}
      />
      <div className="iam-detail" aria-live="polite">
        <svg viewBox="0 0 110 94">
          <path
            d={steps[i][1]}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
        </svg>
        <div>
          <strong>
            {steps[i][0]} · {groups[group][0]}
          </strong>
          <p>{groups[group][1]}</p>
        </div>
      </div>
      <p className="caption">
        Esquema adaptado de ECG++. El ST suele tender a normalizarse en días. Si persiste por semanas,
        considerar aneurisma ventricular u otros diferenciales. La secuencia es orientativa: pueden
        faltar las Q o persistir alteraciones del ST.
      </p>
      <details className="fold">
        <summary>Consideraciones</summary>
        <ul>
          <li>
            Cuando hay <strong>Q patológica</strong>, se debe sospechar infarto actual o previo en
            contexto compatible, sin olvidar diferenciales.
          </li>
          <li>
            IAM CEST/IAM SEST se definen por el patrón ST y el contexto clínico. Las ondas Q ayudan a
            estimar necrosis/evolución, pero no reemplazan esa clasificación.
          </li>
          <li>
            <strong>Supra ST</strong> persistente en derivaciones contiguas (o un patrón equivalente) +
            clínica compatible → sospechar <strong>oclusión coronaria aguda</strong> y actuar de
            inmediato, sin esperar las troponinas.
          </li>
          <li>
            OJO: el supra ST aislado no confirma un infarto. El diagnóstico de IAM requiere además daño
            miocárdico (troponinas) con evidencia de isquemia.
          </li>
        </ul>
      </details>
    </div>
  )
}
function Location() {
  return (
    <section className="sheet locations">
      <div className="between">
        <h2>Localización</h2>
        <a href="#corazon/derivaciones" className="outline">
          <Box size={17} />
          Explorar derivaciones en 3D
        </a>
      </div>
      <Territories />
    </section>
  )
}
function Walls() {
  return (
    <section className="sheet walls">
      <div>
        <h2>Derivaciones y pared representada</h2>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Derivaciones</th>
                <th>Pared ventricular</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['V1, V2, V3', 'Anteroseptal'],
                ['V2, V3, V4', 'Anterior'],
                ['V1 a V6', 'Anterior extenso'],
                ['V5, V6, DI y aVL', 'Lateral extenso'],
                ['DI y aVL', 'Lateral alto'],
                ['DII, DIII y aVF', 'Inferior'],
                ['R V1–2 >\u00a00,03\u00a0s con R/S\u00a0>\u00a01', 'Posterior'],
                ['DI, DII y DIII', 'Apical'],
              ].map(([leads, wall]) => (
                <tr key={wall}>
                  <td>{leads}</td>
                  <td>{wall}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div>
        <p className="caption">Tabla extraída de ECG++</p>
        <ul className="caption table-notes">
          <li>
            <strong>OJO:</strong> la R dominante en V1-V2 sola es inespecífica. En infarto posterior
            agudo buscar infra ST horizontal en V1-V3 con T positiva y confirmar con V7-V9.
          </li>
          <li>Para ventrículo derecho, usar V3R-V4R.</li>
          <li>La pared apical (DI, DII y DIII) no aparece en las guías actuales: usar con cautela.</li>
        </ul>
      </div>
    </section>
  )
}
const topics = [...examples.map(([name]) => [name]), ['Progresión del infarto'], ['Localización']]
export default function Ischemia() {
  const [index, set] = useEntry('topic', 0)
  // La lección siguiente se lee desde arriba: el foco pasa a su paso en el selector.
  function next() {
    set(index + 1)
    focusNext('.lesson-steps [aria-pressed="true"]')
  }
  return (
    <>
      <Heading title="Cardiopatía isquémica">
        En la práctica se interpretan patrones dinámicos de ST/T, derivaciones contiguas, cambios
        recíprocos y contexto clínico.
      </Heading>
      <div className="study-split work">
        <Steps label="Cardiopatía isquémica" items={topics} active={index} onSelect={set} />
        {index < 3 ? <Patterns index={index} /> : index === 3 ? <Infarction /> : <Location />}
        <div className="sheet study-text">
          <h2>{topics[index][0]}</h2>
          <p>
            {
              [
                'Compara la forma de la onda T con la línea gris de referencia.',
                'Compara la posición del segmento ST en ambos trazados.',
                'Alterna entre los dos complejos y compáralos con la línea de referencia.',
                'Elige una etapa o mueve el control para seguir la evolución del trazado.',
                'Elige una pared y compara los trazados. Activa u oculta el trayecto coronario y el cambio del ST.',
              ][index]
            }
          </p>
          {index !== 4 && (
            <button className="text-link" onClick={next}>
              Siguiente · {topics[index + 1][0]}&nbsp;→
            </button>
          )}
        </div>
      </div>
      {index === 4 && <Walls />}
    </>
  )
}
