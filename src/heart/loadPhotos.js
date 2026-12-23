import url from './giro.webp?url'
let sheet, pending
// La hoja de fotos ya descargada, para cambiar el modelo por ella sin parpadeo.
export const loadedPhotos = () => sheet ?? null
// Si se corta la descarga, la próxima visita vuelve a pedirla.
export function loadPhotos() {
  if (!pending) {
    const image = new Image()
    image.src = url
    pending = image.decode().then(() => (sheet = image))
    pending.catch(() => (pending = undefined))
  }
  return pending
}
