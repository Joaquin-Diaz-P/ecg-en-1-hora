import { test } from 'node:test'
import assert from 'node:assert/strict'
import { regularStrip, irregularStrip, stops } from '../src/frequency/measure.js'
import { cycle, peak, phases, stripPath } from '../src/signal.js'

test('75 lpm corresponden a cuatro cuadros grandes o veinte pequeños', () => {
  const { rr } = regularStrip(75)
  assert.equal(rr * 5, 4)
  assert.equal(rr * 25, 20)
  assert.equal(rr, cycle)
  assert.ok(peak > phases[2][1] && peak < phases[2][2])
})

test('La regla siempre tiene dos picos y ambas fórmulas coinciden en todo el rango', () => {
  for (let rate = 20; rate <= 180; rate++) {
    const { times, duration, middle, rr } = regularStrip(rate)
    assert.ok(middle >= 0 && middle < times.length - 1)
    for (let i = 1; i < times.length; i++) {
      const distance = times[i] - times[i - 1]
      assert.ok(Math.abs(300 / (5 * distance) - rate) < 1e-8)
      assert.ok(Math.abs(1500 / (25 * distance) - rate) < 1e-8)
    }
    assert.doesNotMatch(
      stripPath(times, duration, 960, 204, 120, Math.min(1, rr / 0.57)),
      /NaN|Infinity/,
    )
  }
})

test('Las ventanas de 6 y 10 segundos contienen intervalos variables', () => {
  for (const duration of [6, 10])
    for (let seed = 0; seed < 13; seed++) {
      const { times } = irregularStrip(seed, duration)
      assert.ok(times.every((t) => t > 0 && t < duration))
      const gaps = times.slice(1).map((t, i) => t - times[i])
      assert.ok(Math.max(...gaps) - Math.min(...gaps) > 0.2)
      assert.ok(Math.min(...gaps) > 0.55)
    }
})

test('Los accesos de la regla coinciden con la cuadrícula', () => {
  assert.deepEqual(
    stops.map(({ rate }) => rate),
    [150, 100, 75, 60, 50, 30, 20],
  )
  for (const { boxes, rate } of stops) assert.equal(regularStrip(rate).rr * 5, boxes)
})

import { wave, variants, basic, more } from '../src/guide/waves.js'
import { frontal, chest, leadPath, projection } from '../src/guide/leads.js'

test('Intervalos y segmentos coinciden con los límites de las ondas', () => {
  const { spans: s } = wave()
  assert.deepEqual(s.PR, [s.P[0], s.QRS[0]])
  assert.deepEqual(s.segPR, [s.P[1], s.QRS[0]])
  assert.deepEqual(s.QT, [s.QRS[0], s.T[1]])
  assert.deepEqual(s.ST, [s.QRS[1], s.T[0]])
  assert.equal(s.RR[1] - s.RR[0], cycle * 1000)
  assert.ok([...basic, ...more].every((name) => s[name].every(Number.isFinite)))
  for (const shape of Object.values(variants).flat()) {
    const { path, end, spans } = wave(shape)
    assert.doesNotMatch(path + end, /NaN|undefined/)
    assert.equal(spans.QRS[1], spans.ST[0])
  }
})
test('Las 12 derivaciones tienen un mismo eje temporal y proyecciones perpendiculares', () => {
  const leads = [...frontal, ...chest]
  assert.equal(new Set(leads.map(leadPath)).size, 12)
  for (const name of leads) assert.match(leadPath(name), /^M0 0H60 .* H800$/)
  for (const [lead, angle] of [
    ['DI', 90],
    ['DII', -30],
    ['DIII', -150],
  ])
    assert.ok(Math.abs(projection(lead, angle)) < 1e-8)
})

import {
  simulation,
  rhythmIds,
  voltage,
  stripPath as rhythmPath,
  rhythmFacts,
} from '../src/rhythm/engine.js'
import { arrhythmiaGroups } from '../src/guide/rhythmData.js'

test('Cada ficha de arritmias tiene una simulación continua y sin saltos', () => {
  for (const { id } of arrhythmiaGroups.flatMap((g) => g.items)) assert.ok(rhythmIds.includes(id), id)
  for (const id of rhythmIds) {
    const sim = simulation(id)
    assert.doesNotMatch(rhythmPath(sim, 200, 80, 100), /NaN|Infinity/, id)
    const jump = Math.abs(voltage(sim, 0) - voltage(sim, sim.duration - 1e-4))
    assert.ok(jump < 0.03, id + ' salta ' + jump)
  }
})

