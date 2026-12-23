import { useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  Group,
  Mesh,
  MeshBasicMaterial,
  BackSide,
  ConeGeometry,
  Vector3,
  SphereGeometry,
  CanvasTexture,
  SpriteMaterial,
  Sprite,
  SRGBColorSpace,
  Vector2,
} from 'three'
import { drawing } from './cut'
import { bindMotion } from './motion'
import { cord, interior, surface, tissue } from './interior'
import { conduction, elapsed } from './guidance'
import { heartState, points } from '../rhythm/engine'

const sa = [103, 361, 10],
  av = [201, 423, 8],
  his = [243, 467, 9],
  kent = [438, 431, 7]
const green = '#38ff99',
  yellow = '#ffca54'

function location(from) {
  if (from === points.KENT) return kent
  if (from === 'AV') return av
  if (Array.isArray(from)) return [from[0], from[1], 6]
  return sa
}
function label(text, x, y) {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 84
  const g = c.getContext('2d')
  g.fillStyle = '#391925ee'
  g.beginPath()
  if (g.roundRect) g.roundRect(0, 0, 256, 84, 28)
  else g.rect(0, 0, 256, 84)
  g.fill()
  g.fillStyle = 'white'
  g.textAlign = 'center'
  g.font = 'bold 44px sans-serif'
  g.fillText(text, 128, 57, 224)
  const map = new CanvasTexture(c)
  map.colorSpace = SRGBColorSpace
  const sprite = new Sprite(
    new SpriteMaterial({ map, toneMapped: false, depthTest: false, depthWrite: false }),
  )
  sprite.position.set(x, y, 24)
  sprite.scale.set(114, 38, 1)
  return sprite
}

