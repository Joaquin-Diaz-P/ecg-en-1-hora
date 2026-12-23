import { useEffect } from 'react'

// Vista ampliada: el resto de la página queda inerte y Escape la cierra.
export default function useOverlay(ref, open, close) {
  useEffect(() => {
    if (!open) return
    const covered = []
    for (let node = ref.current; node !== document.body; node = node.parentElement)
      for (const sibling of node.parentElement.children)
        if (sibling !== node && !sibling.inert) {
          sibling.setAttribute('inert', '')
          covered.push(sibling)
        }
    const onKey = (e) => {
      if (e.key === 'Escape') close()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      for (const node of covered) node.removeAttribute('inert')
    }
  }, [ref, open, close])
}
