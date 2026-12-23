import { useLayoutEffect, useState } from 'react'
import { Heart as Pulse, Play, Pause } from 'lucide-react'
import Doubts from '../Doubts'
import Heart from './Heart'
import useCycle, { createClock, useCalm, useClock } from './useCycle'
import { beat, ease } from './tour'
import { stripPath } from '../signal'
const path = stripPath([0.48, 1.28, 2.08], 2.56, 860, 110, 78)
const swell = (t) => (1 + 0.17 * beat(t)).toFixed(3)
function Beat({ clock }) {
  return (
    <Pulse
      size={17}
      fill="currentColor"
      style={{ transform: 'scale(' + useClock(clock, swell) + ')' }}
    />
  )
}

// Cuánto se ha bajado por la portada. El modelo lee turn para girar y las dudas leen shown para
// aparecer. El estilo recibe el alto del texto en --intro y cuánto ha salido en --out, para llevar
// el corazón al centro. En pantallas verticales después sube, según --up, y se reduce a --to
// para caber en el espacio que dejan las dudas, --space.
function useTour(stage, active, pieces) {
  const [turn] = useState(() => createClock(0))
  const [shown] = useState(() => createClock(0))
  useLayoutEffect(() => {
    if (!active) return
    const box = stage.current
    const hero = box.closest('.hero')
    const [intro, , mark] = box.parentElement.children
    const doubts = hero.lastElementChild
    const model = box.querySelector('.hero-model')
    const title = doubts.querySelector('h2').parentElement
    let text, rise, stop, last
    function follow() {
      const y = Math.min(stop, Math.max(0, window.scrollY))
      if (y === last) return
      last = y
      box.style.setProperty('--out', ease(y / text).toFixed(4))
      box.style.setProperty('--up', rise ? ease((y - text) / rise).toFixed(4) : 0)
      const part = (y - text - rise) / (stop - text - rise)
      const count = part < 0 ? 0 : Math.min(pieces, 1 + Math.floor(part * pieces))
      if (count !== shown.now) shown.set(count)
      turn.set(y / stop)
    }
    // Lo que depende del tamaño se mide aparte: al bajar solo se lee la posición de la página.
    function measure() {
      const style = getComputedStyle(box)
      const read = (name) => parseFloat(style.getPropertyValue(name))
      const top = (part) => part.getBoundingClientRect().top
      const { bottom } = intro.lastElementChild.getBoundingClientRect()
      hero.style.setProperty('--intro', Math.round(bottom - top(hero)) + 'px')
      hero.classList.add('around')
      const space = title.offsetTop
      hero.classList.toggle('around', space >= (read('--rise') ? 120 : 8))
      box.style.setProperty('--space', space + 'px')
      box.style.setProperty('--to', Math.min(1, space / model.offsetHeight).toFixed(4))
      rise = read('--rise')
      const bar = read('top')
      text = window.scrollY + bottom - bar
      stop = window.scrollY + top(mark) - bar
      last = undefined
      follow()
    }
    const sizes = new ResizeObserver(measure)
    for (const part of [hero, ...intro.children, title]) sizes.observe(part)
    measure()
    window.addEventListener('scroll', follow, { passive: true })
    return () => {
      sizes.disconnect()
      window.removeEventListener('scroll', follow)
      hero.classList.remove('around')
      hero.removeAttribute('style')
      box.removeAttribute('style')
      turn.set(0)
      shown.set(0)
    }
  }, [stage, active, pieces, turn, shown])
  return { turn, shown }
}

// Al bajar, el texto sale con la página y el corazón se queda, pasa al centro y da una vuelta.
// Mientras gira aparecen las dudas. Con movimiento reducido la portada es compacta, el corazón
// se gira a mano y las dudas van en su propia sección.
export default function Hero({ children, doubts }) {
  const { clock, view, playing, toggle } = useCycle(undefined, { autoplay: true })
  const tour = !useCalm()
  const { turn, shown } = useTour(view, tour, doubts.length + 1)
  return (
    <>
      <section className={tour ? 'hero tour' : 'hero'}>
        <div className="wrap hero-row">
          {children}
          <div className="hero-heart" ref={view}>
            {tour && <div className="hero-paper" />}
            <div className="hero-model">
              <div className="orbit" />
              <svg className="hero-ecg" viewBox="0 0 860 220" aria-hidden="true">
                <path d={path} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
              </svg>
              <Heart key={tour} clock={clock} turn={tour ? turn : undefined} />
              <button
                className="heart-rate"
                onClick={toggle}
                aria-label={(playing ? 'Pausar latido' : 'Reproducir latido') + ' · 75 lpm'}
              >
                <Beat clock={clock} />
                <strong>75</strong> lpm {playing ? <Pause size={14} /> : <Play size={14} />}
              </button>
            </div>
          </div>
          {tour && <div className="tour-stop" />}
        </div>
        {tour && <Doubts items={doubts} shown={shown} />}
      </section>
      {!tour && <Doubts items={doubts} />}
    </>
  )
}
