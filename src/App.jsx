import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Box,
  ChevronRight,
  Menu,
  X,
  GraduationCap,
  BookOpen,
  Gauge,
  MousePointerClick,
  Rotate3D,
  ListFilter,
  Columns2,
  Maximize2,
  CircleDot,
  History,
} from 'lucide-react'
import { trackAnalyticsEvent, trackSectionView } from './analytics'
import Reading from './guide/Reading'
import WaveExplorer from './guide/WaveExplorer'
import Analysis from './guide/Analysis'
import Ischemia from './guide/Ischemia'
import Arrhythmias from './guide/Arrhythmias'
import Frequency from './frequency/Frequency'
import HeartLab from './heart/HeartLab'
import HeroHeart from './heart/HeroHeart'
import TopicArt from './TopicArt'

const topics = [
  ['como-leer', 'Cómo leer un ECG', 'Lectura sistemática'],
  ['analisis-inicial', 'Análisis inicial', 'Ritmo, frecuencia y eje'],
  ['por-partes', 'Onda por partes', 'Ondas e intervalos'],
  ['cardiopatia-isquemica', 'Cardiopatía isquémica', 'Isquemia, lesión y necrosis'],
  ['arritmias', 'Arritmias', 'Origen y regularidad'],
]
// Página de inicio: qué hay en cada sección y consejos para usar la guía.
const sections = [
  ['como-leer', 'Cómo leer un ECG', 'El orden para revisar un ECG de 12 derivaciones, paso a paso sobre un ejemplo.'],
  ['analisis-inicial', 'Análisis inicial', 'Ritmo regular o irregular, cálculo de la frecuencia y eje eléctrico con un vector que puedes girar.'],
  ['por-partes', 'Onda por partes', 'Cada onda, segmento e intervalo en un trazado que puedes tocar, con formas alteradas para comparar.'],
  ['cardiopatia-isquemica', 'Cardiopatía isquémica', 'Isquemia, lesión y necrosis, la evolución del infarto y la pared que representa cada derivación.'],
  ['arritmias', 'Arritmias', 'Cada arritmia con el corazón abierto y animado, un ECG sincronizado y el trazado real.'],
  ['corazon', 'Corazón 3D', 'El ciclo cardíaco en un modelo 3D y cómo lo mira cada derivación.'],
]
const tips = [
  [<Gauge size={20} />, 'Baja la velocidad', 'Si una animación va muy rápida, elige 0,35×, 0,25× o 0,1× junto al botón de reproducir. Las arritmias parten en 0,5× o 0,1× según el ritmo.'],
  [<MousePointerClick size={20} />, 'Detén un instante', 'Toca o arrastra el ECG para congelar ese momento y ver qué ocurre en el corazón.'],
  [<Rotate3D size={20} />, 'Gira el corazón', 'Arrastra el modelo 3D. En Arritmias está abierto por la mitad para ver el sistema de conducción.'],
  [<ListFilter size={20} />, 'Búsqueda guiada', 'En Arritmias, responde frecuencia, ritmo y QRS para acotar la lista.'],
  [<Columns2 size={20} />, 'Compara', 'El botón Comparar muestra dos arritmias lado a lado.'],
  [<Maximize2 size={20} />, 'Amplía', 'Los ECG representativos se abren en grande con el ícono de ampliar.'],
  [<CircleDot size={20} />, 'Apuntes', 'En Onda por partes, el punto rojo marca las partes con apuntes de la ayudantía.'],
  [<History size={20} />, 'Retoma', 'La guía recuerda la última sección visitada y te ofrece continuar.'],
]
const sequence = [...topics]
sequence.splice(2, 0, ['frecuencia', 'Frecuencia cardíaca'], ['eje', 'Eje eléctrico'])
const titles = Object.fromEntries([['inicio', 'Inicio'], ...sequence, ['corazon', 'Corazón 3D']])
const current = () =>
  Object.hasOwn(titles, location.hash.slice(1).split('/')[0])
    ? location.hash.slice(1).split('/')[0]
    : 'inicio'
