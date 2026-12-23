import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Box,
  Menu,
  X,
  GraduationCap,
  Gauge,
  MousePointerClick,
  Rotate3D,
  ListFilter,
  Columns2,
  Maximize2,
  CircleDot,
  LifeBuoy,
} from 'lucide-react'
import {
  registerActivity,
  sendEvent,
  shouldAskProfile,
  trackSectionView,
} from './analytics'
import { brand } from './brand'
import Reading from './guide/Reading'
import WaveExplorer from './guide/WaveExplorer'
import Analysis from './guide/Analysis'
import Ischemia from './guide/Ischemia'
import Arrhythmias from './guide/Arrhythmias'
import Frequency from './frequency/Frequency'
import HeartLab from './heart/HeartLab'
import HeroHeart from './heart/HeroHeart'
import TopicArt from './TopicArt'
import SosStrip from './SosStrip'
import Profile from './Profile'
import focusNext from './focusNext'

const topics = [
  ['como-leer', 'Cómo leer un ECG', 'Lectura sistemática'],
  ['analisis-inicial', 'Análisis inicial', 'Ritmo, frecuencia y\u00a0eje'],
  ['por-partes', 'Onda por partes', 'Ondas e\u00a0intervalos'],
  ['cardiopatia-isquemica', 'Cardiopatía isquémica', 'Isquemia, lesión y\u00a0necrosis'],
  ['arritmias', 'Arritmias', 'Origen y\u00a0regularidad'],
]
// Página de inicio: dudas frecuentes frente a un ECG y consejos para usar la guía.
const doubts = [
  ['como-leer', 'No sé por dónde empezar', 'El orden para revisar un ECG de 12 derivaciones, paso a paso.'],
  ['analisis-inicial', '¿El ritmo es regular?', 'Cómo distinguir un ritmo regular de uno irregular.'],
  ['frecuencia', '¿Cuál es la frecuencia?', 'Cómo calcularla sobre el trazado.'],
  ['eje', '¿Dónde está el eje?', 'El eje eléctrico, con un vector que puedes girar.'],
  ['por-partes', '¿Esta onda es normal?', 'Cada onda, segmento e intervalo, con formas alteradas para comparar.'],
  ['cardiopatia-isquemica', '¿Hay isquemia o infarto?', 'Isquemia, lesión y necrosis, y la pared que representa cada derivación.'],
  ['arritmias', '¿Qué arritmia es?', 'Responde frecuencia, ritmo y QRS para acotar la lista.'],
  ['corazon/derivaciones', '¿Qué mira cada derivación?', 'Las 12 derivaciones alrededor de un corazón 3D.'],
]
const tips = [
  [<Gauge size={20} />, 'Baja la velocidad', 'Si una animación va muy rápida, elige 0,35×, 0,25× o 0,1× junto al botón de reproducir. Las arritmias parten en 0,5× o 0,1× según el ritmo.'],
  [<MousePointerClick size={20} />, 'Detén un instante', 'Toca o arrastra el ECG para congelar ese momento y ver qué ocurre en el corazón.'],
  [<Rotate3D size={20} />, 'Gira el corazón', 'Arrastra el modelo 3D. En Arritmias está abierto por la mitad para ver el sistema de conducción.'],
  [<ListFilter size={20} />, 'Búsqueda guiada', 'En Arritmias, responde frecuencia, ritmo y QRS para acotar la lista.'],
  [<Columns2 size={20} />, 'Compara', 'El botón Comparar muestra dos arritmias lado a lado.'],
  [<Maximize2 size={20} />, 'Amplía', 'Los ECG representativos se abren en grande con el ícono de ampliar.'],
  [<CircleDot size={20} />, 'Apuntes', 'En Onda por partes, el punto rojo marca las partes con apuntes de la ayudantía.'],
]
const sequence = [...topics]
sequence.splice(2, 0, ['frecuencia', 'Frecuencia cardíaca'], ['eje', 'Eje eléctrico'])
const titles = Object.fromEntries([['inicio', 'Inicio'], ...sequence, ['corazon', 'Corazón 3D']])
const current = () =>
  Object.hasOwn(titles, location.hash.slice(1).split('/')[0])
    ? location.hash.slice(1).split('/')[0]
    : 'inicio'
// Cada visita del historial recuerda su posición. Al volver con Atrás la página queda
// donde estaba y al seguir un enlace empieza desde arriba.
const positions = new Map()
function visit() {
  if (!history.state?.visit) history.replaceState({ ...history.state, visit: Date.now() }, '')
  return history.state.visit
}

