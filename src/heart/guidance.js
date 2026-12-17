// Los límites pertenecen al ejemplo de 800 ms, no son criterios diagnósticos.
export const steps = [
  [0, 0.06, 0.055, 'Origen', 'Nodo sinusal'],
  [0.06, 0.15, 0.105, 'Aurículas', 'Nodo sinusal → ambas aurículas'],
  [0.15, 0.19, 0.17, 'Nodo AV', 'Conducción lenta en el nodo AV'],
  [0.19, 0.22, 0.214, 'His', 'Haz de His → ramas derecha e izquierda'],
  [0.22, 0.24, 0.237, 'Septo', 'Septo · de izquierda a derecha del paciente'],
  [0.24, 0.31, 0.26, 'Ventrículos', 'Purkinje → músculo ventricular'],
  [0.31, 0.4, 0.35, 'ST', 'Segmento ST'],
  [0.4, 0.61, 0.517, 'T', 'Repolarización ventricular'],
  [0.61, 0.8, 0.71, 'TP', 'Línea de base'],
]
export const stageAt = (t) => steps.find(([, end]) => t < end) ?? steps.at(-1)
// Duración en pantalla de cada etapa. La posición del cursor siempre es tiempo de ECG.
const durations = [0.9, 2.3, 1.45, 1.7, 1.65, 2.8, 0.85, 1.65, 0.7]
export function advanceGuide(t, delta) {
  const stage = stageAt(t)
  const next = t + (delta * (stage[1] - stage[0])) / durations[steps.indexOf(stage)]
  return Math.min(stage[1], next) % 0.8
}
export const elapsed = (t, start, d) => (((t - start) % d) + d) % d
const last = (arr, t, d) =>
  arr?.reduce((prev, p) => (!prev || elapsed(t, p.t, d) < elapsed(t, prev.t, d) ? p : prev), null)

// Cada movimiento comparte los tiempos del ECG. Un valor fuera de [0,1)
// apaga ese recorrido. No se dibuja una vía organizada durante fibrilación.
export function conduction(sim, time) {
  const d = sim?.duration ?? 0.8,
    t = time % d
  const a = last(sim?.atria, t, d),
    v = last(sim?.ventricles, t, d),
    b = last(sim?.blocked, t, d)
  const aa = elapsed(t, a?.t ?? 0.06, d),
    va = elapsed(t, v?.t ?? 0.22, d)
  const q = va / (v?.dur ?? 0.09),
    normal = !sim || v?.via === 'his' || v?.via === 'junction'
  const type = sim?.loop?.name
  const event = sim?.ventricles.find((e) => e.av && elapsed(t, e.av[0], d) < e.t - e.av[0])
  const from = event?.av[0] ?? 0.15,
    to = event?.t ?? 0.22
  const delay = sim && !event ? -1 : elapsed(t, from, d) / (to - from)
  const inAV = delay >= 0 && delay < 1
  const blocked = b && elapsed(t, b.t, d) < (b.quiet ? 0.075 : 0.32)
  const phase = {
    a: !sim || (a?.kind === 'sinus' && a.exit !== false) ? aa / (sim ? 0.1 : 0.09) : -1,
    retro: a?.kind === 'retro' && type === 'avnrt' ? aa / 0.08 : -1,
    his: inAV ? (delay - 0.57) / 0.21 : -1,
    branch: inAV ? (delay - 0.78) / 0.22 : -1,
    septum: normal ? q / 0.22222 : -1,
    v: normal ? (q - 0.22222) / 0.72 : -1,
    loop: sim?.loop ? elapsed(t, sim.loop.offset || 0, sim.loop.period) / sim.loop.period : -1,
    kent: type === 'orthodromic' ? (va - 0.04) / 0.08 : -1,
    return:
      type === 'orthodromic' ? (va - 0.12) / 0.13 : type === 'antidromic' ? (va - 0.17) / 0.12 : -1,
    reverseHis: type === 'antidromic' ? (va - 0.09) / 0.08 : -1,
  }
  if (type !== 'orthodromic')
    for (const beat of sim?.ventricles ?? []) {
      if (beat.via === 'kent' && elapsed(t, beat.t - 0.044, d) < 0.082)
        phase.kent = elapsed(t, beat.t - 0.044, d) / 0.082
    }
  if (type === 'flutter') phase.left = (phase.loop - 0.2) / 0.5
  const pending = sim?.blocked.find((e) => e.at === 'HIS' && elapsed(t, e.t - 0.045, d) < 0.045)
  if (pending) phase.his = elapsed(t, pending.t - 0.045, d) / 0.045
  if (a?.kind === 'ectopic') phase['focus' + (a.morphology ?? 0)] = aa / 0.1
  if (v?.via === 'focus') phase['vent' + v.from.join()] = q
  return { phase, a, v, b, normal, blocked, inAV, delay }
}
