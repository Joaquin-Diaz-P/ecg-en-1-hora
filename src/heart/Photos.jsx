import { useEffect, useRef, useState } from 'react'
import { loadPhotos, loadedPhotos } from './loadPhotos'
import { beat, follow, photos } from './tour'
const { count, columns, width, height } = photos

// El corazón de la portada para equipos sin tarjeta gráfica: en vez de calcular el modelo en
// cada cuadro muestra la foto que corresponde. Mientras llegan queda la imagen fija.
export default function Photos({ clock, turn }) {
  const canvas = useRef(null)
  const [sheet, setSheet] = useState(loadedPhotos)
  useEffect(() => {
    let wanted = true
    loadPhotos().then(
      (image) => wanted && setSheet(image),
      () => {},
    )
    return () => {
      wanted = false
    }
  }, [])
  useEffect(() => {
    if (!sheet) return
    const pen = canvas.current.getContext('2d')
    let seen = turn.now
    let id, last, shown
    function draw() {
      const i = Math.round(seen * count) % count
      if (i === shown) return
      shown = i
      pen.clearRect(0, 0, width, height)
      const x = (i % columns) * width
      const y = Math.floor(i / columns) * height
      pen.drawImage(sheet, x, y, width, height, 0, 0, width, height)
    }
    function step(now) {
      seen = follow(seen, turn.now, (now - last) / 1000)
      last = now
      draw()
      id = seen === turn.now ? 0 : requestAnimationFrame(step)
    }
    draw()
    const stop = turn.subscribe(() => {
      if (id) return
      last = performance.now()
      id = requestAnimationFrame(step)
    })
    return () => {
      stop()
      cancelAnimationFrame(id)
    }
  }, [sheet, turn])
  // Al contraerse, el corazón se achica un poco.
  useEffect(() => {
    if (!sheet) return
    const { style } = canvas.current
    return clock.subscribe(() => {
      style.transform = 'scale(' + (1 - 0.03 * beat(clock.now)).toFixed(4) + ')'
    })
  }, [sheet, clock])
  return sheet ? (
    <canvas ref={canvas} width={width} height={height} role="img" aria-label="Corazón" />
  ) : (
    <img src="heart.webp" alt="Vista anterior del corazón" />
  )
}