function Header({ page }) {
  const panel = useRef(null)
  const section = ['frecuencia', 'eje'].includes(page) ? 'analisis-inicial' : page
  const active = (id) => (page === id ? 'page' : undefined)
  // El índice se cierra al volver con Atrás o si la ventana crece hasta mostrar el menú.
  useEffect(() => {
    const close = () => panel.current.close()
    const wide = window.matchMedia('(min-width: 60.0625em)')
    window.addEventListener('hashchange', close)
    wide.addEventListener('change', close)
    return () => {
      window.removeEventListener('hashchange', close)
      wide.removeEventListener('change', close)
    }
  }, [])
  return (
    <header className="site-header">
      <div className="wrap head-row">
        <a href="#inicio" className="brand" aria-label={brand + ' · Inicio'}>
          <img src="mark.svg" width="38" height="38" alt="" />
          <span>
            <b>{brand.split(' ')[0]}</b> {brand.split(' ').slice(1).join(' ')}
          </span>
        </a>
        <nav aria-label="Índice de la guía">
          <a href="#inicio" aria-current={active('inicio')}>Inicio</a>
          {topics.map(([id, title]) => (
            <a key={id} href={'#' + id} aria-current={section === id ? 'page' : undefined}>
              {title}
            </a>
          ))}
        </nav>
        <button
          className="outline menu-btn"
          onClick={() => panel.current.showModal()}
          aria-haspopup="dialog"
        >
          <Menu size={19} />
          Índice
        </button>
        <dialog
          ref={panel}
          className="index-panel"
          aria-label="Índice de estudio"
          onClick={(e) => {
            if (e.target === panel.current || e.target.closest('a, button')) panel.current.close()
          }}
        >
          <div>
            <div className="between">
              <h2>Índice</h2>
              <button className="icon-btn" aria-label="Cerrar índice">
                <X />
              </button>
            </div>
            <a href="#inicio" aria-current={active('inicio')}>
              Inicio
            </a>
            {topics.map(([id, title], i) => (
              <div key={id}>
                <a href={'#' + id} aria-current={section === id ? 'page' : undefined}>
                  <span>0{i + 1}</span>
                  {title}
                </a>
                {i === 1 && (
                  <div className="sub">
                    <a href="#analisis-inicial" aria-current={active('analisis-inicial')}>
                      Ritmo
                    </a>
                    <a href="#frecuencia" aria-current={active('frecuencia')}>
                      Frecuencia
                    </a>
                    <a href="#eje" aria-current={active('eje')}>
                      Eje eléctrico
                    </a>
                  </div>
                )}
              </div>
            ))}
            <a href="#corazon" aria-current={active('corazon')}>
              <Box size={19} />
              Corazón 3D
            </a>
          </div>
        </dialog>
      </div>
    </header>
  )
}

