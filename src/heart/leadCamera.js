import { axisAngles, chest, frontal } from '../guide/leads.js'
// Orientaciones didácticas en el plano frontal y alrededor del tórax.
export function direction(lead) {
  if (lead === 'wall0') return [0.12, -0.14, 1]
  if (lead === 'wall1') return [0, -1, -0.25]
  if (lead === 'wall2') return [1, -0.22, 0.18]
  if (lead === 'wall3') return [0.27, -0.24, -1]
  if (lead === 'wall4') return [-1, -0.24, 0.47]
  if (lead === 'wall5') return [0.02, -0.15, 1]
  if (lead === 'wall6') return [0.52, -0.22, 1]
  if (lead === 'wall7') return [1, 0, 0.57]
  if (frontal.includes(lead)) {
    const a = (axisAngles[lead] * Math.PI) / 180
    return [Math.cos(a), -Math.sin(a), 0]
  }
  const i = chest.indexOf(lead)
  const a = ([-46, -17, 12, 41, 68, 92][i] * Math.PI) / 180
  return [Math.sin(a), [0.12, 0.12, 0, -0.12, -0.12, -0.12][i], Math.cos(a)]
}

export function recenter(controls) {
  if (!controls) return
  cancelAnimationFrame(controls.flight)
  controls.reset()
}

export function orient(controls, lead) {
  if (!controls) return
  const p = controls.object.position
  const target = lead === 'frontal' ? [0, 0, 1] : lead === 'chest' ? [0, 1, 0.26] : direction(lead)
  const goal = p.clone().set(...target)
  if (Math.abs(goal.y) === 1 && goal.z === 0) goal.z = 0.015
  goal.normalize()
  const start = p.clone().normalize()
  const radius = p.length()
  const delta = start.clone().cross(goal)
  if (delta.length() < 0.0001) delta.set(0, 1, 0)
  delta.normalize()
  const angle = start.angleTo(goal)
  const from = performance.now()
  cancelAnimationFrame(controls.flight)
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    p.copy(goal).multiplyScalar(radius)
    controls.update()
    return
  }
  const render = (now) => {
    const t = Math.min(1, Math.max(0, (now - from) / 480))
    p.copy(start)
      .applyAxisAngle(delta, angle * (t * t * (3 - 2 * t)))
      .multiplyScalar(radius)
    controls.update()
    if (t < 1) controls.flight = requestAnimationFrame(render)
  }
  controls.flight = requestAnimationFrame(render)
}
