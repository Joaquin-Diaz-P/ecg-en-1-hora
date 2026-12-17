import { leadPath } from './leads.js'

// Una unidad vertical son 0,01 mV. La misma escala se mantiene en todas las vistas.
export function territoryTrace(lead, mirror = false) {
  const normal = leadPath(lead)
  const level = {
    V1: 15,
    V2: 28,
    V3: 30,
    V4: 21,
    V5: 16,
    V6: 12,
    V7: 11,
    V8: 9,
    V9: 7,
    V3R: 12,
    V4R: 16,
    aVL: 14,
    DI: 12,
    DII: 16,
    DIII: 24,
    aVF: 19,
  }[lead]
  let elevated = leadPath(lead, level)
  if (mirror) {
    const [r, s, depth, t] = { V1: [56, 41, 13, 23], V2: [86, 45, 21, 36], V3: [98, 34, 16, 33] }[lead]
    elevated =
      normal.slice(0, normal.indexOf('H220') + 4) +
      ` L247 ${-r} 276 ${s} 310 ${depth} H400 C442 ${depth} 466 ${-t} 511 ${-t} S568 0 610 0 H800`
  }
  const baseline = { V1: 90, V2: 100, V3: 110, V3R: 92, V4R: 92 }[lead] ?? 134
  return { normal, elevated, baseline, level: mirror ? -1 : level }
}