function Home() {
  const help = useRef(null)
  return (
    <>
      <section className="hero">
        <div className="wrap hero-row">
          <div className="intro">
            <p className="kicker">
              <LifeBuoy size={17} /> Ayuda para leer un ECG
            </p>
            <h1>
              ¿Te tocó leer
              <br />
              <em>un electro?</em>
            </h1>
            <p className="lead">
              Aprende electrocardiografía desde cero o resuelve una duda puntual, con trazados que
              puedes tocar y un corazón en 3D.
            </p>
            <div className="actions">
              <a className="primary" href="#como-leer">
                Empezar
                <ArrowRight size={19} />
              </a>
              <button
                className="outline"
                onClick={() => {
                  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
                  help.current.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' })
                  help.current.focus({ preventScroll: true })
                }}
              >
                <LifeBuoy size={19} />
                Tengo una duda
              </button>
            </div>
          </div>
          <HeroHeart />
        </div>
      </section>
      <section className="wrap doubts" aria-labelledby="dudas">
        <div className="doubts-head">
          <div>
            <h2 id="dudas" ref={help} tabIndex="-1">
              ¿Con qué necesitas ayuda?
            </h2>
            <p>Elige la duda y llega directo a la explicación.</p>
          </div>
          <SosStrip />
        </div>
        <div className="doubts-grid">
          {doubts.map(([id, title, text]) => (
            <a key={id} href={'#' + id}>
              <h3>{title}</h3>
              <p>{text}</p>
              <ArrowRight size={18} />
            </a>
          ))}
        </div>
      </section>
      <section className="wrap topics">
        <div className="between">
          <h2>Ruta de aprendizaje</h2>
          <span className="byline">
            <GraduationCap size={19} /> Por Joaquín Díaz P.
          </span>
        </div>
        <div className="topics-grid">
          {topics.map(([id, title, subtitle], i) => (
            <a href={'#' + id} key={id}>
              <div className="between">
                <b>0{i + 1}</b>
                <ArrowUpRight size={18} />
              </div>
              <TopicArt index={i} />
              <h3>{title}</h3>
              <p>{subtitle}</p>
            </a>
          ))}
        </div>
      </section>
      <section className="wrap guide-help" aria-labelledby="como-usar">
        <h2 id="como-usar">Cómo usar la guía</h2>
        <ul className="help-tips">
          {tips.map(([icon, title, text]) => (
            <li key={title}>
              {icon}
              <div>
                <strong>{title}</strong>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

function Lesson({ page }) {
  const idx = sequence.findIndex(([id]) => id === page)
  const prev = sequence[idx - 1] || ['inicio', 'Inicio']
  const next = sequence[idx + 1] || ['inicio', 'Volver al inicio']
  return (
    <div className="wrap lesson">
      {page === 'como-leer' && <Reading />}
      {page === 'frecuencia' && <Frequency />}
      {(page === 'analisis-inicial' || page === 'eje') && <Analysis axis={page === 'eje'} />}
      {page === 'por-partes' && <WaveExplorer />}
      {page === 'cardiopatia-isquemica' && <Ischemia />}
      {page === 'arritmias' && <Arrhythmias />}
      <nav className="between foot-nav" aria-label="Avanzar en la guía">
        <a href={'#' + prev[0]}>
          <ArrowLeft size={17} />
          {prev[1]}
        </a>
        <a href={'#' + next[0]}>
          {next[1]}
          <ArrowRight size={17} />
        </a>
      </nav>
    </div>
  )
}

export default function App() {
  const [page, setPage] = useState(current)
  // La tarjeta sale sola al entrar o la abre el botón del pie, que al cerrarla recupera el foco
  // si se sigue en la misma sección.
  const [asking, setAsking] = useState(null)
  const previous = useRef(null)
  const place = useRef(null)
  useEffect(() => {
    history.scrollRestoration = 'manual'
    place.current = visit()
    positions.set(place.current, history.state.top)
    const update = () => {
      positions.set(place.current, window.scrollY)
      place.current = visit()
      setPage(current())
    }
    const leave = () => history.replaceState({ ...history.state, top: window.scrollY }, '')
    window.addEventListener('hashchange', update)
    window.addEventListener('pagehide', leave)
    // Un teléfono conserva la pestaña abierta durante días: volver a ella también es una visita.
    const resume = () => {
      if (document.visibilityState !== 'visible') return
      registerActivity()
      // Otra pestaña pudo responder. Detrás de una vista ampliada no aparece: ahí no se ve,
      // pero recibiría el foco.
      if (!shouldAskProfile()) setAsking((open) => (open?.by ? open : null))
      else if (!document.querySelector('[aria-modal], dialog[open]')) setAsking((open) => open ?? {})
    }
    document.addEventListener('visibilitychange', resume)
    resume()
    const timers = [30, 120, 300].map((seconds) =>
      setTimeout(
        () =>
          sendEvent('study_milestone', {
            study_seconds: seconds,
            milestone_label: seconds + 's',
          }),
        seconds * 1000,
      ),
    )
    return () => {
      window.removeEventListener('hashchange', update)
      window.removeEventListener('pagehide', leave)
      document.removeEventListener('visibilitychange', resume)
      timers.forEach(clearTimeout)
    }
  }, [])
  useEffect(() => {
    if (previous.current === page) return
    document.title = titles[page] + ' · ' + brand
    window.scrollTo(0, positions.get(place.current) ?? 0)
    if (previous.current) document.querySelector('main').focus({ preventScroll: true })
    trackSectionView(page, titles[page], !!previous.current)
    previous.current = page
  }, [page])
  return (
    <>
      <a className="skip-main" href="#contenido" onClick={e=>{e.preventDefault();document.querySelector('main').focus()}}>Saltar al contenido</a>
      <Header page={page} />
      {asking && (
        <Profile
          onClose={() => {
            const next = asking.page === page ? asking.by : document.querySelector('main')
            next.focus({ preventScroll: true })
            setAsking(null)
          }}
        />
      )}
      <main id="contenido" tabIndex="-1" key={page}>
        {page === 'inicio' ? <Home /> : page === 'corazon' ? <HeartLab /> : <Lesson page={page} />}
      </main>
      <footer className="wrap page-footer">
        <span>
          {brand} · Joaquín Díaz P.
          <br />
          Material docente, no un servicio de urgencia. Las simulaciones son esquemáticas y no
          sustituyen una evaluación clínica.
          {typeof window.gtag === 'function' && (
            <>
              <br />
              Google Analytics registra las visitas y, si respondes, tu curso y universidad.{' '}
              <button
                onClick={(e) => {
                  setAsking({ by: e.currentTarget, page })
                  focusNext('#perfil')
                }}
              >
                Cambiar mis respuestas
              </button>
            </>
          )}
        </span>
        <span>
          Modelo{' '}
          <a href="https://sketchfab.com/3d-models/heart-764e3bbc71664221bb123eef5c47fee8">
            Heart de rbproduction160
          </a>
          &nbsp;· <a href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0</a>&nbsp;· Texturas optimizadas, corte, anatomía interna y animación adaptados
        </span>
      </footer>
    </>
  )
}
