import { profiles, template, mono, poly, anti, delta, flutterWave, fibrillation } from './contours.js'

// Simulación didáctica de arritmias sobre un bucle que se repite sin saltos.
// Tiempo en segundos y voltaje en mV de DII. Los puntos usan las coordenadas de
// public/arrhythmias/base-heart.jpg (520 × 780), recortado de los dibujos originales.

export const points = {
  SA: [80, 388],
  AV: [145, 432],
  HIS: [214, 418],
  SEPTUM: [282, 548],
  KENT: [462, 428],
  LA: [300, 375],
}

const sinus = (t, extra) => ({ t, kind: 'sinus', from: 'SA', amp: 0.17, ...extra })
const qtFor = (rr) => Math.min(0.44, Math.max(0.26, 0.4 * Math.sqrt(rr)))

// QRS que llega por el sistema de conducción después de una P.
function through(p, pr, extra = {}) {
  const t = p.t + pr
  return { t, kind: 'narrow', via: 'his', av: [p.t + 0.04, t - 0.03], ...extra }
}
function every(start, rr, end) {
  const list = []
  for (let t = start; t < end - 1e-6; t += rr) list.push(+t.toFixed(4))
  return list
}
function cumulative(start, gaps) {
  const list = [start]
  for (const gap of gaps.slice(0, -1)) list.push(+(list.at(-1) + gap).toFixed(4))
  return list
}

