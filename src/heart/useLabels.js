import { useSyncExternalStore } from 'react'
const key = 'ecg.etiquetas'
let enabled = true
try {
  enabled = localStorage.getItem(key) !== 'off'
} catch {
  /* almacenamiento opcional */
}
const listeners = new Set()
function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
function toggle() {
  enabled = !enabled
  try {
    localStorage.setItem(key, enabled ? 'on' : 'off')
  } catch {
    /* solo en memoria */
  }
  listeners.forEach((fn) => fn())
}
export default function useLabels() {
  return [useSyncExternalStore(subscribe, () => enabled), toggle]
}
