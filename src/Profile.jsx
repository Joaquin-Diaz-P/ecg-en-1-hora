import { X } from 'lucide-react'
import { postponeProfile, saveProfile, savedProfile } from './analytics'

const courses = ['1.º a 3.º', '4.º', '5.º', '6.º', '7.º', 'Médico/a', 'Otro']
const universities = [
  'Pontificia Universidad Católica de Chile',
  'Universidad Andrés Bello',
  'Universidad Austral de Chile',
  'Universidad Autónoma de Chile',
  "Universidad Bernardo O'Higgins",
  'Universidad Católica de la Santísima Concepción',
  'Universidad Católica de Temuco',
  'Universidad Católica del Maule',
  'Universidad Católica del Norte',
  'Universidad Central',
  'Universidad de Antofagasta',
  'Universidad de Atacama',
  'Universidad de Chile',
  'Universidad de Concepción',
  'Universidad de La Frontera',
  'Universidad de La Serena',
  'Universidad de los Andes',
  'Universidad de Los Lagos',
  'Universidad de Magallanes',
  "Universidad de O'Higgins",
  'Universidad de Santiago de Chile',
  'Universidad de Talca',
  'Universidad de Tarapacá',
  'Universidad de Valparaíso',
  'Universidad del Alba',
  'Universidad del Bío-Bío',
  'Universidad del Desarrollo',
  'Universidad Diego Portales',
  'Universidad Finis Terrae',
  'Universidad Mayor',
  'Universidad San Sebastián',
]

// Mientras está la tarjeta, la página reserva abajo su alto: lo que recibe el foco no queda
// detrás. Si se retira sola con el foco dentro, este pasa al contenido.
function reserve(card) {
  const page = document.documentElement.style
  const size = new ResizeObserver(() => page.setProperty('--card', card.offsetHeight + 28 + 'px'))
  size.observe(card)
  return () => {
    size.disconnect()
    page.removeProperty('--card')
    if (card.contains(document.activeElement)) {
      document.querySelector('main').focus({ preventScroll: true })
    }
  }
}

// Tarjeta para saber quién usa la página. No bloquea nada: se puede seguir leyendo sin responder.
export default function Profile({ onClose }) {
  const saved = savedProfile()
  const later = () => {
    postponeProfile()
    onClose()
  }
  return (
    <form
      ref={reserve}
      className="profile"
      aria-labelledby="perfil"
      onSubmit={(e) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        saveProfile(data.get('curso'), data.get('universidad'))
        onClose()
      }}
    >
      <div className="between">
        <h2 id="perfil" tabIndex="-1">
          ¿Quién está estudiando?
        </h2>
        <button type="button" className="icon-btn" aria-label="Cerrar preguntas" onClick={later}>
          <X />
        </button>
      </div>
      <fieldset>
        <legend>Curso de Medicina</legend>
        <div className="profile-courses">
          {courses.map((course) => (
            <label key={course}>
              <input
                type="radio"
                name="curso"
                value={course}
                defaultChecked={saved?.course === course}
                required
              />
              <span>{course}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="profile-university">
        Universidad
        <select name="universidad" defaultValue={saved?.university ?? ''} required>
          <option value="" disabled>
            Elige tu universidad
          </option>
          {universities.map((name) => (
            <option key={name}>{name}</option>
          ))}
          <option>Otra universidad</option>
        </select>
      </label>
      <p>
        Sin nombre ni correo. Se guarda en este navegador y se usa para estadísticas de uso, que
        podrían presentarse en conjunto en trabajos académicos.
      </p>
      <div className="profile-actions">
        <button className="primary">Guardar</button>
        <button type="button" className="outline" onClick={later}>
          Ahora no
        </button>
      </div>
    </form>
  )
}