const definitions = {
  'taquicardia-sinusal': () => {
    const atria = every(0.2, 0.48, 4.8).map((t) => sinus(t, { amp: 0.12 }))
    return { duration: 4.8, atria, ventricles: atria.map((p) => through(p, 0.14)) }
  },
  'taquicardia-auricular-focal': () => {
    const from = points.LA
    const atria = every(0.2, 0.4, 4.8).map((t) => ({ t, kind: 'ectopic', from, amp: -0.095 }))
    return {
      duration: 4.8,
      atria,
      ventricles: atria.map((p) => through(p, 0.15)),
      labels: [['Foco auricular', from[0], from[1] - 34]],
    }
  },
  'taquicardia-auricular-multifocal': () => {
    const foci = [
      [92, 470, 0.16, 0.13],
      [230, 330, 0.07, 0.17],
      [370, 380, -0.07, 0.2],
    ]
    const gaps = [0.52, 0.44, 0.63, 0.47, 0.58, 0.42, 0.66, 0.5, 0.55, 0.45]
    const order = [0, 1, 2, 1, 0, 2, 2, 0, 1, 0]
    const atria = cumulative(0.15, gaps).map((t, i) => {
      const [x, y, amp] = foci[order[i]]
      return { t, kind: 'ectopic', from: [x, y], amp, morphology: order[i] }
    })
    return {
      duration: gaps.reduce((a, b) => a + b),
      atria,
      ventricles: atria.map((p, i) => through(p, foci[order[i]][3])),
      labels: foci.map(([x, y], i) => ['Foco ' + (i + 1), x, y - 30]),
    }
  },
  'flutter-auricular': (ratio) => ({
    ratio,
    duration: 4.8,
    atria: [],
    atrialMode: 'flutter',
    loop: { name: 'flutter', period: 0.2, offset: 0.11 },
    ventricles: every(0.27, 0.2 * ratio, 4.8).map((t) => ({
      t,
      kind: 'narrow',
      via: 'his',
      av: [t - 0.16, t - 0.03],
    })),
    blocked: every(0.11, 0.2, 4.8)
      .filter((_, i) => i % ratio !== 0)
      .map((t) => ({ t, at: 'AV', quiet: true })),
    labels: [
      ['AD · circuito', 135, 540],
      ['AI · activación pasiva', 345, 300],
    ],
  }),
  'fibrilacion-auricular': () => {
    const gaps = [0.73, 1.27, 0.55, 0.64, 0.96, 0.51, 0.99, 0.49]
    return {
      duration: gaps.reduce((a, b) => a + b),
      atria: [],
      atrialMode: 'fib',
      ventricles: cumulative(0.3, gaps).map((t) => ({
        t,
        kind: 'narrow',
        via: 'his',
        av: [t - 0.09, t - 0.03],
      })),
      labels: [['Actividad auricular caótica', 270, 300]],
    }
  },
  'reentrada-nodo-av': () => {
    const ventricles = every(0.2, 1 / 3, 4).map((t) => ({
      t,
      kind: 'narrow',
      via: 'his',
      av: [t - 0.1, t - 0.03],
    }))
    return {
      duration: 4,
      ventricles,
      atria: ventricles.map((v) => ({ t: v.t + 0.035, kind: 'retro', from: 'AV', amp: -0.09 })),
      loop: { name: 'avnrt', period: 1 / 3, offset: 0.1 },
      labels: [['Doble vía nodal', 146, 482]],
    }
  },
  'reentrada-av-ortodromica': () => {
    const rr = 0.35
    const ventricles = every(0.2, rr, 4.2).map((t) => ({
      t,
      kind: 'narrow',
      via: 'his',
      av: [t - 0.1, t - 0.03],
    }))
    return {
      duration: 4.2,
      ventricles,
      atria: ventricles.map((v) => ({ t: v.t + 0.12, kind: 'retro', from: points.KENT, amp: -0.035 })),
      loop: { name: 'orthodromic', period: rr, offset: 0.1 },
      labels: [['Vía accesoria', 430, 386]],
    }
  },
  'reentrada-av-antidromica': () => {
    const rr = 1 / 3
    const ventricles = every(0.2, rr, 4).map((t) => ({
      t,
      kind: 'antidromic',
      via: 'kent',
      from: points.KENT,
    }))
    return {
      duration: 4,
      ventricles,
      atria: ventricles.map((v) => ({ t: v.t + 0.17, kind: 'retro', from: 'AV', amp: -0.1 })),
      loop: { name: 'antidromic', period: rr, offset: 0.06 },
      labels: [['Vía accesoria', 430, 386]],
    }
  },
  'bradicardia-sinusal': () => {
    const atria = every(0.3, 4 / 3, 16 / 3).map((t) => sinus(t, { amp: 0.1 }))
    return { duration: 16 / 3, atria, ventricles: atria.map((p) => through(p, 0.16)) }
  },
  'paro-sinusal': () => {
    const atria = [0.3, 1.1, 1.9, 4.5, 5.3].map((t) => sinus(t, { amp: 0.08 }))
    return {
      duration: 5.8,
      atria,
      ventricles: atria.map((p) => through(p, 0.16)),
      pauses: [[2.7, 4.5]],
    }
  },
  'bloqueo-sinoauricular': () => {
    const fired = [0.3, 1.1, 1.9, 2.7, 3.5, 4.3]
    const atria = fired.map((t, i) => sinus(t, i === 3 ? { exit: false } : {}))
    return {
      duration: 4.8,
      atria,
      ventricles: atria.filter((p) => p.exit !== false).map((p) => through(p, 0.16)),
      blocked: [{ t: 2.7, at: 'SA' }],
    }
  },
  'bloqueo-av-1': () => {
    const atria = every(0.2, 0.88, 5.28).map((t) => sinus(t))
    return { duration: 5.28, atria, ventricles: atria.map((p) => through(p, 0.32)) }
  },
  'bloqueo-av-2-mobitz-i': () => {
    const atria = every(0.2, 0.8, 6.4).map((t) => sinus(t))
    const pr = [0.16, 0.26, 0.32, null]
    return {
      duration: 6.4,
      atria,
      ventricles: atria.filter((p, i) => pr[i % 4]).map((p) => through(p, pr[atria.indexOf(p) % 4])),
      blocked: atria.filter((p, i) => !pr[i % 4]).map((p) => ({ t: p.t + 0.12, at: 'AV' })),
    }
  },
  'bloqueo-av-2-mobitz-ii': () => {
    const atria = every(0.2, 0.8, 6.4).map((t) => sinus(t))
    return {
      duration: 6.4,
      atria,
      ventricles: atria.filter((p, i) => i % 4 !== 3).map((p) => through(p, 0.16)),
      blocked: atria.filter((p, i) => i % 4 === 3).map((p) => ({ t: p.t + 0.14, at: 'HIS' })),
    }
  },
  'bloqueo-av-3-supra': () => ({
    duration: 7.5,
    atria: every(0.1, 0.75, 7.5).map((t) => sinus(t)),
    ventricles: every(0.5, 1.25, 7.5).map((t) => ({ t, kind: 'narrow', via: 'junction' })),
    dissociated: true,
    labels: [['Escape de la unión', 214, 380]],
  }),
  'bloqueo-av-3-ventricular': () => ({
    duration: 5.25,
    atria: every(0.1, 0.75, 5.25).map((t) => sinus(t)),
    ventricles: every(0.55, 1.75, 5.25).map((t) => ({
      t,
      kind: 'wide',
      via: 'focus',
      from: [372, 690],
    })),
    dissociated: true,
    labels: [['Escape ventricular', 372, 652]],
  }),
  'tv-monomorfica': () => ({
    duration: 4.2,
    atria: every(0.45, 0.84, 4.2).map((t) => sinus(t, { amp: 0.12 })),
    ventricles: every(0.1, 0.35, 4.2).map((t) => ({ t, kind: 'wide', via: 'focus', from: [392, 604] })),
    dissociated: true,
    loop: { name: 'scar', period: 0.35, offset: 0.1 },
    labels: [['Cicatriz', 390, 532]],
  }),
  'tv-polimorfica': () => ({
    duration: 5.2,
    atria: [],
    ventricles: cumulative(0.08, Array(4).fill([0.25, 0.278, 0.245, 0.27, 0.257]).flat()).map(
      (t, i) => ({
        t,
        kind: 'poly',
        via: 'focus',
        from: [
          [372, 640],
          [300, 690],
          [420, 560],
        ][i % 3],
        amp: Math.cos((2 * Math.PI * t) / 5.2),
      }),
    ),
    labels: [['TV polimórfica', 300, 620]],
  }),
  'fibrilacion-ventricular': () => ({
    duration: 6,
    atria: [],
    ventricles: [],
    ventMode: 'vf',
    labels: [['Múltiples reentradas', 290, 620]],
  }),
  'taquicardia-preexcitada': () => {
    const gaps = [0.42, 0.31, 0.28, 0.32, 0.51, 0.26, 0.36, 0.33, 0.29, 0.3, 0.27, 0.35, 0.29, 0.38]
    return {
      duration: gaps.reduce((a, b) => a + b),
      atria: [],
      atrialMode: 'fib',
      ventricles: cumulative(0.15, gaps).map((t, i) => ({
        t,
        kind: 'delta',
        via: 'kent',
        from: points.KENT,
        amp: [1, 0.75, 1.15, 0.9][i % 4],
      })),
      labels: [['Vía accesoria', 430, 386]],
    }
  },
}

