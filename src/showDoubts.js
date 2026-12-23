// En el recorrido de la portada las dudas están fijas en la pantalla y aparecen de a una:
// .tour-stop marca hasta dónde bajar para verlas todas.
function stop() {
  const pinned = getComputedStyle(document.querySelector('.doubts')).position === 'sticky'
  return pinned ? document.querySelector('.tour-stop') : null
}
export function showDoubts() {
  const head = document.querySelector('#dudas')
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const target = stop() ?? head
  target.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' })
  head.focus({ preventScroll: true })
}
// Con el teclado se puede llegar a una duda que todavía no aparece.
export function revealDoubt({ target }) {
  if (!target.classList.contains('seen')) stop()?.scrollIntoView()
}
