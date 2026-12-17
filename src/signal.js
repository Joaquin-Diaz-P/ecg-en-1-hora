// Tiempo en segundos, voltaje en mV. Puntos de control de un trazado didáctico.
export const cycle = 0.8
export const peak = 0.26
export const phases = [
  ['P', 0.06, 0.15],
  ['PR', 0.15, 0.22],
  ['QRS', 0.22, 0.31],
  ['ST', 0.31, 0.4],
  ['T', 0.4, 0.61],
]

export function beatPath(x, baseline, unit, gain, scale = 1) {
  const point = (dt, mv) => [(x + dt * unit).toFixed(2), (baseline - mv * gain).toFixed(2)].join(',')
  const q = (a, b, c, d) => 'Q' + point(a, b) + ' ' + point(c, d)
  const line = (a, b) => 'L' + point(a, b)
  const p = scale
  return (
    line(-0.2 * p, 0) +
    q(-0.187 * p, 0, -0.173 * p, 0.085) +
    q(-0.155 * p, 0.2, -0.134 * p, 0.085) +
    q(-0.12 * p, 0, -0.11 * p, 0) +
    line(-0.04, 0) +
    line(-0.023, -0.09) +
    line(0, 1.05) +
    line(0.026, -0.24) +
    line(0.05, 0) +
    line(0.14 * p, 0) +
    q(0.18 * p, 0.006, 0.218 * p, 0.16) +
    q(0.26 * p, 0.34, 0.3 * p, 0.11) +
    q(0.32 * p, 0, 0.35 * p, 0)
  )
}

export function stripPath(times, duration, width, baseline, gain, scale = 1) {
  const unit = width / duration
  return (
    'M0,' +
    baseline +
    times.map((t) => beatPath(t * unit, baseline, unit, gain, scale)).join('') +
    'L' +
    width +
    ',' +
    baseline
  )
}
