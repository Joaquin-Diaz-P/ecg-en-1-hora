// Lleva el foco a lo que aparece en el próximo dibujo y lo deja a la vista bajo la cabecera.
export default function focusNext(selector) {
  requestAnimationFrame(() => {
    const target = document.querySelector(selector)
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'nearest' })
  })
}