const cache = {}
export const rhythmIds = Object.keys(definitions)
export function simulation(id, ratio = 2) {
  const key = id === 'flutter-auricular' ? id + ratio : id
  if (cache[key]) return cache[key]
  const raw = definitions[id](ratio)
  const d = raw.duration
  const beat = profiles[id] && template(profiles[id])
  const visibleP = !['tv-monomorfica', 'reentrada-av-antidromica', 'reentrada-nodo-av'].includes(id)
  const ventricles = raw.ventricles.map((v, i, list) => {
    const next = list[(i + 1) % list.length]
    const rr = list.length > 1 ? (next.t - v.t + d) % d || d : d
    const wide = v.kind !== 'narrow'
    const dur =
      v.kind === 'narrow'
        ? 0.09
        : v.kind === 'poly'
          ? 0.18 + 0.024 * Math.sin(i * 1.7)
          : v.kind === 'delta'
            ? [0.14, 0.165, 0.132, 0.15][i % 4]
            : 0.16
    const tStart = dur + (wide ? 0 : 0.025)
    const qt = beat?.recovery ? Math.max(tStart + 0.1, qtFor(rr)) : rr
    return { ...v, ...beat, id, rr, wide, dur, qt, tStart, hasT: !!beat?.recovery }
  })
  const gaps = ventricles.map((v) => v.rr)
  const mean = gaps.reduce((a, b) => a + b, 0) / (gaps.length || 1)
  const sim = {
    atria: [],
    blocked: [],
    labels: [],
    pauses: [],
    ...raw,
    visibleP,
    id,
    ventricles,
    rate: ventricles.length ? Math.round(60 / mean) : null,
    wide: ventricles.some((v) => v.wide),
  }
  // Reserva espacio por debajo de la línea isoeléctrica cuando se invierte el eje.
  sim.baselineMm =
    {
      'flutter-auricular': 9,
      'bloqueo-av-3-ventricular': 9,
      'reentrada-av-antidromica': 10,
      'tv-monomorfica': 12,
      'tv-polimorfica': 12,
      'taquicardia-preexcitada': 18,
    }[id] ?? 14
  sim.windows = windows(sim)
  sim.seed = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7)
  return (cache[key] = sim)
}

