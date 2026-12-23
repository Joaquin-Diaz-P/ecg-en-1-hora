import { Heart as Pulse, Play, Pause } from 'lucide-react'
import Heart from './Heart'
import useCycle, { useClock } from './useCycle'
import { stripPath } from '../signal'
const path = stripPath([0.48, 1.28, 2.08], 2.56, 860, 110, 78)
const beat = (t) => (1 + 0.17 * Math.exp(-(((t - 0.33) / 0.075) ** 2))).toFixed(3)
function Beat({ clock }) {
  return (
    <Pulse
      size={17}
      fill="currentColor"
      style={{ transform: 'scale(' + useClock(clock, beat) + ')' }}
    />
  )
}
export default function HeroHeart() {
  const { clock, view, playing, toggle } = useCycle(undefined, { autoplay: true })
  return (
    <div className="hero-heart" ref={view}>
      <div className="orbit" />
      <svg className="hero-ecg" viewBox="0 0 860 220" aria-hidden="true">
        <path d={path} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
      </svg>
      <Heart clock={clock} />
      <button
        className="heart-rate"
        onClick={toggle}
        aria-label={(playing ? 'Pausar latido' : 'Reproducir latido') + ' · 75 lpm'}
      >
        <Beat clock={clock} />
        <strong>75</strong> lpm {playing ? <Pause size={14} /> : <Play size={14} />}
      </button>
    </div>
  )
}
