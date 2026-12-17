import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Triangle, Matrix4, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { heartGeometry, divideWall, drawing } from '../src/heart/cut.js'
import { surface } from '../src/heart/interior.js'
import { createMotion } from '../src/heart/motion.js'

async function originalMesh() {
  const file = readFileSync(new URL('../src/heart/heart.glb', import.meta.url))
  const loader = new GLTFLoader()
  // En Node se puede leer el GLB sin decodificar las imágenes del material.
  loader.register((parser) => ({
    name: 'geometryOnly',
    beforeRoot() {
      for (const mesh of parser.json.meshes)
        for (const primitive of mesh.primitives) delete primitive.material
    },
  }))
  const { scene } = await loader.parseAsync(
    file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
    '',
  )
  scene.updateMatrixWorld(true)
  return heartGeometry(scene.getObjectByProperty('isMesh', true))
}

function area(geo) {
  const triangle = new Triangle()
  let total = 0
  const index = geo.getIndex()
  for (let i = 0; i < index.count; i += 3) {
    triangle.setFromAttributeAndIndices(
      geo.attributes.position,
      index.getX(i),
      index.getX(i + 1),
      index.getX(i + 2),
    )
    total += triangle.getArea()
  }
  return total
}

test('Ambas piezas conservan la superficie y comparten todo el perímetro con el interior', async () => {
  const original = await originalMesh()
  const { rear, wall, loops } = divideWall(original)
  assert.equal(loops.length, 1)
  assert.ok(Math.abs(area(original) - area(wall) - area(rear)) < 1e-6)
  const outline = loops[0]
  for (const [piece, anterior] of [
    [rear, false],
    [wall, true],
  ]) {
    const cap = surface(outline, anterior)
    const positions = piece.attributes.position
    const key = (v) => v.toArray().map(Math.fround).join(',')
    const point = new Vector3(),
      skin = new Set()
    for (let i = 0; i < positions.count; i++) skin.add(key(point.fromBufferAttribute(positions, i)))
    for (const [i, p] of outline.entries()) {
      assert.ok(skin.has(key(p.clone().applyMatrix4(drawing))))
      assert.ok(point.fromBufferAttribute(cap.attributes.position, i).distanceTo(p) < 0.0001)
    }
    // La cara interna debe tener un solo borde libre, el que se une al exterior.
    const edges = new Map()
    const edge = (a, b) => Math.min(a, b) * cap.attributes.position.count + Math.max(a, b)
    const ids = cap.getIndex().array
    for (let i = 0; i < ids.length; i += 3)
      for (let j = 0; j < 3; j++) {
        const k = edge(ids[i + j], ids[i + ((j + 1) % 3)])
        edges.set(k, (edges.get(k) ?? 0) + 1)
      }
    for (let i = 0; i < outline.length; i++) {
      const k = edge(i, (i + 1) % outline.length)
      assert.equal(edges.get(k), 1)
      edges.delete(k)
    }
    assert.deepEqual(new Set(edges.values()), new Set([2]))
  }
})

test('La apertura se invierte sin reiniciar el latido y respeta movimiento reducido', () => {
  const { update, uniforms } = createMotion(false)
  const frame = (open, reduced = false) => update(0.37, null, true, open, 0.05, reduced)
  for (let i = 0; i < 8; i++) frame(true)
  const pose = uniforms.wallPose.value.clone()
  const beat = uniforms.ventricularBeat.value
  const mid = frame(true)
  assert.ok(mid > 0 && mid < 1)
  assert.ok(frame(false) < mid)
  assert.ok(uniforms.wallPose.value.equals(pose))
  assert.equal(frame(true, true), 1)
  assert.equal(uniforms.ventricularBeat.value, beat)
  assert.equal(frame(false, true), 0)
  assert.ok(uniforms.wallPose.value.equals(new Matrix4()))
})

import { conduction, stageAt, advanceGuide } from '../src/heart/guidance.js'
import { simulation, rhythmIds } from '../src/rhythm/engine.js'
const live = (phase) => phase >= 0 && phase < 1
test('El modo guiado recorre las nueve etapas y vuelve al origen', () => {
  const labels = new Set()
  let t = 0
  for (let i = 0; i < 1000; i++) {
    labels.add(stageAt(t)[3])
    const next = advanceGuide(t, 0.02)
    if (next < t) {
      assert.equal(next, 0)
      break
    }
    t = next
  }
  assert.equal(labels.size, 9)
  for (const [t, key] of [
    [0.105, 'a'],
    [0.196, 'his'],
    [0.214, 'branch'],
    [0.237, 'septum'],
    [0.26, 'v'],
  ]) {
    const { phase } = conduction(null, t)
    assert.ok(live(phase[key]), key)
  }
  assert.ok(!live(conduction(null, 0.237).phase.v))
})
test('Las flechas distinguen focos, vías accesorias, bloqueos y actividad desorganizada', () => {
  const at = (id, time) => conduction(simulation(id), time)
  assert.ok(!live(at('bloqueo-sinoauricular', 2.735).phase.a))
  assert.ok(at('bloqueo-av-2-mobitz-ii', 2.75).blocked)
  assert.ok(live(at('bloqueo-av-2-mobitz-ii', 2.72).phase.his))
  assert.ok(live(at('taquicardia-auricular-focal', 0.25).phase.focus0))
  assert.ok(live(at('reentrada-av-ortodromica', 0.27).phase.kent))
  assert.ok(live(at('reentrada-av-antidromica', 0.19).phase.kent))
  assert.ok(live(at('reentrada-av-antidromica', 0.32).phase.reverseHis))
  for (const id of rhythmIds) {
    const sim = simulation(id)
    for (let t = 0; t < sim.duration; t += 0.013) {
      const { phase } = conduction(sim, t)
      assert.ok(Object.values(phase).every(Number.isFinite), id)
      if (sim.atrialMode === 'fib') assert.ok(!live(phase.a))
      if (sim.ventMode === 'vf') assert.ok(!Object.values(phase).some(live))
      if (sim.dissociated) assert.ok(!live(phase.his))
    }
  }
})

test('El flutter activa la AI en cada vuelta, incluso con bloqueo AV', () => {
  for (const ratio of [2, 4]) {
    const sim = simulation('flutter-auricular', ratio)
    assert.equal(sim.rate, 300 / ratio)
    assert.equal(sim.blocked.length, sim.ventricles.length * (ratio - 1))
    for (let i = 0; i < 24; i++) {
      const t = 0.11 + i * 0.2
      const atrial = conduction(sim, t + 0.083)
      assert(live(atrial.phase.loop) && live(atrial.phase.left))
      assert.equal(Boolean(conduction(sim, t + 0.015).blocked), i % ratio !== 0)
      assert.equal(atrial.inAV, i % ratio === 0)
      assert(!live(conduction(sim, t + 0.176).phase.left))
    }
  }
})
