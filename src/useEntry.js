import { useState } from 'react'

// Estado guardado en la entrada del historial: al volver con Atrás la lección sigue
// en el mismo paso.
export default function useEntry(key, initial) {
  const [value, setValue] = useState(() => history.state?.[key] ?? initial)
  function change(next) {
    setValue(next)
    history.replaceState({ ...history.state, [key]: next }, '')
  }
  return [value, change]
}
