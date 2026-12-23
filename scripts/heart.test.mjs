import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Triangle, Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { heartGeometry, divideWall, drawing } from '../src/heart/cut.js'
import { surface } from '../src/heart/interior.js'
import { createMotion } from '../src/heart/motion.js'
import { ease, follow, photos, pose } from '../src/heart/tour.js'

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

test('La portada da una vuelta completa sin que el corazón se salga del lienzo', async () => {
  const camera = new PerspectiveCamera(26, 0.74, 0.1, 50)
  const look = (progress) => {
    const { azimuth, height } = pose(progress)
    camera.position.setFromSphericalCoords(4.65, Math.PI / 2 - height, azimuth)
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
    return camera.position.clone().normalize()
  }
  // De frente, por la izquierda del paciente, por detrás, por la derecha y otra vez de frente.
  assert.ok(look(0).distanceTo(new Vector3(0, 0, 1)) < 1e-9)
  assert.ok(look(0.25).x > 0.95)
  assert.ok(look(0.5).z < -0.95)
  assert.ok(look(0.75).x < -0.95)
  assert.ok(look(1).distanceTo(look(0)) < 1e-9)
  // 0,74 es la proporción del lienzo en teléfono, la más angosta.
  const { position } = (await originalMesh()).attributes
  const point = new Vector3()
  for (let step = 0; step < 24; step++) {
    look(step / 24)
    for (let i = 0; i < position.count; i++) {
      const { x, y } = point.fromBufferAttribute(position, i).project(camera)
      assert.ok(Math.abs(x) < 0.95 && Math.abs(y) < 1, 'Se corta en ' + step + '/24')
    }
  }
  assert.deepEqual([-1, 0, 0.5, 1, 2].map(ease), [0, 0, 0.5, 1, 1])
})

test('El giro alcanza a la página en menos de dos segundos y sin pasarse', () => {
  for (const delta of [1 / 120, 1 / 60, 1 / 20]) {
    let seen = 0
    let time = 0
    while (seen !== 1) {
      const next = follow(seen, 1, delta)
      assert.ok(next > seen && next <= 1)
      seen = next
      time += delta
      assert.ok(time < 2)
    }
  }
})

test('La hoja de fotos tiene la medida que espera la portada', () => {
  const sheet = readFileSync(new URL('../src/heart/giro.webp', import.meta.url))
  const { count, columns, width, height } = photos
  assert.equal(sheet.toString('latin1', 12, 16), 'VP8X')
  assert.equal(sheet.readUIntLE(24, 3) + 1, columns * width)
  assert.equal(sheet.readUIntLE(27, 3) + 1, Math.ceil(count / columns) * height)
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
