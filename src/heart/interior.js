import { atrialField } from './atrialField.js'
import {
  BufferGeometry,
  CatmullRomCurve3,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  ShapeUtils,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three'

// Reconstrucción didáctica en las coordenadas de la sección. El VI queda a la
// derecha de la pantalla en la vista anterior. La pared libre del VI es más gruesa.
// Los triángulos largos que genera la triangulación de un polígono plano
// crean pliegues al levantar el borde. Volteamos solo diagonales interiores
// de cuadriláteros convexos hasta satisfacer el criterio local de Delaunay.
function triangulate(outline, rims) {
  const triangles = ShapeUtils.triangulateShape(outline, rims)
  const points = outline.concat(...rims)
  const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
  const cot = (a, b, c) =>
    ((a.x - c.x) * (b.x - c.x) + (a.y - c.y) * (b.y - c.y)) / Math.abs(cross(a, b, c))
  for (let pass = 0; pass < 64; pass++) {
    const edges = new Map(),
      changed = new Set()
    for (let i = 0; i < triangles.length; i++) {
      const tri = triangles[i]
      for (let k = 0; k < 3; k++) {
        const a = tri[k],
          b = tri[(k + 1) % 3],
          c = tri[(k + 2) % 3]
        const other = edges.get(b * points.length + a)
        if (!other) {
          edges.set(a * points.length + b, [i, c])
          continue
        }
        const [j, d] = other
        if (changed.has(j)) continue
        const A = points[a],
          B = points[b],
          C = points[c],
          D = points[d]
        if (cross(C, D, B) <= 0 || cross(D, C, A) <= 0) continue
        if (cot(A, B, C) + cot(A, B, D) >= -1e-6) continue
        triangles[i] = [c, d, b]
        triangles[j] = [d, c, a]
        changed.add(i)
        changed.add(j)
        break
      }
    }
    if (!changed.size) break
  }
  return triangles.flat()
}

const chambers = [
  [
    [103, 373],
    [134, 352],
    [182, 350],
    [204, 373],
    [201, 408],
    [178, 438],
    [124, 458],
    [69, 464],
    [62, 442],
    [77, 404],
  ],
  [
    [239, 373],
    [272, 351],
    [328, 358],
    [366, 376],
    [383, 400],
    [371, 417],
    [314, 429],
    [270, 425],
    [239, 408],
  ],
  [
    [81, 512],
    [117, 485],
    [175, 464],
    [207, 469],
    [221, 510],
    [239, 569],
    [268, 626],
    [296, 677],
    [275, 686],
    [218, 672],
    [152, 631],
    [99, 572],
  ],
  [
    [272, 461],
    [323, 449],
    [381, 441],
    [405, 462],
    [418, 521],
    [410, 586],
    [386, 642],
    [355, 676],
    [320, 619],
    [289, 546],
    [274, 501],
  ],
]

const vec = ([x, y, z = 0]) => new Vector3(x, y, z)
const lip = (x, y) =>
  40 + 0.06 * (x - 246) + 5 * Math.sin(x * 0.033 + y * 0.012) + 4 * Math.cos(0.035 * y)
// La pared y la superficie de corte comparten todos los puntos del perímetro.
// Los bordes de las cavidades se continúan en las paredes del endocardio.
export function surface(outline, anterior = false) {
  const xyz = [],
    idx = [],
    depths = [],
    tex = []
  const add = (p, depth = 0) => {
    xyz.push(p.x, p.y, p.z)
    depths.push(depth)
    tex.push(...(p.skinUV ?? [0, 0]))
  }
  const rims = chambers.map((points) =>
    new CatmullRomCurve3(points.map(vec), true).getPoints(112).slice(0, -1),
  )
  outline.forEach((p) => add(p, -1))
  for (const rim of rims)
    for (const p of rim) {
      p.z = anterior ? Math.min(76, lip(p.x, p.y) + 25) : lip(p.x, p.y)
      add(p)
    }
  idx.push(...triangulate(outline, rims))
  let base = outline.length
  rims.forEach((rim, i) => {
    const center = rim.reduce((p, v) => p.add(v), new Vector3()).divideScalar(rim.length)
    const depth = anterior ? 19 : [79, 82, 106, 120][i]
    let prev = base
    for (let j = 1; j <= 30; j++) {
      const t = (j / 31) * Math.PI * 0.5
      const start = xyz.length / 3
      rim.forEach((p, k) => {
        const phi = (k * 2 * Math.PI) / rim.length
        const r = Math.cos(t)
        const fold =
          Math.sin(2 * t) *
          r *
          r *
          0.64 *
          (0.043 * Math.sin(17 * phi + 4 * t) +
            0.028 * Math.cos(29 * phi - 5 * t) +
            0.016 * Math.sin(33 * phi + 8 * t))
        const v = p
          .clone()
          .sub(center)
          .multiplyScalar(r + fold - 0.08 * (1 - Math.exp(-10 * t)) * r)
          .add(center)
        const ripple =
          Math.sin(t * 2) *
          r *
          (2 * Math.cos(0.36 * v.x + 0.16 * v.y) + 3 * Math.cos(0.19 * v.x - 0.29 * v.y))
        // El relieve trabecular nace de la pared, incluso al verla de perfil.
        const ridge = Math.max(0, Math.cos(18 * phi + 5 * t + Math.sin(7 * phi - 5 * t))) ** 3
        const trabecula = i < 2 || anterior ? 0 : Math.sin(2 * t) * ridge * (5 + 3 * Math.sin(31 * phi))
        const dz = depth * (Math.sin(t) - fold) + ripple - trabecula
        v.z += anterior ? dz : -dz
        add(v, dz)
        const l = (k + 1) % rim.length
        idx.push(prev + k, prev + l, start + l, prev + k, start + l, start + k)
      })
      prev = start
    }
    const last = xyz.length / 3
    center.z += anterior ? depth : -depth
    add(center, depth)
    for (let k = 0; k < rim.length; k++) idx.push(prev + k, prev + ((k + 1) % rim.length), last)
    base += rim.length
  })
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(xyz, 3))
  geo.setAttribute('cavityDepth', new Float32BufferAttribute(depths, 1))
  geo.setAttribute('skinUV', new Float32BufferAttribute(tex, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}
export function cord(points, radius, material) {
  const curve = new CatmullRomCurve3(points.map(vec))
  return new Mesh(new TubeGeometry(curve, Math.max(12, points.length * 6), radius, 8, false), material)
}

export function tissue(uniforms) {
  const material = new MeshStandardMaterial({ color: '#9e3f38', roughness: 0.52, side: DoubleSide })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader =
      'attribute vec2 skinUV; varying vec2 edgeUV; attribute float cavityDepth; varying float cavity; varying vec3 tissuePoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n tissuePoint=position; cavity=cavityDepth; edgeUV=skinUV;',
      )
    shader.fragmentShader =
      `
    ${atrialField}
    uniform float aAge, vAge, widthQRS, repol, electrical, chaos, clockSignal, ectopic;
    uniform vec2 originA, originV;
    uniform sampler2D pigmented; varying vec2 edgeUV; varying float cavity; varying vec3 tissuePoint;
    float grain(vec2 p) {return fract(sin(dot(p, vec2(17.53,93.27)))*4722.8);}
    float noiseT(vec2 p){
      vec2 a=floor(p),b=fract(p);
      b=b*b*(3.-2.*b);
      return mix(mix(grain(a),grain(a+vec2(1,0)),b.x),mix(grain(a+vec2(0,1)),grain(a+1.),b.x),b.y);
    }
    ` +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
    #include <map_fragment>
    vec2 p=tissuePoint.xy;
    float depth=max(0.,cavity);
    vec2 tissueUV=vec2(p.x+.6*tissuePoint.z,p.y-.27*tissuePoint.z);
    float broad=noiseT(tissueUV*.045);
    float fibre=noiseT(vec2((tissueUV.x-.36*p.y+11.*sin(p.y*.033)+6.*broad)*.54,p.y*.108));
    float band=1.-smoothstep(0.,15.,depth);
    float rim=smoothstep(35.,80.,tissuePoint.z);
    float tex=.5+.22*fibre+.37*broad+.22*noiseT(tissueUV*.55);
    vec3 mottle=texture2D(pigmented,vec2(.28,.05)+vec2(.16,.115)*(.5+.46*sin(tissueUV*.035+.3*broad))).rgb;
    diffuseColor.rgb*=tex*mix(vec3(.86,.48,.52),vec3(1.16,1.17,1.14),band);
    diffuseColor.rgb+=vec3(.08,.038,.031)*rim*broad;
    diffuseColor.rgb=mix(diffuseColor.rgb,mottle*vec3(1.5,1.1,1.1),.26);
    float edge=clamp(-cavity,0.,1.);
    vec3 epicardium=texture2D(pigmented,edgeUV/max(.001,edge)).rgb;
    diffuseColor.rgb=mix(diffuseColor.rgb,epicardium,.82*smoothstep(.45,1.,edge));
    diffuseColor.rgb*=1.-.77*smoothstep(1.,94.,depth);
    `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
    #include <emissivemap_fragment>
    float border=470.-.14*(p.x-110.);
    float atria=1.-smoothstep(border-7.,border+7.,p.y);
    float septalX=242.+(p.y-474.)*.41;
    float dx=p.x-septalX;
    // El frente brillante va seguido de tejido activado que se desvanece.
    float septalDelay=.17*clamp((28.-dx)/55.,0.,1.)+.002*abs(p.y-513.)+.010*max(0.,abs(dx)-27.);
    float wallDelay=.24+.002*max(0.,653.-p.y)+.23*edge+.12*(1.-clamp(depth/130.,0.,1.));
    float delayV=min(.96,min(septalDelay,wallDelay));
    delayV=mix(delayV,clamp(distance(p,originV)/415.,0.,.97),ectopic);
    float offsetV=vAge/widthQRS-delayV;
    float offsetA=(aAge-distance(p,originA)*.00031)/.095;
    vec2 offsets=vec2(offsetV,offsetA);
    vec2 borderLight=1.-smoothstep(.009,.079,abs(offsets));
    vec2 glow=.25*smoothstep(-.026,.04,offsets)*(1.-smoothstep(.08,.56,offsets));
    float front=mix(borderLight.x,borderLight.y,atria);
    float afterglow=mix(glow.x,glow.y,atria);
    float dep=front+afterglow;
    float patchWave=0.;
    if(chaos>0.) {
      vec2 coords=vec2(p.x,330.+.4*(p.y-450.));
      patchWave=fibrillatory(coords,clockSignal);
    }
    if(atrialPattern>.5 && atria>0.){
      float activation=atrialPattern>1.5 ? fibrillatory(p,clockSignal) : flutterFront(p,fract((clockSignal-.11)*5.));
      dep=mix(dep,activation,atria);
      front=mix(front,activation,atria);
    }
    float randomActivity=chaos*(1.-atria);
    float pulse=mix(dep,patchWave,randomActivity);
    float weight=electrical*smoothstep(280.,331.,p.y);
    totalEmissiveRadiance+=weight*(vec3(.01,1.15,.53)*pulse+vec3(.29,.33,.38)*front*front*(1.-randomActivity)+vec3(.4,.07,.96)*repol*(1.-atria));
    `,
        )
  }
  return material
}

