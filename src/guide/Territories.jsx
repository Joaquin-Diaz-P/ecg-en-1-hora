import { useState, useRef } from 'react'
import { RotateCcw } from 'lucide-react'
import Heart from '../heart/Heart'
import { orient } from '../heart/leadCamera'
import { Grid } from './Shared'
import { territoryTrace } from './territoryTrace'

const views = [
  ['Anterior', ['V2', 'V3', 'V4'], 'Descendente anterior', 'anterior-myocardial-infarction'],
  ['Inferior', ['DII', 'DIII', 'aVF'], 'Coronaria derecha', 'inferior-stemi'],
  ['Lateral', ['DI', 'aVL', 'V5', 'V6'], 'Circunfleja', 'lateral-stemi'],
  ['Posterior', ['V7', 'V8', 'V9'], 'Circunfleja', 'posterior-myocardial-infarction'],
  ['Ventrículo derecho', ['V3R', 'V4R'], 'Coronaria derecha proximal', 'right-ventricular-infarction'],
  ['Anteroseptal', ['V1', 'V2', 'V3', 'V4'], 'Descendente anterior', 'anterior-myocardial-infarction'],
  [
    'Anterior extenso',
    ['V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'DI', 'aVL'],
    'Descendente anterior proximal',
    'anterior-myocardial-infarction',
  ],
  ['Lateral alto', ['DI', 'aVL'], 'Primera diagonal', 'lateral-stemi'],
]
function Example({ lead, raised, mirror = false }) {
  const { normal, elevated, baseline } = territoryTrace(lead, mirror)
  return (
    <svg
      viewBox="0 0 320 189"
      role="img"
      aria-label={
        lead +
        (raised
          ? mirror
            ? ' · descenso recíproco del ST'
            : ' · ejemplo con ST elevado'
          : ' · referencia')
      }
    >
      <Grid size={16} />
      <text x="12" y="23" fontSize="17" fill="#781235" fontWeight="700">
        {lead}
      </text>
      {raised && <rect x="124" width="36" height="189" fill="#ffae29" opacity=".18" />}
      <g transform={'translate(0 ' + baseline + ') scale(.4 .8)'} fill="none" strokeLinejoin="round">
        {raised && (
          <path
            d={normal}
            stroke="#998b91"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
            strokeDasharray="4 3"
          />
        )}
        <path
          d={raised ? elevated : normal}
          stroke="#88123c"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </svg>
  )
}
export default function Territories() {
  const [index, select] = useState(0)
  const [vessels, toggle] = useState(true)
  const [raised, raise] = useState(true)
  const [failed, fail] = useState(false)
  const controls = useRef()
  const [name, leads, artery, source] = views[index]
  return (
    <div className="territories">
      <div className="choices" role="group" aria-label="Paredes">
        {views.map(([label], i) => (
          <button
            key={label}
            aria-pressed={index === i}
            onClick={() => {
              select(i)
              if (i === index) orient(controls.current, 'wall' + i)
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="atlas-row">
        {!failed && (
          <div className="atlas-heart">
            <Heart
              time={0}
              electric={false}
              controlsRef={controls}
              region={index}
              vessels={vessels}
              onFail={() => fail(true)}
            />
            <button
              className="icon-btn"
              onClick={() => orient(controls.current, 'wall' + index)}
              aria-label="Centrar pared"
            >
              <RotateCcw size={17} />
            </button>
          </div>
        )}
        <div className="wall-key">
          <h3>{index >= 4 ? name : 'Pared ' + name.toLowerCase()}</h3>
          <p>{leads.join(' · ')}</p>
          <div className="wall-options">
            {!failed && (
              <label>
                <input type="checkbox" checked={vessels} onChange={() => toggle(!vessels)} />
                Trayecto coronario
              </label>
            )}
            <label>
              <input type="checkbox" checked={raised} onChange={() => raise(!raised)} />
              Ejemplo con ST elevado
            </label>
          </div>
          <p>Arteria del ejemplo</p>
          <a href={'https://litfl.com/' + source + '-ecg-library/'} target="_blank" rel="noreferrer">
            {artery}&nbsp;↗
          </a>
        </div>
      </div>
      <div className="wall-leads">
        {leads.map((lead) => (
          <Example key={lead} lead={lead} raised={raised} />
        ))}
      </div>
      {index === 3 && (
        <>
          <h3>Vista en espejo · V1–V3</h3>
          <div className="wall-leads">
            {['V1', 'V2', 'V3'].map((lead) => (
              <Example key={lead} lead={lead} raised={raised} mirror />
            ))}
          </div>
        </>
      )}
      <p className="caption">
        Ejemplo didáctico de infarto. La pared y el trayecto coronario son aproximados. La irrigación
        varía entre personas. {raised && 'La línea discontinua muestra el trazado de referencia.'}
      </p>
    </div>
  )
}
