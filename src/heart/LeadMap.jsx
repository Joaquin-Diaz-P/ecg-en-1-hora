import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { CanvasTexture, SRGBColorSpace, Vector3, Quaternion, Matrix4 } from 'three'
import { leadPath } from '../guide/leads'
import { cycle } from '../signal'
import { direction } from './leadCamera'

// La pantalla tiene su eje local +Z a lo largo de la varilla. La cámara
// solo cambia el punto de vista, nunca la posición ni la normal del panel.
function screenPose(name) {
  const normal = new Vector3(...direction(name)).normalize()
  const up = name === 'aVF' ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0)
  const right = up.clone().cross(normal).normalize()
  up.crossVectors(normal, right)
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right, up, normal))
}

function display(name, selected, back) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 320
  const g = canvas.getContext('2d')
  const ink = selected ? '#aa1140' : '#462438'
  g.fillStyle = back ? '#f4e2e8' : '#fffafb'
  g.fillRect(0, 0, 512, 320)
  g.fillStyle = ink
  g.font = 'bold 74px sans-serif'
  g.fillText(name, 18, 78)
  g.save()
  g.beginPath()
  g.rect(16, 90, 480, 216)
  g.clip()
  for (let i = 0; i <= 20; i++) {
    g.fillStyle = i % 5 ? '#f7e5ec' : '#edd0de'
    g.fillRect(16 + i * 24, 90, 2, 216)
  }
  const baseline = { aVR: 152, V1: 151, V2: 169, V3: 198, V4: 238, V5: 244, V6: 226 }[name] ?? 220
  g.translate(16, baseline)
  g.scale(0.6, 0.94)
  g.lineJoin = 'round'
  g.lineWidth = 14
  g.strokeStyle = ink
  g.stroke(new Path2D(leadPath(name)))
  g.restore()
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function Probe({ name, clock, selected, color, onSelect }) {
  const canvas = useThree((state) => state.gl.domElement)
  useEffect(
    () => () => {
      canvas.classList.remove('over-probe')
    },
    [canvas],
  )
  const pose = useMemo(() => screenPose(name), [name])
  const maps = useMemo(
    () => [false, true].map((back) => display(name, selected, back)),
    [name, selected],
  )
  useEffect(() => () => maps.forEach((map) => map.dispose()), [maps])
  const cursors = useRef([])
  useFrame(() => {
    for (const cursor of cursors.current)
      if (cursor) cursor.position.x = (clock.now / cycle - 0.5) * 0.825
  })
  const ink = selected ? '#af1246' : '#72475b'
  const length = name.startsWith('V') ? 2.46 : 1.96
  return (
    <group quaternion={pose}>
      <mesh position={[0, 0, length / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.015, 0.015, length, 12]} />
        <meshStandardMaterial color={ink} roughness={0.46} />
      </mesh>
      <group
        position={[0, 0, length]}
        onClick={(e) => {
          e.stopPropagation()
          if (e.delta < 6) onSelect(name)
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          canvas.classList.add('over-probe')
        }}
        onPointerOut={() => {
          canvas.classList.remove('over-probe')
        }}
      >
        <mesh>
          <boxGeometry args={[0.94, 0.61, 0.055]} />
          <meshBasicMaterial color={ink} />
        </mesh>
        {maps.map((map, i) => (
          <group key={i} rotation={[0, i * Math.PI, 0]}>
            <mesh position={[0, 0, 0.029]}>
              <planeGeometry args={[0.88, 0.55]} />
              <meshBasicMaterial map={map} toneMapped={false} />
            </mesh>
            <mesh
              ref={(cursor) => {
                cursors.current[i] = cursor
              }}
              position={[0, -0.066, 0.031]}
            >
              <planeGeometry args={[0.019, 0.372]} />
              <meshBasicMaterial color={color} toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

export default function LeadMap({ visible, lead, ...props }) {
  return visible.map((name) => <Probe key={name} name={name} selected={name === lead} {...props} />)
}