const progressKey = 'ecg.ultima-seccion'
function savedPage() {
  try {
    const key = localStorage.getItem(progressKey)
    if (Object.hasOwn(titles, key)) return key
  } catch {
    /* La navegación funciona también sin almacenamiento. */
  }
}

function Header({ page }) {
  const panel = useRef(null)
  const section = ['frecuencia', 'eje'].includes(page) ? 'analisis-inicial' : page
  const active = (id) => (page === id ? 'page' : undefined)
  return (
    <header className="site-header">
      <div className="wrap head-row">
        <a href="#inicio" className="brand" aria-label="ECG en 1 hora · Inicio">
          <img src="mark.svg" width="38" height="38" alt="" />
          ECG en 1 hora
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
                    <a href="#analisis-inicial">Ritmo</a>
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
  const [last] = useState(savedPage)
  const resume = last && last !== 'corazon'
  return (
    <>
      <section className="hero">
        <div className="wrap hero-row">
          <div className="intro">
            <p className="kicker">
              <BookOpen size={17} /> Guía interactiva
            </p>
            <h1>
              Aprende ECG
              <br />
              <em>en una hora</em>
            </h1>
            <p className="lead">
              Aprende a interpretar un electrocardiograma paso a paso, desde el ritmo hasta las
              arritmias.
            </p>
            <div className="actions">
              <a className="primary" href={'#' + (resume ? last : 'como-leer')}>
                {resume ? 'Continuar' : 'Empezar la guía'}
                <ArrowRight size={19} />
              </a>
              <a className="outline" href="#corazon">
                <Box size={19} />
                {last === 'corazon' ? 'Retomar en 3D' : 'Explorar en 3D'}
              </a>
            </div>
            {resume && (
              <a className="resume" href={'#' + last}>
                Retomar en {titles[last]} <ChevronRight size={14} />
              </a>
            )}
          </div>
          <HeroHeart />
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
        <div className="help-grid">
          <div className="sheet help-sections">
            <p className="kicker">Qué hay en cada sección</p>
            {sections.map(([id, title, text]) => (
              <a key={id} href={'#' + id}>
                <strong>{title}</strong>
                <span>{text}</span>
              </a>
            ))}
          </div>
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
        </div>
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
  const previous = useRef(null)
  useEffect(() => {
    const update = () => setPage(current())
    window.addEventListener('hashchange', update)
    trackAnalyticsEvent('study_session_start')
    const timers = [30, 120, 300].map((seconds) =>
      setTimeout(
        () =>
          trackAnalyticsEvent('study_milestone', {
            study_seconds: seconds,
            milestone_label: seconds + 's',
          }),
        seconds * 1000,
      ),
    )
    return () => {
      window.removeEventListener('hashchange', update)
      timers.forEach(clearTimeout)
    }
  }, [])
  useEffect(() => {
    if (previous.current === page) return
    document.title = titles[page] + ' · ECG en 1 hora'
    window.scrollTo(0, 0)
    if (previous.current) document.querySelector('main').focus({ preventScroll: true })
    trackSectionView(page, titles[page], !!previous.current)
    previous.current = page
    if (page !== 'inicio') {
      try {
        localStorage.setItem(progressKey, page)
      } catch {
        /* opcional */
      }
    }
  }, [page])
  return (
    <>
      <a className="skip-main" href="#contenido" onClick={e=>{e.preventDefault();document.querySelector('main').focus()}}>Saltar al contenido</a>
      <Header page={page} />
      <main id="contenido" tabIndex="-1" key={page}>
        {page === 'inicio' ? <Home /> : page === 'corazon' ? <HeartLab /> : <Lesson page={page} />}
      </main>
      <footer className="wrap page-footer">
        <span>ECG en 1 hora · Joaquín Díaz P.<br/>Material docente. Las simulaciones son esquemáticas y no sustituyen una evaluación clínica.</span>
        <span>
          Modelo{' '}
          <a href="https://sketchfab.com/3d-models/heart-764e3bbc71664221bb123eef5c47fee8">
            Heart de rbproduction160
          </a>{' '}
          · <a href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0</a> · Texturas optimizadas, corte, anatomía interna y animación adaptados
        </span>
      </footer>
    </>
  )
}
