import { useEffect, useMemo } from 'react'
import {
  CatmullRomCurve3,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  TubeGeometry,
  Vector3,
} from 'three'

// Direcciones de muestreo desde el centro ventricular. El trayecto se proyecta
// sobre la superficie del GLB. No hay segmentación vascular en el archivo.
const paths = [
  [
    [0.08, 0.42, 1],
    [0.16, 0.26, 1],
    [0.19, 0, 1],
    [0.23, -0.29, 1],
    [0.37, -0.65, 0.88],
    [0.55, -1, 0.52],
    [0.57, -1, 0.21],
  ],
  [
    [-0.28, 0.39, 1],
    [-0.68, 0.2, 0.91],
    [-1, 0.01, 0.5],
    [-1, -0.1, -0.1],
    [-0.87, -0.22, -0.6],
    [-0.35, -0.39, -1],
    [0.08, -0.65, -1],
    [0.28, -1, -0.48],
    [0.45, -1, -0.15],
  ],
  [
    [0.08, 0.42, 1],
    [0.42, 0.32, 1],
    [0.81, 0.25, 0.7],
    [1, 0.26, 0.28],
    [1, 0.27, -0.17],
    [0.95, 0.22, -0.66],
    [0.69, 0.16, -1],
  ],
]
paths.push(
  [...paths[2], [0.38, -0.08, -1], [0.23, -0.4, -1]],
  paths[1].slice(0, 5).concat([
    [-1, -0.32, 0.22],
    [-0.74, -0.57, 0.47],
  ]),
  paths[0],
  paths[0],
  [...paths[0].slice(0, 2), [0.39, 0.08, 0.95], [0.85, -0.06, 0.64], [1, -0.24, 0.39]],
)
function vessel(geometry, index) {
  const mesh = new Mesh(geometry, new MeshBasicMaterial({ side: DoubleSide }))
  const center = new Vector3(0, -0.19, 0)
  const ray = new Raycaster()
  const directions = new CatmullRomCurve3(paths[index].map((p) => new Vector3(...p))).getPoints(40)
  const samples = directions
    .map((v) => {
      v.normalize()
      ray.set(center.clone().addScaledVector(v, 2), v.clone().negate())
      const hit = ray.intersectObject(mesh, false)[0]
      return hit?.point.addScaledVector(v, 0.009)
    })
    .filter(Boolean)
  mesh.material.dispose()
  return new TubeGeometry(new CatmullRomCurve3(samples), 100, 0.013, 10, false)
}
export default function Coronary({ geometry, index }) {
  const tube = useMemo(() => vessel(geometry, index), [geometry, index])
  useEffect(() => () => tube.dispose(), [tube])
  return (
    <mesh geometry={tube}>
      <meshBasicMaterial color="#fff4b7" toneMapped={false} />
    </mesh>
  )
}
