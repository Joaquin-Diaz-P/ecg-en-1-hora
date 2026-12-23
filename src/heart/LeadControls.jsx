import { chest, frontal } from '../guide/leads'
import { orient } from './leadCamera'

export default function LeadControls({ visible, setVisible, controlsRef, onSelect, active }) {
  function toggleGroup(names, mode) {
    if (names.every((name) => visible.includes(name)))
      setVisible(visible.filter((name) => !names.includes(name)))
    else {
      setVisible([...new Set([...visible, ...names])])
      orient(controlsRef.current, mode)
    }
  }
  return (
    <div className="lead-picker">
      {[
        [frontal, 'Frontales', 'frontal'],
        [chest, 'Precordiales', 'chest'],
      ].map(([names, label, mode]) => (
        <div key={mode} role="group" aria-label={label}>
          <button
            aria-pressed={names.every((name) => visible.includes(name))}
            onClick={() => toggleGroup(names, mode)}
          >
            {label}
          </button>
          {names.map((name) => (
            <button
              key={name}
              data-lead={name}
              data-active={(active === name && visible.includes(name)) || undefined}
              title={'Mostrar u ocultar ' + name}
              aria-pressed={visible.includes(name)}
              onClick={() =>
                setVisible(
                  visible.includes(name) ? visible.filter((n) => n !== name) : [...visible, name],
                )
              }
            >
              {name}
            </button>
          ))}
        </div>
      ))}
      <div className="view-from">
        <label>
          Ver desde
          <select value={active} onChange={(e) => onSelect(e.target.value)}>
            {[...frontal, ...chest].map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <button onClick={() => onSelect(active)}>Centrar {active}</button>
        <button
          aria-pressed={visible.length === 1 && visible[0] === active}
          onClick={() => setVisible([active])}
        >
          Solo {active}
        </button>
      </div>
    </div>
  )
}
