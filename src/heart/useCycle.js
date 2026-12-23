import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { advanceGuide } from './guidance'
import { cycle } from '../signal'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const watchCalm = (read) => {
  calm.addEventListener('change', read)
  return () => calm.removeEventListener('change', read)
}
export const useCalm = () => useSyncExternalStore(watchCalm, () => calm.matches)

// El instante vive fuera del estado de React. El modelo 3D y el cursor lo leen en
// cada cuadro y cada texto se actualiza solo cuando cambia lo que muestra.
export function createClock(now) {
  const readers = new Set()
  return {
    get now() {
      return now
    },
    set(t) {
      now = t
      for (const read of readers) read()
    },
    subscribe(read) {
      readers.add(read)
      return () => readers.delete(read)
    },
  }
}
export function useClock(clock, read = (t) => t) {
  return useSyncExternalStore(clock.subscribe, () => read(clock.now))
}

// length permite reutilizar el reloj en ritmos de varios segundos. view se asigna al
// elemento que contiene la simulación, para no animar lo que no se ve.
export default function useCycle(
  initial = 0.26,
  { length = cycle, autoplay = false, pace = 1, identity } = {},
) {
  const [clock, setClock] = useState(() => createClock(initial))
  const [playing, setPlaying] = useState(autoplay && !calm.matches)
  const [repeat, setRepeat] = useState(null)
  const [speed, setSpeed] = useState(pace)
  const [previous, setPrevious] = useState(identity)
  const view = useRef(null)
  if (identity !== previous) {
    setPrevious(identity)
    setSpeed(pace)
    setClock(createClock(initial))
  }
  useEffect(() => {
    const stop = () => calm.matches && setPlaying(false)
    calm.addEventListener('change', stop)
    return () => calm.removeEventListener('change', stop)
  }, [])
  useEffect(() => {
    if (!playing) return
    let last, id
    function tick(now) {
      id = requestAnimationFrame(tick)
      const delta = (now - last) / 1000
      // Hasta 60 cuadros por segundo. Detrás de una vista ampliada la simulación espera.
      if (delta < 0.012 || view.current.closest('[inert]')) return
      last = now
      const step = Math.min(delta, 0.08),
        t = clock.now
      // En repetición cada tramo dura dos segundos, incluso el septal.
      if (repeat) {
        const [from, to] = repeat
        clock.set(from + ((t - from + (step * (to - from)) / 2) % (to - from)))
      } else clock.set(speed === 'guide' ? advanceGuide(t, step) : (t + step * speed) % length)
    }
    const observer = new IntersectionObserver((entries) => {
      cancelAnimationFrame(id)
      if (!entries.at(-1).isIntersecting) return
      last = performance.now()
      id = requestAnimationFrame(tick)
    })
    observer.observe(view.current)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(id)
    }
  }, [playing, speed, length, repeat, clock])
  return {
    clock,
    view,
    playing,
    repeat,
    loop(stage) {
      setRepeat(stage)
      if (stage) {
        clock.set(stage[0])
        setPlaying(true)
      }
    },
    toggle: () => setPlaying((p) => !p),
    speed,
    setSpeed,
    seek: (t) => {
      setRepeat(null)
      setPlaying(false)
      clock.set(t)
    },
  }
}
