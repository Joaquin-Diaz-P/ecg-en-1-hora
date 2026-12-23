import { useRef } from 'react'

// Arrastre horizontal sobre un trazado. En pantallas táctiles un gesto vertical sigue
// desplazando la página, así que el cursor espera un toque o un movimiento lateral.
export default function useScrub(pick) {
  const touch = useRef(null)
  return {
    onPointerDown(e) {
      if (e.button || !e.isPrimary) return
      e.currentTarget.setPointerCapture(e.pointerId)
      touch.current = e.pointerType === 'touch' ? e.clientX : null
      if (touch.current === null) pick(e)
    },
    onPointerMove(e) {
      if (!e.isPrimary || !e.currentTarget.hasPointerCapture(e.pointerId)) return
      if (touch.current !== null && Math.abs(e.clientX - touch.current) < 6) return
      touch.current = null
      pick(e)
    },
    onPointerUp(e) {
      if (!e.isPrimary) return
      if (touch.current !== null) pick(e)
      touch.current = null
    },
    onPointerCancel(e) {
      if (e.isPrimary) touch.current = null
    },
  }
}