test('Las frecuencias y el QRS de la simulación concuerdan con cada grupo', () => {
  const groups = Object.fromEntries(arrhythmiaGroups.map((g) => [g.title, g.items.map((x) => x.id)]))
  for (const id of groups['Taquicardias Supraventriculares'])
    assert.equal(rhythmFacts(id).speed, id === 'fibrilacion-auricular' ? 'normal' : 'rápida', id)
  for (const id of groups['Taquicardias Ventriculares']) {
    if (id === 'fibrilacion-ventricular') {
      assert.deepEqual(rhythmFacts(id), { rate: null, speed: null, qrs: null })
      continue
    }
    assert.equal(rhythmFacts(id).speed, 'rápida', id)
    assert.equal(rhythmFacts(id).qrs, 'ancho', id)
  }
  assert.equal(rhythmFacts('bradicardia-sinusal').speed, 'lenta')
  assert.equal(rhythmFacts('reentrada-av-antidromica').qrs, 'ancho')
  assert.equal(rhythmFacts('reentrada-av-ortodromica').qrs, 'angosto')
})

test('Los bloqueos AV respetan la relación P-QRS de cada grado', () => {
  const pr = (id) => {
    const { atria, ventricles } = simulation(id)
    return ventricles.map((v) => +(v.t - atria.filter((p) => p.t < v.t).at(-1).t).toFixed(3))
  }
  assert.ok(pr('bloqueo-av-1').every((x) => x > 0.2))
  const wenckebach = pr('bloqueo-av-2-mobitz-i').slice(0, 3)
  assert.ok(wenckebach[0] < wenckebach[1] && wenckebach[1] < wenckebach[2])
  assert.equal(new Set(pr('bloqueo-av-2-mobitz-ii')).size, 1)
  assert.ok(new Set(pr('bloqueo-av-3-supra')).size > 2)
  const mobitz = simulation('bloqueo-av-2-mobitz-ii')
  assert.equal(mobitz.atria.length - mobitz.ventricles.length, mobitz.blocked.length)
})

import { chambers, moment, surfaceSignal } from '../src/rhythm/engine.js'
import { direction } from '../src/heart/leadCamera.js'

test('Cada tira cabe en el papel de 24 mm y la señal y la activación comparten los eventos', () => {
  for (const id of rhythmIds) {
    const sim = simulation(id)
    for (let t = 0; t < sim.duration; t += 0.002) {
      const y = sim.baselineMm - 10 * voltage(sim, t)
      assert.ok(y > 0.25 && y < 23.75, id + ' a ' + t + ' s')
    }
    for (const v of sim.ventricles) {
      const t = v.t + v.dur * 0.5
      assert.ok(
        moment(sim, t).active.some((w) => w.kind === 'QRS'),
        id,
      )
      assert.ok(Math.abs(chambers(sim, t).ventricular - v.dur / 2) < 1e-6, id)
    }
    for (const p of sim.atria) {
      const t = p.t + 0.04
      assert.equal(
        moment(sim, t).active.some((w) => w.kind === 'P'),
        sim.visibleP && p.exit !== false,
        id,
      )
    }
  }
})
test('Flutter 2:1, FA sin P, tres morfologías en la multifocal y pausas distintas', () => {
  const flutter = simulation('flutter-auricular')
  assert.equal(flutter.rate, 150)
  assert.equal(flutter.loop.period, 0.2)
  assert.ok(flutter.ventricles.every((v) => Math.abs(v.rr - 2 * flutter.loop.period) < 1e-6))
  for (const id of ['fibrilacion-auricular', 'taquicardia-preexcitada']) {
    const sim = simulation(id)
    assert.equal(sim.atria.length, 0)
    assert.ok(new Set(sim.ventricles.map((v) => v.rr.toFixed(2))).size >= 5)
    assert.equal(sim.wide, id === 'taquicardia-preexcitada')
  }
  const mat = simulation('taquicardia-auricular-multifocal')
  assert.equal(new Set(mat.atria.map((p) => p.morphology)).size, 3)
  const pause = (id) => Math.max(...simulation(id).ventricles.map((v) => v.rr)) / 0.8
  assert.ok(Math.abs(pause('bloqueo-sinoauricular') - 2) < 1e-6)
  assert.ok(Math.abs(pause('paro-sinusal') - Math.round(pause('paro-sinusal'))) > 0.1)
})
test('TV polimórfica varía en RR, ancho y polaridad, FV carece de complejos discretos', () => {
  const poly = simulation('tv-polimorfica')
  for (const key of ['rr', 'dur', 'amp'])
    assert.ok(new Set(poly.ventricles.map((v) => v[key].toFixed(3))).size > 2)
  assert.ok(poly.ventricles.some((v) => v.amp < 0) && poly.ventricles.some((v) => v.amp > 0))
  assert.ok(!poly.windows.some((w) => w.kind === 'T'))
  const mono = simulation('tv-monomorfica')
  assert.ok(mono.ventricles.every((v) => v.dur > 0.12 && Math.abs(v.rr - 0.35) < 1e-6))
  assert.equal(simulation('fibrilacion-ventricular').ventricles.length, 0)
})
test('aVF apunta hacia abajo y V1 y V6 muestran deflexiones opuestas en la misma fase', () => {
  const [x, y, z] = direction('aVF')
  assert.ok(Math.abs(x) < 1e-6 && y === -1 && z === 0)
  for (const name of [...frontal, ...chest]) assert.ok(direction(name).every(Number.isFinite))
  const qrs = (lead) =>
    leadPath(lead)
      .match(/L237 (\S+) 260 (\S+)/)
      .slice(1)
      .map(Number)
  const [r, s] = qrs('V1'),
    [q, R] = qrs('V6')
  assert.ok(r < 0 && s > 0 && q > 0 && R < 0)
  assert.ok(Math.abs(s) > Math.abs(r) && Math.abs(R) > Math.abs(q))
})

