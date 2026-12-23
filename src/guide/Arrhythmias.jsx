import { useId, useState } from 'react'
import { Search, Columns2, X } from 'lucide-react'
import { Heading, Zoom } from './Shared'
import { arrhythmiaGroups } from './rhythmData'
import ReferenceNotes from './ReferenceNotes'
import { trackAnalyticsEvent } from '../analytics'
import useEntry from '../useEntry'
import RhythmPlayer from '../rhythm/RhythmPlayer'
import { rhythmFacts } from '../rhythm/engine'
const clean = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
const entries = arrhythmiaGroups.flatMap((g) => g.items)
const optionName = (x) =>
  x.name.replace(/AV (?=\S+$)/, 'AV\u00a0') + (escapes[x.id] ? '\u00a0· ' + escapes[x.id] : '')

// Preguntas de la búsqueda guiada: lo que se mira primero en un trazado.
const questions = [
  [
    'speed',
    'Frecuencia',
    [
      ['rápida', '> 100'],
      ['normal', '60–100'],
      ['lenta', '< 60'],
    ],
  ],
  [
    'type',
    'Ritmo',
    [
      ['REGULAR', 'Regular'],
      ['IRREGULAR', 'Irregular'],
    ],
  ],
  [
    'qrs',
    'QRS',
    [
      ['angosto', 'Angosto'],
      ['ancho', 'Ancho'],
      ['sin', 'Sin QRS'],
    ],
  ],
]
const escapes = {
  'bloqueo-av-3-supra': 'Escape de la unión',
  'bloqueo-av-3-ventricular': 'Escape ventricular',
}
const facts = (x) => ({ ...rhythmFacts(x.id), type: x.type })