// Intervalos que se destacan en el trazado y se narran mientras avanza el cursor.
function windows(sim) {
  const list = []
  for (const p of sim.atria) {
    if (!sim.visibleP || p.exit === false) continue
    const dur = p.kind === 'retro' ? 0.08 : 0.1
    list.push({
      kind: 'P',
      start: p.t,
      end: p.t + dur,
      retro: p.kind === 'retro',
      ectopic: p.kind === 'ectopic',
    })
  }
  for (const v of sim.ventricles) {
    if (v.av) list.push({ kind: 'AV', start: v.av[0] + 0.06, end: v.t })
    list.push({ kind: 'QRS', start: v.t, end: v.t + v.dur, wide: v.wide, via: v.via })
    if (v.hasT) list.push({ kind: 'T', start: v.t + v.tStart, end: v.t + v.qt })
  }
  for (const b of sim.blocked)
    if (!b.quiet) list.push({ kind: 'block', start: b.t, end: b.t + 0.45, at: b.at })
  for (const [start, end] of sim.pauses) list.push({ kind: 'pause', start, end })
  return list
}

const wrap = (t, d) => ((t % d) + d) % d
// Diferencia más cercana considerando que el bucle se repite.
const near = (t, t0, d) => {
  const x = wrap(t - t0, d)
  return x > d / 2 ? x - d : x
}


function pWave(x, p) {
  if (x < 0 || x > 0.11) return 0
  const dur = p.kind === 'retro' ? 0.08 : 0.1
  if (x > dur) return 0
  if (p.morphology === 1) return 0.16 * Math.sin((2 * Math.PI * x) / dur) * Math.sin((Math.PI * x) / dur)
  if (p.morphology === 2) return -0.15 * Math.sin((Math.PI * x) / dur) ** 2
  const s = Math.sin((Math.PI * x) / dur) ** 2
  return p.kind === 'ectopic' && p.amp > 0
    ? p.amp * s * (1 - 0.35 * Math.sin((2 * Math.PI * x) / dur))
    : p.amp * s
}