test('El exterior del corazón sigue los eventos de la tira de cada arritmia', () => {
  for (const id of rhythmIds) {
    const sim = simulation(id)
    for (let t = 0.003; t < sim.duration; t += 0.011) {
      const now = moment(sim, t)
      const light = surfaceSignal(sim, now)
      for (const [i, kind] of ['P', 'QRS', 'T'].entries()) {
        assert.ok(Number.isFinite(light[i]) && Math.abs(light[i]) <= 1, id)
        if (i === 0 && sim.atrialMode) continue
        if (i === 1 && sim.ventMode === 'vf') {
          assert.equal(light[1], -1)
          continue
        }
        const on = now.active.some((w) => w.kind === kind)
        if (!on) assert.equal(light[i], 0, id + ' ' + kind)
      }
    }
    for (const w of sim.windows) {
      const channel = ['P', 'QRS', 'T'].indexOf(w.kind)
      if (channel < 0) continue
      const atPeak = moment(sim, (w.start + w.end) / 2)
      assert.ok(surfaceSignal(sim, atPeak)[channel] > 0, id + ' ' + w.kind)
    }
  }
})

import { territoryTrace } from '../src/guide/territoryTrace.js'
test('Localización conserva la escala, la polaridad del ST y el espejo posterior', () => {
  for (const lead of [
    'V1',
    'V2',
    'V3',
    'V4',
    'V5',
    'V6',
    'V7',
    'V8',
    'V9',
    'V3R',
    'V4R',
    'DI',
    'DII',
    'DIII',
    'aVF',
    'aVL',
  ]) {
    const { normal, elevated } = territoryTrace(lead)
    assert(!/NaN|undefined/.test(normal + elevated))
    assert(normal.includes(' 310 0 '))
    assert(Number(elevated.match(/ 310 (\S+)/)[1]) < 0)
  }
  for (const lead of ['V1', 'V2', 'V3']) {
    const { elevated } = territoryTrace(lead, true)
    const [, r, s, j, t] = elevated.match(/L247 (\S+) 276 (\S+) 310 (\S+) H400.*511 (\S+)/).map(Number)
    assert(-r > s && s > 0 && j > 0 && t < 0)
  }
})
test('La tira de flutter muestra rS y las morfologías estrechas varían según la ficha', () => {
  const flutter = simulation('flutter-auricular', 4)
  for (const { t } of flutter.ventricles) {
    assert(voltage(flutter, t + 0.029) > 0.25)
    assert(voltage(flutter, t + 0.057) < -0.85)
  }
  const narrow = rhythmIds.map((id) => simulation(id).ventricles[0]).filter((v) => v?.kind === 'narrow')
  assert(narrow.every((v) => v.shape))
  assert.equal(new Set(narrow.map((v) => v.shape.join(','))).size, narrow.length)
})

test('TV monomórfica reproduce un solo pico y valle por RR, incluso al cerrar el bucle', () => {
  const sim = simulation('tv-monomorfica')
  assert(sim.windows.every((w) => w.kind === 'QRS'))
  const cycle = (v) => Array.from({ length: 350 }, (_, i) => voltage(sim, v.t + i / 1000))
  const samples = cycle(sim.ventricles[0])
  const extrema = samples.filter((y, i) =>
    (y - samples.at(i - 1)) * (samples[(i + 1) % samples.length] - y) < 0)
  assert.equal(extrema.length, 2)
  assert(extrema[0] > 1 && extrema[1] < -1)
  for (const v of sim.ventricles) {
    assert(cycle(v).every((y, i) => Math.abs(y - samples[i]) < 1e-9))
    assert.equal(surfaceSignal(sim, moment(sim, v.t + 0.26))[2], 0)
  }
})

test('Los contornos continuos no agregan una segunda onda T', () => {
  for (const id of ['flutter-auricular', 'reentrada-av-antidromica', 'tv-polimorfica',
    'taquicardia-preexcitada', 'fibrilacion-ventricular']) {
    assert(!simulation(id).windows.some((w) => w.kind === 'T'), id)
  }
  const sim = simulation('taquicardia-preexcitada')
  for (const v of sim.ventricles) {
    assert(voltage(sim, v.t + 0.345 * v.dur) > 0.95)
    assert(voltage(sim, v.t + 0.96 * v.dur) < -0.15)
  }
})