function Record({ item, compact, ratio = 4 }) {
  const id = useId()
  return (
    <article className="rhythm-record" aria-labelledby={id}>
      <RhythmPlayer
        item={item}
        note={escapes[item.id]}
        titleId={id}
        compact={compact}
        initialRatio={ratio}
      />
      <div className="record-notes">
        <div className="below-mechanism">
          <h3>Mecanismo</h3>
          <p>{item.desc}</p>
        </div>
        <div className="originals">
          <h3>ECG representativo</h3>
          {item.id === 'flutter-auricular' && (
            <p className="caption">
              Para comparar con esta tira, elige 4:1. La frecuencia puede variar entre el registro y la
              simulación.
            </p>
          )}
          {escapes[item.id] && (
            <p className="caption">
              El apunte usa la misma tira de bloqueo completo para ambos escapes. Compara el ancho del
              QRS con el del ejemplo simulado.
            </p>
          )}
          <Zoom
            key={item.id}
            src={item.stripImage}
            size={item.stripSize}
            alt={(escapes[item.id] ? 'Tira compartida · ' : 'ECG de ') + item.name}
          />
        </div>
      </div>
    </article>
  )
}
export default function Arrhythmias() {
  const [id, set] = useEntry('rhythm', entries[0].id)
  const item = entries.find((x) => x.id === id) ?? entries[0]
  const [compare, compareWith] = useState(null)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [query, search] = useState('')
  const [answers, answer] = useState({})
  const available = arrhythmiaGroups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (x) =>
          Object.entries(answers).every(
            ([key, value]) =>
              !value ||
              (x.id === 'flutter-auricular' && key === 'speed' && value === 'normal') ||
              (facts(x)[key] ?? 'sin') === value,
          ) && clean(x.name + ' ' + group.title).includes(clean(query.trim())),
      ),
    }))
    .filter((group) => group.items.length)
  function choose(next, group) {
    if (compare?.id === next.id) compareWith(item)
    set(next.id)
    if (!compare && window.matchMedia('(max-width: 46.25em)').matches) {
      setFiltersOpen(false)
      requestAnimationFrame(() =>
        document.querySelector('.rhythm-picker')?.scrollIntoView({ block: 'start' }),
      )
    }
    trackAnalyticsEvent('arrhythmia_selected', {
      arrhythmia_id: next.id,
      arrhythmia_name: next.name,
      arrhythmia_group: group,
      rhythm_type: next.type,
      section_id: 'arritmias',
    })
  }
  return (
    <>
      <Heading
        title="Arritmias"
        action={
          <button
            className="outline"
            aria-pressed={!!compare}
            onClick={() => compareWith(compare ? null : entries.find((x) => x.id !== item.id))}
          >
            <Columns2 size={17} />
            {compare ? 'Cerrar comparación' : 'Comparar'}
          </button>
        }
      >
        Elige un ritmo y toca la tira de DII para detener la simulación en ese instante.
      </Heading>
      {compare ? (
        <div className="two-records">
          {[item, compare].map((current, i) => (
            <div key={i} className="sheet">
              <select
                aria-label={'Ritmo ' + (i + 1)}
                value={current.id}
                onChange={(e) => {
                  const next = entries.find((x) => x.id === e.target.value)
                  if (i) compareWith(next)
                  else choose(next, arrhythmiaGroups.find((g) => g.items.includes(next)).title)
                }}
              >
                {entries.map((x) => (
                  <option key={x.id} value={x.id} disabled={x.id === (i ? item : compare).id}>
                    {optionName(x)}
                  </option>
                ))}
              </select>
              <Record item={current} compact />
            </div>
          ))}
        </div>
      ) : (
        <div className="arr-layout">
          <aside className="sheet rhythm-picker">
            <div className="quick-rhythm">
              <select
                aria-label="Elegir arritmia"
                value={item.id}
                onChange={(e) => {
                  const next = entries.find((x) => x.id === e.target.value)
                  choose(next, arrhythmiaGroups.find((g) => g.items.includes(next)).title)
                }}
              >
                {arrhythmiaGroups.map((g) => (
                  <optgroup key={g.title} label={g.title}>
                    {g.items.map((x) => (
                      <option key={x.id} value={x.id}>
                        {optionName(x)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <button
                className="outline"
                aria-expanded={filtersOpen}
                aria-controls="rhythm-filters"
                onClick={() => setFiltersOpen(!filtersOpen)}
              >
                {filtersOpen ? <X size={16} /> : <Search size={16} />}
                {filtersOpen ? 'Cerrar' : 'Filtrar'}
              </button>
            </div>
            <div id="rhythm-filters" className={filtersOpen ? 'filters-open' : ''}>
              <label className="search">
                <Search size={17} />
                <input
                  type="search"
                  placeholder="Buscar arritmia"
                  aria-label="Buscar arritmia"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <details className="guided" open>
                <summary>Búsqueda guiada</summary>
                {questions.map(([key, label, options]) => (
                  <div key={key} className="question" role="group" aria-label={label}>
                    <span>{label}</span>
                    <div className="choices compact">
                      {options.map(([value, text]) => (
                        <button
                          key={value}
                          aria-pressed={answers[key] === value}
                          onClick={() =>
                            answer({ ...answers, [key]: answers[key] === value ? '' : value })
                          }
                        >
                          {text}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                {Object.values(answers).some(Boolean) && (
                  <button
                    className="text-link"
                    onClick={(e) => {
                      e.currentTarget.closest('details').querySelector('summary').focus()
                      answer({})
                    }}
                  >
                    Quitar filtros
                  </button>
                )}
              </details>
              <div className="result-list">
                {available.map((g) => (
                  <div key={g.title}>
                    <h2>{g.title}</h2>
                    {g.items.map((x) => (
                      <button
                        key={x.id}
                        aria-pressed={x.id === item.id}
                        onClick={() => choose(x, g.title)}
                      >
                        {optionName(x)}
                      </button>
                    ))}
                  </div>
                ))}
                <div role="status">{!available.length && <p>No hay coincidencias.</p>}</div>
              </div>
            </div>
          </aside>
          <Record item={item} ratio={answers.speed === 'rápida' ? 2 : 4} />
        </div>
      )}
      <details className="fold">
        <summary>Claves para reconocer las arritmias supraventriculares y ventriculares</summary>
        <ReferenceNotes />
      </details>
    </>
  )
}
