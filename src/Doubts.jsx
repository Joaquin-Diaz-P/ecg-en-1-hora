import { ArrowRight } from 'lucide-react'
import SosStrip from './SosStrip'
import { revealDoubt } from './showDoubts'
import { createClock, useClock } from './heart/useCycle'
const all = createClock(Infinity)

// Dudas frecuentes frente a un ECG. En el recorrido de la portada acompañan al corazón y
// aparecen de a una: shown dice cuántas piezas se ven, y la primera es el título.
export default function Doubts({ items, shown = all }) {
  const count = useClock(shown)
  const seen = (i) => (i < count ? ' seen' : '')
  return (
    <section className="wrap doubts" aria-labelledby="dudas">
      <div className={'doubts-head' + seen(0)}>
        <div>
          <h2 id="dudas" tabIndex="-1">
            ¿Con qué necesitas ayuda?
          </h2>
          <p>Elige la duda y llega directo a la explicación.</p>
        </div>
        <SosStrip />
      </div>
      <div className="doubts-grid" onFocus={revealDoubt}>
        {items.map(([id, title, text], i) => (
          <a key={id} href={'#' + id} className={'doubt' + seen(i + 1)}>
            <h3>{title}</h3>
            <p>{text}</p>
            <ArrowRight size={18} />
          </a>
        ))}
      </div>
    </section>
  )
}
