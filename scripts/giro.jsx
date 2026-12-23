// Escena que fotografía giro.mjs: el mismo modelo, luces y cámara de la portada, en reposo.
import { createRoot } from 'react-dom/client'
import Scene from '../src/heart/Scene'
import { createClock } from '../src/heart/useCycle'
import { photos } from '../src/heart/tour'
const { count, columns, width, height } = photos
const turn = createClock(0)
const sheet = document.createElement('canvas')
sheet.width = columns * width
sheet.height = Math.ceil(count / columns) * height
window.giro = {
  count,
  look: (i) => turn.set(i / count),
  async keep(i, png) {
    const image = new Image()
    image.src = 'data:image/png;base64,' + png
    await image.decode()
    const pen = sheet.getContext('2d')
    pen.imageSmoothingQuality = 'high'
    pen.drawImage(image, (i % columns) * width, Math.floor(i / columns) * height, width, height)
  },
  save: (quality) => sheet.toDataURL('image/webp', quality).split(',')[1],
}
createRoot(document.getElementById('root')).render(
  <Scene
    clock={createClock(0.75)}
    turn={turn}
    ready={() => (window.giro.ready = true)}
    fail={() => {}}
  />,
)