// La actividad del esquema puede quedar oculta en la derivación de superficie.
function ventricularWave(x, v) {
  if (x < 0) return 0
  if (!v.qrs) {
    if (x >= v.rr) return 0
    const phase = x / v.rr
    if (v.kind === 'antidromic') return anti(phase)
    if (v.kind === 'delta') return v.amp * delta(x / (v.dur * 1.5))
    if (v.kind === 'poly') {
      const amplitude = Math.sign(v.amp) * Math.max(0.18, Math.abs(v.amp))
      return amplitude * poly(phase ** (v.dur / 0.18))
    }
    return mono(phase)
  }
  if (x <= v.dur) return v.qrs(x / v.dur)
  if (!v.hasT || x >= v.qt) return 0
  return v.recovery((x - v.tStart) / (v.qt - v.tStart))
}

// Frecuencias ajustadas para que el bucle no tenga saltos.
function snap(sim, f) {
  return Math.max(1, Math.round(f * sim.duration)) / sim.duration
}
function continuous(sim, t) {
  let v = 0
  if (sim.atrialMode === 'flutter') {
    const phase = wrap(t, 0.2) / 0.2
    v += flutterWave(phase)
  }
  if (sim.atrialMode === 'fib') {
    v +=
      0.025 * Math.sin(2 * Math.PI * snap(sim, 5.7) * t + 0.3) +
      0.016 * Math.sin(2 * Math.PI * snap(sim, 7.9) * t + 1.1) +
      0.012 * Math.sin(2 * Math.PI * snap(sim, 10.3) * t + 2.2)
  }
  if (sim.ventMode === 'vf') return fibrillation(wrap(t, sim.duration) / sim.duration)
  return v
}

export function voltage(sim, t) {
  const d = sim.duration
  let v = continuous(sim, t)
  if (sim.visibleP) {
    for (const p of sim.atria) if (p.exit !== false) v += pWave(near(t, p.t, d), p)
  }
  for (const q of sim.ventricles) {
    const x = near(t, q.t, d)
    v += ventricularWave(x, q)
  }
  return v
}

// Trazado SVG: ancho en px por segundo y alto en px por mV.
export function stripPath(sim, pxPerSecond, pxPerMv, baseline, from = 0, to = sim.duration) {
  const step = 0.002
  let d = ''
  for (let t = from; t <= to + 1e-9; t += step) {
    const x = (t * pxPerSecond).toFixed(1)
    const y = (baseline - voltage(sim, Math.min(t, sim.duration)) * pxPerMv).toFixed(1)
    d += (d ? 'L' : 'M') + x + ' ' + y
  }
  return d
}

// Qué está ocurriendo en el instante t. Se usa para el texto, el trazado y el esquema.
export function moment(sim, time) {
  const t = wrap(time, sim.duration)
  const active = sim.windows.filter((w) => {
    const x = near(t, w.start, sim.duration)
    return x >= 0 && x <= w.end - w.start
  })
  const pick = (kind) => active.find((w) => w.kind === kind)
  const qrs = pick('QRS'),
    p = pick('P'),
    tw = pick('T'),
    av = pick('AV'),
    block = pick('block'),
    pause = pick('pause')
  let text = 'Línea de base'
  let mood = 'rest'
  if (sim.ventMode === 'vf')
    [text, mood] = ['Actividad ventricular caótica, sin QRS identificables', 'dep']
  else if (sim.id === 'tv-monomorfica')
    [text, mood] = ['TV monomórfica · QRS anchos, regulares y de igual forma', 'dep']
  else if (sim.id === 'tv-polimorfica')
    [text, mood] = ['TV polimórfica · complejos anchos de forma variable', 'dep']
  else if (qrs)
    [text, mood] = [
      qrs.via === 'kent'
        ? 'QRS ancho · los ventrículos se activan por la vía accesoria'
        : qrs.wide
          ? 'QRS ancho · activación ventricular lenta, fuera del sistema de conducción'
          : 'QRS angosto · los ventrículos se activan por el haz de His',
      'dep',
    ]
  else if (block)
    [text, mood] = [
      block.at === 'SA'
        ? 'El nodo sinusal descarga, pero el impulso no sale a la aurícula'
        : block.at === 'HIS'
          ? 'P no conducida · bloqueo bajo el nodo AV'
          : 'P no conducida · el nodo AV no deja pasar el impulso',
      'block',
    ]
  else if (p)
    [text, mood] = [
      p.retro
        ? 'P retrógrada · las aurículas se activan desde abajo'
        : p.ectopic
          ? 'Onda P ectópica · despolarización auricular'
          : 'Onda P · despolarización auricular',
      'dep',
    ]
  else if (av)
    [text, mood] = [
      sim.atrialMode || sim.loop ? 'Conducción AV' : 'Nodo AV · retraso de la conducción (segmento PR)',
      'av',
    ]
  else if (tw) [text, mood] = ['Onda T · repolarización ventricular', 'rep']
  else if (pause) [text, mood] = ['Pausa · no hay actividad eléctrica', 'block']
  else if (sim.atrialMode === 'flutter')
    [text, mood] = ['Ondas F · circuito de flutter en la aurícula derecha', 'dep']
  else if (sim.atrialMode === 'fib')
    [text, mood] = ['Ondas f · actividad auricular desorganizada', 'dep']
  return { t, active, text, mood }
}