export function interior(outline, uniforms) {
  const group = new Group()
  const muscle = tissue(uniforms)
  group.add(new Mesh(surface(outline), muscle))
  const valve = new MeshStandardMaterial({ color: '#c28d7e', roughness: 0.51, side: DoubleSide })
  for (const [x, y, dx] of [
    [89, 495, 46],
    [182, 467, -21],
    [282, 455, 46],
    [389, 443, -15],
  ]) {
    const body = new Mesh(new SphereGeometry(1, 24, 24), muscle)
    body.position.set(x + dx + 9, y + 126, -55)
    body.scale.set(12, 53, 13)
    const pos = body.geometry.attributes.position
    const depths = []
    for (let n = 0; n < pos.count; n++) {
      const y = pos.getY(n)
      depths.push(20 + 54 * Math.max(0, y + 0.15))
      pos.setXYZ(n, pos.getX(n) * (1 + 0.53 * y) + 0.12 * Math.sin(y * 5), y, pos.getZ(n) - 3.2 * y)
    }
    body.geometry.computeVertexNormals()
    body.rotation.z = -0.26
    // El mismo material y las mismas coordenadas que el endocardio evitan
    // un cambio de textura en la inserción del músculo papilar.
    body.updateMatrix()
    const geometry = body.geometry.applyMatrix4(body.matrix)
    geometry.setAttribute('cavityDepth', new Float32BufferAttribute(depths, 1))
    geometry.setAttribute('skinUV', new Float32BufferAttribute(new Float32Array(pos.count * 2), 2))
    group.add(new Mesh(geometry, muscle))
    const dir = dx > 0 ? 1 : -1
    const xyz = [],
      index = []
    for (let k = 0; k <= 12; k++) {
      const u = k / 12
      const a = [x + dir * u * 36, y - dir * u * 6, lip(x + dir * u * 36, y) + 3]
      const b = [
        x + dir * (14 + u * 36),
        y + 22 + 11 * Math.sin(u * Math.PI) + 3 * Math.cos(u * 11),
        -16 - 12 * Math.sin(u * Math.PI),
      ]
      for (let j = 0; j <= 8; j++) {
        const v = j / 8,
          point = vec(a).lerp(vec(b), v)
        point.z += Math.sin(Math.PI * v) * (8 + 4 * Math.cos(u * 17)) + 2 * v * Math.cos(22 * u)
        xyz.push(...point.toArray())
        const n = k * 9 + j
        if (k && j) index.push(n - 10, n - 9, n, n - 10, n, n - 1)
      }
      if (k % 3 === 0)
        group.add(cord([b, [(x + dx + b[0]) / 2, y + 57, -23], [x + dx, y + 89, -25]], 0.76, valve))
    }
    const leaf = new BufferGeometry()
    leaf.setAttribute('position', new Float32BufferAttribute(xyz, 3))
    leaf.setIndex(index)
    leaf.computeVertexNormals()
    group.add(new Mesh(leaf, valve))
  }
  return group
}
