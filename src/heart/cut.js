import { Box3, BufferAttribute, BufferGeometry, Euler, Float32BufferAttribute, Matrix4, Vector3 } from 'three'

// Espacio común del modelo y los recorridos eléctricos (unidades del esquema).
export const drawing = new Matrix4().set(
  0.00262,
  0,
  0,
  -0.6531,
  0,
  -0.00281,
  0,
  1.28963,
  0,
  0,
  0.0027,
  0,
  0,
  0,
  0,
  1,
)
const turn = new Matrix4().makeRotationFromEuler(new Euler(0.08, -0.39, 0.29))

// El archivo guarda enteros de 16 bits, que pesan la mitad. Para transformar y cortar
// la malla se pasan a decimales.
function decimals({ index, attributes }) {
  const geometry = new BufferGeometry().setIndex(index.clone())
  for (const [name, from] of Object.entries(attributes)) {
    const to = new BufferAttribute(new Float32Array(from.count * from.itemSize), from.itemSize)
    for (let i = 0; i < from.count; i++)
      for (let k = 0; k < from.itemSize; k++) to.setComponent(i, k, from.getComponent(i, k))
    geometry.setAttribute(name, to)
  }
  return geometry
}

export function heartGeometry(mesh) {
  const box = new Box3().setFromObject(mesh)
  const geometry = decimals(mesh.geometry).applyMatrix4(mesh.matrixWorld)
  const center = box.getCenter(new Vector3())
  const scale = 1.9 / (box.max.y - box.min.y)
  geometry.translate(-center.x, -center.y, -center.z).scale(scale, scale, scale).applyMatrix4(turn)
  return geometry
}

// El corte se curva hacia la superficie antes de alcanzar los vasos y el ápex.
export function cutDepth(x, y) {
  return (
    68 +
    0.085 * (x - 240) +
    0.00029 * (x - 245) ** 2 +
    Math.max(0, 349 - y) * 3.8 +
    Math.max(0, y - 670) * 0.8
  )
}

// Ambas piezas conservan las posiciones, normales y coordenadas de textura
// originales. Solo las caras que cruzan la línea de apertura se subdividen.
export function divideWall(geometry) {
  const inv = drawing.clone().invert()
  const { position, normal, uv } = geometry.attributes
  const vertices = Array.from({ length: position.count }, (_, i) => {
    const p = new Vector3().fromBufferAttribute(position, i)
    const local = p.clone().applyMatrix4(inv)
    return {
      p,
      local,
      n: new Vector3().fromBufferAttribute(normal, i),
      u: uv.getX(i),
      v: uv.getY(i),
      distance: local.z - cutDepth(local.x, local.y),
    }
  })
  function part() {
    const coords = [],
      normals = [],
      tex = [],
      ids = new Map(),
      triangles = []
    function vertex(v) {
      if (!ids.has(v)) {
        ids.set(v, coords.length / 3)
        coords.push(...v.p.toArray())
        normals.push(...v.n.toArray())
        tex.push(v.u, v.v)
      }
      return ids.get(v)
    }
    return {
      add(poly) {
        for (let i = 2; i < poly.length; i++)
          triangles.push(vertex(poly[0]), vertex(poly[i - 1]), vertex(poly[i]))
      },
      finish() {
        const geo = new BufferGeometry()
        geo.setAttribute('position', new Float32BufferAttribute(coords, 3))
        geo.setAttribute('normal', new Float32BufferAttribute(normals, 3))
        geo.setAttribute('uv', new Float32BufferAttribute(tex, 2))
        geo.setIndex(triangles)
        return geo
      },
    }
  }
  const rear = part(),
    wall = part()
  const seams = new Map(),
    links = new Map(),
    coords = new Map()
  function crossing(a, b) {
    if (a > b) [a, b] = [b, a]
    const id = a * position.count + b
    if (!seams.has(id)) {
      const x = vertices[a],
        y = vertices[b]
      const t = x.distance / (x.distance - y.distance)
      const p = x.p.clone().lerp(y.p, t)
      const local = p.clone().applyMatrix4(inv)
      // Las costuras UV de un mismo punto tienen índices distintos.
      const key = p
        .toArray()
        .map((c) => Math.round(c * 1e6))
        .join()
      local.skinUV = [x.u + (y.u - x.u) * t, x.v + (y.v - x.v) * t]
      coords.set(key, local)
      seams.set(id, {
        p,
        key,
        n: x.n.clone().lerp(y.n, t),
        u: x.u + (y.u - x.u) * t,
        v: x.v + (y.v - x.v) * t,
      })
    }
    return seams.get(id)
  }
  const index = geometry.index
  for (let i = 0; i < (index?.count ?? position.count); i += 3) {
    const tri = [0, 1, 2].map((j) => (index ? index.getX(i + j) : i + j))
    const back = [],
      front = [],
      edges = []
    for (let j = 0; j < 3; j++) {
      const a = tri[j],
        b = tri[(j + 1) % 3]
      const forward = vertices[a].distance > 0
      if (forward) front.push(vertices[a])
      else back.push(vertices[a])
      if (forward !== vertices[b].distance > 0) {
        const v = crossing(a, b)
        front.push(v)
        back.push(v)
        edges.push(v.key)
      }
    }
    wall.add(front)
    rear.add(back)
    for (const key of edges) {
      if (!links.has(key)) links.set(key, new Set())
      links.get(key).add(edges.find((k) => k !== key))
    }
  }
  const seen = new Set(),
    loops = []
  for (const key of links.keys()) {
    if (seen.has(key)) continue
    const loop = []
    let k = key
    while (k && !seen.has(k)) {
      loop.push(coords.get(k))
      seen.add(k)
      k = [...links.get(k)].find((v) => !seen.has(v))
    }
    loops.push(loop)
  }
  return { rear: rear.finish(), wall: wall.finish(), loops: loops.sort((a, b) => b.length - a.length) }
}
