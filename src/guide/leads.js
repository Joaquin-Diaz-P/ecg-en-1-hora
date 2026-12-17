export const axisAngles = { DI: 0, DII: 60, DIII: 120, aVR: -150, aVL: -30, aVF: 90 }
export const frontal = Object.keys(axisAngles)
export const chest = ['V1', 'V2', 'V3', 'V4', 'V5', 'V6']
export const projection = (lead, angle) => Math.cos(((angle - axisAngles[lead]) * Math.PI) / 180)

// Plantillas esquemáticas. Las derivaciones frontales se calculan a partir de DI y DII.
const di = [0.1, -0.06, 0.72, -0.08, 0.21],
  dii = [0.14, -0.08, 1.08, -0.14, 0.27]
const shapes = {
  // Derivaciones suplementarias de los ejemplos de localización.
  V7: [0.06, -0.04, 0.72, -0.06, 0.18],
  V8: [0.05, -0.025, 0.56, -0.05, 0.16],
  V9: [0.04, -0.02, 0.41, -0.04, 0.12],
  V3R: [0.07, 0, 0.23, -0.67, -0.06],
  V4R: [0.06, 0, 0.18, -0.44, -0.07],
  DI: di,
  DII: dii,
  DIII: dii.map((n, i) => n - di[i]),
  aVR: di.map((n, i) => -(n + dii[i]) / 2),
  aVL: di.map((n, i) => n - dii[i] / 2),
  aVF: dii.map((n, i) => n - di[i] / 2),
  V1: [0.05, 0, 0.22, -0.88, -0.12],
  V2: [0.07, 0, 0.43, -1.05, 0.28],
  V3: [0.1, 0, 0.86, -0.78, 0.36],
  V4: [0.12, -0.03, 1.19, -0.38, 0.38],
  V5: [0.11, -0.07, 1.34, -0.21, 0.31],
  V6: [0.09, -0.06, 1.03, -0.1, 0.22],
}
export function leadPath(lead, st = 0) {
  const [p, q, r, s, t] = shapes[lead]
  // En V1–V2 la r inicial coincide con la q septal de V6. La S dominante
  // coincide con la R lateral. Se conserva el mismo inicio y fin del QRS.
  const qrs = ['V1', 'V2', 'V3R', 'V4R'].includes(lead)
    ? ' L237 ' + -100 * r + ' 260 ' + -100 * s + ' 285 ' + -26 * s
    : ' L237 ' + -100 * q + ' 260 ' + -100 * r + ' 286 ' + -100 * s
  return (
    'M0 0H60 C85 0 80 ' +
    -100 * p +
    ' 105 ' +
    -100 * p +
    ' S130 0 150 0 H220' +
    qrs +
    ' 310 ' +
    -st +
    ' Q350 ' +
    -st +
    ' 400 ' +
    -st * 1.06 +
    ' C445 ' +
    -st * 1.14 +
    ' 465 ' +
    (-100 * t - Math.max(st, 0) * 0.6) +
    ' 505 ' +
    (-100 * t - Math.max(st, 0) * 0.6) +
    ' S565 0 610 0 H800'
  )
}
