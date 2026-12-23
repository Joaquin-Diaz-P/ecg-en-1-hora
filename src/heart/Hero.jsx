import { useEffect, useState } from 'react'
import { Heart as Pulse, Play, Pause } from 'lucide-react'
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

// Cuánto se ha bajado por la portada. El modelo lo lee para girar. El estilo recibe el alto del
// texto en --intro y cuánto ha salido en --out, para llevar el corazón hasta el centro.
function useTour(stage, active) {
  const [turn] = useState(() => createClock(0))
  useEffect(() => {
    if (!active) return
    const box = stage.current
    const hero = box.closest('.hero')
    const intro = box.previousElementSibling
    function follow() {
      const { bottom } = hero.getBoundingClientRect()
      const end = window.scrollY + bottom
      const y = Math.min(end, Math.max(0, window.scrollY))
      const progress = y / (end - box.offsetHeight - parseFloat(getComputedStyle(box).top))
      box.style.setProperty('--out', ease(y / intro.offsetHeight).toFixed(4))
      // Fuera de la vista el avance se queda quieto y el modelo no se vuelve a dibujar.
      if (progress !== turn.now) turn.set(progress)
    }
    const sizes = new ResizeObserver(() => {
      box.style.setProperty('--intro', intro.offsetHeight + 'px')
      follow()
    })
    sizes.observe(hero)
    sizes.observe(intro)
    window.addEventListener('scroll', follow, { passive: true })
    return () => {
      sizes.disconnect()
      window.removeEventListener('scroll', follow)
      box.style.removeProperty('--intro')
      box.style.removeProperty('--out')
      turn.set(0)
    }
  }, [stage, active, turn])
  return turn
}

// Al bajar, el texto sale con la página y el corazón se queda, pasa al centro y da una vuelta.
// Con movimiento reducido la portada es compacta y el corazón se gira a mano.
export default function Hero({ children }) {
  const { clock, view, playing, toggle } = useCycle(undefined, { autoplay: true })
  const tour = !useCalm()
  const turn = useTour(view, tour)
  return (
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
      </div>
    </section>
  )
}
