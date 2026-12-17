export const minRate = 20
export const maxRate = 180
export const stops = [2, 3, 4, 5, 6, 10, 15].map((boxes) => ({ boxes, rate: 300 / boxes }))
export function regularStrip(rate) {
  const rr = 60 / rate
  const duration = 3.2
  const first = duration / 2 - rr / 2
  const times = [first, first + rr]
  while (times[0] - rr >= 0.06) times.unshift(times[0] - rr)
  while (times.at(-1) + rr <= duration - 0.06) times.push(times.at(-1) + rr)
  return { duration, times, rr, middle: times.indexOf(first) }
}

export function irregularStrip(seed, duration) {
  const intervals = [0.57, 0.94, 0.68, 1.13, 0.74, 0.6, 0.97, 0.62, 0.89, 1.16, 0.58, 0.86, 0.66]
  const times = [0.32]
  for (let i = seed; ; i++) {
    const next = times.at(-1) + intervals[i % intervals.length]
    if (next > duration - 0.1) break
    times.push(next)
  }
  return { times, duration }
}