// Al cerrar la pared solo se ve la actividad global de cada región.
// El reloj y las ventanas son los mismos que iluminan la tira, incluso
// cuando la T cruza el final del bucle o una P no se conduce.
export function surfaceSignal(sim, now) {
  function pulse(kind) {
    const wave = now.active.find((w) => w.kind === kind)
    if (!wave) return 0
    const phase = wrap(now.t - wave.start, sim.duration) / (wave.end - wave.start)
    return Math.max(0, Math.sin(Math.PI * phase))
  }
  const atrial =
    sim.atrialMode === 'fib'
      ? -1
      : sim.atrialMode === 'flutter'
        ? 0.55 + 0.4 * Math.cos(now.t * 10 * Math.PI)
        : pulse('P')
  return [atrial, sim.ventMode === 'vf' ? -1 : pulse('QRS'), pulse('T')]
}

// Edad de la última activación auricular y ventricular para animar el corazón 3D.
export function chambers(sim, time) {
  const d = sim.duration
  const t = wrap(time, d)
  const age = (list) =>
    list.reduce((best, e) => {
      const x = wrap(t - e.t, d)
      return x < best ? x : best
    }, 9)
  const conducted = sim.atria.filter((p) => p.exit !== false)
  const last = sim.ventricles.reduce(
    (best, v) => (wrap(t - v.t, d) < wrap(t - best.t, d) ? v : best),
    sim.ventricles[0] || { t: 0 },
  )
  return {
    atrial: sim.atrialMode === 'flutter' ? wrap(t, 0.2) : age(conducted),
    ventricular: age(sim.ventricles),
    rr: last?.rr ?? 0.8,
    fib: sim.atrialMode === 'fib' ? 1 : 0,
    flutter: sim.atrialMode === 'flutter',
    duration: d,
    vf: sim.ventMode === 'vf' ? 1 : 0,
    wide: last?.wide ? 1 : 0,
  }
}

// Todo lo que el corazón 3D necesita saber del ritmo en un instante.
export const heartState = (sim, time) => ({
  ...chambers(sim, time),
  surface: surfaceSignal(sim, moment(sim, time)),
})

// Respuestas de la búsqueda guiada calculadas desde la simulación.
export function rhythmFacts(id) {
  const sim = simulation(id)
  return {
    rate: sim.rate,
    speed: sim.rate == null ? null : sim.rate > 100 ? 'rápida' : sim.rate < 60 ? 'lenta' : 'normal',
    qrs: sim.ventMode === 'vf' ? null : sim.wide ? 'ancho' : 'angosto',
  }
}