function createSection(outline, sim, motion) {
  const u = Object.fromEntries(
    ['aAge', 'vAge', 'widthQRS', 'repol', 'electrical', 'chaos', 'clockSignal', 'ectopic'].map((k) => [
      k,
      { value: 0 },
    ]),
  )
  u.pigmented = { value: motion.texture }
  u.originA = { value: new Vector2() }
  u.originV = { value: new Vector2() }
  const root = interior(outline, u),
    paths = new Group(),
    labels = new Group()
  // El relieve de las vías acompaña la superficie expuesta.
  paths.position.z = 84
  labels.position.z = 110
  root.add(paths, labels)
  const front = new Mesh(surface(outline, true), tissue({ ...u, electrical: { value: 0 } }))
  front.frustumCulled = false
  root.add(front)
  root.matrix.copy(drawing)
  root.matrixAutoUpdate = false
  const ink = (color, opts = {}) => new MeshBasicMaterial({ color, toneMapped: false, ...opts })
  const trail = ink('#00df9e'),
    gold = ink(yellow),
    white = ink('#ffffff'),
    outlineInk = ink('#004936', { side: BackSide })
  const tip = new ConeGeometry(12, 27, 20)
  const up = new Vector3(0, 1, 0),
    tangent = new Vector3()
  const nodeGeometry = new SphereGeometry(1, 16, 12)
  function dot(pos, size, color) {
    const node = new Mesh(nodeGeometry, new MeshBasicMaterial({ color, toneMapped: false }))
    node.position.set(...pos)
    node.scale.setScalar(size)
    paths.add(node)
    return node
  }
  const type = sim?.loop?.name
  const tracks = []
  const guides = new Group()
  paths.add(guides)
  function path(coords, phase, reverse = false) {
    const tube = cord(coords, 4.3, phase === 'his' ? gold : trail)
    const flutter = type === 'flutter' && (phase === 'loop' || phase === 'left')
    if (flutter) guides.add(cord(coords, 2.7, ink('#c6ffeb', { transparent: true, opacity: 0.65 })))
    const arrow = new Mesh(tip, flutter ? ink('#003e32') : white)
    const border = new Mesh(tip, flutter ? ink('#ffffff', { side: BackSide }) : outlineInk)
    border.scale.setScalar(1.28)
    arrow.add(border)
    paths.add(tube, arrow)
    tracks.push({ phase, tube, arrow, reverse, curve: tube.geometry.parameters.path })
  }
  const sinus = !sim || sim.atria.some((p) => p.kind === 'sinus')
  if (sinus) {
    path([sa, [161, 368, 8], av], 'a')
    path([sa, [203, 347, 12], [292, 352, 8], [370, 388, 7]], 'a')
  }
  const seen = new Set()
  for (const a of sim?.atria ?? [])
    if (a.kind === 'ectopic') {
      const key = 'focus' + (a.morphology ?? 0)
      if (!seen.has(key)) path([location(a.from), av], key)
      seen.add(key)
    }
  for (const v of sim?.ventricles ?? [])
    if (v.via === 'focus') {
      const key = 'vent' + v.from.join()
      if (!seen.has(key)) path([location(v.from), [290, 586, 7], [155, 540, 6]], key)
      seen.add(key)
    }
  if (type === 'avnrt') path([av, [157, 370, 10], [99, 355, 10]], 'retro')
  if (type === 'antidromic') path([[329, 616, 8], his, av], 'reverseHis')
  path([av, [220, 436, 9], his], 'his')
  path([his, [235, 498, 9], [241, 542, 7]], 'branch')
  path([his, [262, 491, 8], [285, 543, 7]], 'branch')
  path(
    [
      [284, 518, 10],
      [221, 518, 10],
    ],
    'septum',
  )
  path(
    [
      [254, 566, 7],
      [293, 662, 9],
      [281, 690, 7],
      [189, 664, 8],
      [101, 592, 6],
      [74, 511, 9],
    ],
    'v',
  )
  path(
    [
      [291, 564, 8],
      [347, 677, 9],
      [388, 657, 9],
      [423, 583, 7],
      [422, 503, 8],
      [405, 461, 10],
    ],
    'v',
  )
  if (type === 'flutter') {
    const ring = Array.from({ length: 49 }, (_, i) => {
      const theta = 0.47 - (2 * Math.PI * i) / 48
      return [132 + 66 * Math.cos(theta), 397 + 50 * Math.sin(theta), 9]
    })
    path(ring, 'loop')
    path(
      [
        [178, 361, 9],
        [231, 348, 11],
        [297, 346, 9],
        [351, 362, 9],
        [401, 386, 8],
      ],
      'left',
    )
  }
  if (type === 'avnrt') path([av, [186, 395, 6], [222, 393, 6], [222, 427, 6], av], 'loop')
  if (type === 'scar') {
    dot([390, 596, -20], 24, '#61333d')
    path(
      [
        [390, 550, 0],
        [431, 595, 0],
        [389, 642, 0],
        [353, 595, 0],
        [390, 550, 0],
      ],
      'loop',
    )
  }
  const accessory = sim?.ventricles.some((v) => v.via === 'kent') || type === 'orthodromic'
  if (accessory) {
    path([[402, 365, 3], kent, [443, 499, 4]], 'kent', type === 'orthodromic')
    if (type === 'orthodromic' || type === 'antidromic')
      path([[402, 365, 3], [328, 329, -14], [254, 348, 3], av], 'return', type === 'antidromic')
  }
  const saNode = dot(sa, 10, yellow),
    avNode = dot(av, 10, yellow)
  const source = dot(sa, 11, green),
    ectopicV = dot(his, 11, green)
  const block = new Group()
  for (const sign of [-1, 1])
    block.add(
      cord(
        [
          [-11, -11 * sign, 0],
          [11, 11 * sign, 0],
        ],
        5,
        new MeshBasicMaterial({ color: '#ff3549' }),
      ),
    )
  paths.add(block)
  labels.add(
    label('Sinusal', 58, 307),
    label('Nodo AV', 119, 425),
    label('His', 295, 406),
    label('Purkinje', 256, 737),
    label('Septo', 345, 476),
    label('Foco', 140, 297),
    label(type === 'flutter' ? 'AD' : 'Circuito', type === 'flutter' ? 112 : 191, 299),
  )
  if (accessory) labels.add(label('Accesoria', 407, 367))
  if (type === 'flutter') labels.add(label('AI', 376, 302))
  const materials = new Set()
  root.traverse((obj) => {
    if (!obj.isMesh || materials.has(obj.material)) return
    materials.add(obj.material)
    bindMotion(obj.material, motion, obj === front)
  })
  return {
    root,
    update(time, active, showNames, rhythm, camera, arrows) {
      const d = sim?.duration ?? 0.8
      const t = time % d
      const { phase, a, v, b, normal, blocked, inAV, delay } = conduction(sim, time)
      const aa = rhythm?.atrial ?? elapsed(t, 0.06, d),
        va = rhythm?.ventricular ?? elapsed(t, 0.22, d)
      const width = v?.dur ?? 0.09

      const fromA = location(a?.from),
        fromV = location(v?.from)
      const qt = v?.qt ?? 0.39
      const tStart = v?.tStart ?? 0.18
      const f = motion.uniforms.exposure.value
      root.visible = f > 0
      if (!root.visible) return
      front.visible = f < 0.999
      u.electrical.value = active ? f : 0
      u.aAge.value = aa
      u.vAge.value = va
      u.widthQRS.value = width
      u.originA.value.set(...fromA)
      u.originV.value.set(...fromV)
      u.ectopic.value = normal ? 0 : 1
      u.repol.value =
        (sim && !v?.hasT) || va < tStart || va > qt
          ? 0
          : Math.sin((Math.PI * (va - tStart)) / (qt - tStart))

      u.chaos.value = rhythm?.vf ?? 0
      u.clockSignal.value = time
      // Desvanecer las etiquetas al girar, antes de que se solapen o muestren por detrás.
      const frontal = camera.position.z / camera.position.length()
      const opacity = Math.min(1, Math.max(0, (frontal - 0.78) * 8), Math.max(0, (f - 0.58) * 3.5))
      labels.visible = active && showNames && opacity > 0
      for (const tag of labels.children) tag.material.opacity = opacity
      paths.visible = active && f > 0.14
      guides.visible = arrows
      const live = (k) => phase[k] >= 0 && phase[k] < 1
      for (const { phase: key, tube, arrow, reverse, curve } of tracks) {
        const on = arrows && live(key)
        tube.visible = arrow.visible = on
        if (!on) continue
        const f = phase[key],
          u = reverse ? 1 - f : f
        curve.getPointAt(u, arrow.position)
        curve.getTangentAt(u, tangent)
        arrow.quaternion.setFromUnitVectors(up, reverse ? tangent.negate() : tangent)
        // Cada anillo del tubo tiene ocho cuadriláteros.
        const count = tube.geometry.index.count,
          n = Math.round((count * f) / 48) * 48
        if (type === 'flutter' && key === 'loop') {
          const tail = Math.max(0, n - 48 * 77)
          tube.geometry.setDrawRange(tail, n - tail)
        } else tube.geometry.setDrawRange(reverse ? count - n : 0, n)
      }
      const intro = !sim && t < 0.06
      const focus = (a?.kind === 'ectopic' && aa < 0.1) || (v?.via === 'focus' && va < width)
      const tag = blocked
        ? b.at === 'SA'
          ? 0
          : b.at === 'AV'
            ? 1
            : 2
        : live('kent')
          ? 7
          : focus
            ? 5
            : live('septum')
              ? 4
              : live('v')
                ? 3
                : live('his') || live('branch')
                  ? 2
                  : inAV
                    ? 1
                    : intro || live('a')
                      ? 0
                      : live('loop') && ['flutter', 'avnrt', 'scar'].includes(type)
                        ? 6
                        : -1
      const marker = focus && v?.via === 'focus' && va < width ? fromV : fromA
      labels.children[5].position.set(marker[0], marker[1] - 52, 24)
      labels.children[6].position.set(type === 'scar' ? 395 : 160, type === 'scar' ? 503 : 299, 24)
      labels.children.forEach((el, i) => {
        el.visible = type === 'flutter' ? i === 6 || (i === 7 && live('left')) : i === tag
      })
      saNode.visible = sinus && (intro || live('a') || tag === 0)
      avNode.visible = inAV || tag === 1 || live('a') || live('retro')
      saNode.scale.setScalar(intro ? 12 + (5 * t) / 0.06 : 10)
      avNode.scale.setScalar(inAV ? 11 + 5 * Math.sin(Math.PI * delay) : 10)
      saNode.material.color.set(
        sinus && (intro || aa < 0.055 || (blocked && b.at === 'SA')) ? green : yellow,
      )
      avNode.material.color.set(inAV ? '#ffe49a' : yellow)
      source.visible = !!a && a.exit !== false && a.kind !== 'sinus' && aa < 0.095
      source.position.set(...fromA)
      ectopicV.visible = !!v && !normal && va < width
      ectopicV.position.set(...fromV)
      block.visible =
        showNames &&
        (!!blocked || !!(sim?.dissociated && sim.id.startsWith('bloqueo') && aa > 0.09 && aa < 0.35))
      block.position.set(...(blocked && b.at === 'SA' ? sa : blocked && b.at === 'HIS' ? his : av))
      block.position.z = 21
    },
  }
}
export default function Conduction3D({
  outline,
  motion,
  sim,
  clock,
  electric,
  showNames,
  arrows,
}) {
  const section = useMemo(() => createSection(outline, sim, motion), [outline, sim, motion])
  useFrame(({ camera }) =>
    section.update(
      clock.now,
      electric,
      showNames,
      sim && heartState(sim, clock.now),
      camera,
      arrows,
    ),
  )
  useEffect(
    () => () =>
      section.root.traverse((obj) => {
        obj.geometry?.dispose()
        obj.material?.map?.dispose()
        obj.material?.dispose()
      }),
    [section],
  )
  return <primitive object={section.root} />
}
