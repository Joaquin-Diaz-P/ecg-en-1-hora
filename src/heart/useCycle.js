import { useEffect, useState } from 'react'
import { advanceGuide } from './guidance'
import { cycle } from '../signal'

// length permite reutilizar el reloj en ritmos de varios segundos.
export default function useCycle(
  initial,
  length = cycle,
  autoplay = initial == null,
  pace = 1,
  identity,
) {
  const [time, setTime] = useState(initial ?? 0.26)
  const [playing, setPlaying] = useState(
    () => autoplay && !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [repeat, setRepeat] = useState(null)
  const [speed, setSpeed] = useState(pace)
  const [previous, setPrevious] = useState(identity)
  if (identity !== previous) {
    setPrevious(identity)
    setSpeed(pace)
    setTime(initial ?? 0.26)
  }
  useEffect(() => {
    if (!playing) return
    let start = performance.now(),
      id
    function tick(now) {
      const delta = (now - start) / 1000
      if (delta >= 0.016) {
        if (!document.hidden)
          setTime((t) => {
            // En repetición cada tramo dura dos segundos, incluso el septal.
            const step = Math.min(delta, 0.08)
            if (repeat) {
              const [from, to] = repeat
              return from + ((t - from + (step * (to - from)) / 2) % (to - from))
            }
            if (speed === 'guide') return advanceGuide(t, step)
            return (t + step * speed) % length
          })
        start = now
      }
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [playing, speed, length, repeat])
  return {
    time,
    playing,
    repeat,
    loop(stage) {
      setRepeat(stage)
      if (stage) {
        setTime(stage[0])
        setPlaying(true)
      }
    },
    toggle: () => setPlaying((p) => !p),
    speed,
    setSpeed,
    seek: (t) => {
      setRepeat(null)
      setPlaying(false)
      setTime(t)
    },
  }
}
