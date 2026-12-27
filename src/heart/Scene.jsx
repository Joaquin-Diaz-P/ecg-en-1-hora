import { atrialField } from './atrialField'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import Coronary from './Coronary'
import LeadMap from './LeadMap'
import Conduction3D from './Conduction3D'
import { divideWall, heartGeometry } from './cut'
import { createMotion, bindMotion } from './motion'
import { orient } from './leadCamera'
import { follow, pose } from './tour'
import { loadPhotos } from './loadPhotos'
import { heartState } from '../rhythm/engine'
import SceneBoundary from './SceneBoundary'
import url from './heart.glb?url'

function exterior(original, motion, moving) {
  const material = original.clone()
  if (material.map) material.map.anisotropy = 4
  material.roughness = 0.58
  material.roughnessMap = null
  material.normalScale.setScalar(0.64)
  material.metalness = 0
  material.onBeforeCompile = (shader) => {
    shader.uniforms.region = motion.uniforms.region
    shader.vertexShader =
      atrialField +
      'uniform vec4 rhythmSignal; varying vec2 activation; varying vec3 heartPosition;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      heartPosition=position;
      float h=position.y-.145*position.x;
      float start=.06+clamp((position.x+.62)*.06+(.32-h)*.061,0.,.085);
      float lower=clamp((h+.87)*.08+.025*abs(position.x),0.,.08);
      float wave=h>.04 ? start : .22+lower;
      float dep=exp(-pow(abs(cycleTime-wave)/.025,2.));
      float rep=(1.-smoothstep(-.09,.17,h))*exp(-pow(abs(cycleTime-.42-1.75*lower)/.052,2.));
      if(rhythmSignal.w>0.){
        float upper=smoothstep(-.03,.085,h);
        float irregular=.5+.45*sin(35.*position.x+cycleTime*24.+6.*sin(27.*position.y-13.*cycleTime));
        vec2 signal=mix(rhythmSignal.xy,vec2(irregular),lessThan(rhythmSignal.xy,vec2(0.)));
        if(atrialPattern>.5 || rhythmSignal.y<0.){
          vec2 p=vec2((position.x+.6531)/.00262,(1.28963-position.y)/.00281);
          if(rhythmSignal.y<0.) signal.y=fibrillatory(vec2(p.x,330.+.4*(p.y-450.)),cycleTime);
          if(atrialPattern>.5)signal.x=atrialPattern>1.5?fibrillatory(p,cycleTime):flutterFront(p,fract((cycleTime-.11)*5.));
        }
        dep=mix(signal.y,signal.x,upper);
        rep=(1.-upper)*rhythmSignal.z;
      }
      activation=(1.-smoothstep(.18,.58,position.y))*electricity*(1.-exposure)*vec2(dep,rep)*.65;
    `,
      )
    shader.fragmentShader =
      'uniform float region; varying vec2 activation; varying vec3 heartPosition;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        #include <map_fragment>
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.038,.063),.15);
      `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
        #include <emissivemap_fragment>
        if(region>=0.){
          vec3 relative=heartPosition-vec3(0.,-.19,0.);
          vec3 axis=region<.5?vec3(.51,-.4,.91):region<1.5?vec3(.1,-1.,-.59):vec3(1.,-.26,-.16);
          if(region==3.)axis=vec3(.38,-.31,-1.);
          if(region==4.)axis=vec3(-.88,-.48,.68);
          if(region==5.)axis=vec3(.12,-.43,1.);
          if(region==6.)axis=vec3(.5,-.52,1.);
          if(region==7.)axis=vec3(1.,.04,.42);
          float score=dot(normalize(relative),normalize(axis));
          float wall=smoothstep(region==6.?.49:region>=5.?.86:.72,.95,score)*(1.-smoothstep(-.22,.02,heartPosition.y-.2*heartPosition.x));
          float contour=1.-smoothstep(.005,.025,abs(wall-.46));
          totalEmissiveRadiance+=(wall*.38+contour*.28)*vec3(.96,.28,.015);
        }
        totalEmissiveRadiance+=activation.x*vec3(.02,.88,.36)+activation.y*vec3(.44,.09,1.);
      `,
        )
  }
  bindMotion(material, motion, moving)
  return material
}

function Model({
  clock,
  time = 0,
  electric,
  ready,
  face,
  sim,
  showNames,
  arrows,
  mapping,
  dissectable,
  region,
  vessels,
}) {
  const { scene } = useLoader(GLTFLoader, url)
  const [motion] = useState(() => ({
    ...createMotion(face),
    texture: scene.getObjectByProperty('isMesh', true).material.map,
  }))
  const reduced = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)'), [])
  const model = useMemo(() => {
    scene.updateMatrixWorld(true)
    const mesh = scene.getObjectByProperty('isMesh', true)
    const geometry = heartGeometry(mesh)
    const parts = dissectable ? divideWall(geometry) : { rear: geometry }
    return {
      ...parts,
      skin: exterior(mesh.material, motion, false),
      cover: dissectable ? exterior(mesh.material, motion, true) : null,
    }
  }, [scene, motion, dissectable])
  useEffect(
    () => () => {
      for (const part of [model.rear, model.wall, model.skin, model.cover]) part?.dispose()
    },
    [model],
  )
  // Preparar también los materiales que están ocultos al llegar al laboratorio.
  // Así la primera apertura no tiene que compilar los sombreadores durante el giro.
  const get = useThree((state) => state.get)
  useEffect(() => {
    if (!dissectable) return
    const id = requestAnimationFrame(() => {
      const { gl, scene, camera } = get()
      gl.compile(scene, camera)
    })
    return () => cancelAnimationFrame(id)
  }, [dissectable, get])
  // Los uniformes y las rutas se actualizan en useFrame, incluso al buscar en pausa.
  useEffect(() => {
    get().invalidate()
  }, [get, time, face, electric, arrows, showNames, sim, region])
  useEffect(() => clock?.subscribe(() => get().invalidate()), [clock, get])
  const lid = useRef()
  useFrame(({ invalidate }, delta) => {
    const now = clock?.now ?? time
    const f = motion.update(
      now,
      sim && heartState(sim, now),
      electric,
      face,
      delta,
      reduced.matches,
      region,
    )
    if (f !== Number(face)) invalidate()
    if (lid.current) lid.current.visible = f < 0.999
  }, -1)
  useEffect(() => {
    ready()
  }, [ready])
  const block = mapping ? (e) => e.stopPropagation() : undefined
  return (
    <group onClick={block} onPointerOver={block}>
      <mesh geometry={model.rear} material={model.skin} />
      {region != null && vessels && <Coronary geometry={model.rear} index={region} />}
      {dissectable && (
        <>
          <mesh ref={lid} frustumCulled={false} geometry={model.wall} material={model.cover} />
          <Conduction3D
            motion={motion}
            clock={clock}
            electric={electric}
            sim={sim}
            showNames={showNames}
            arrows={arrows}
            outline={model.loops[0]}
          />
        </>
      )}
    </group>
  )
}

// El navegador puede retirar el contexto 3D, por ejemplo al dejar la página en segundo
// plano. Suele devolverlo enseguida: solo si no vuelve queda la vista estática.
function useContextLoss(fail) {
  const gl = useThree((state) => state.gl)
  const get = useThree((state) => state.get)
  useEffect(() => {
    const canvas = gl.domElement
    let timer
    const wait = () => {
      clearTimeout(timer)
      timer = setTimeout(() => (document.hidden ? wait() : fail()), 3000)
    }
    const back = () => {
      clearTimeout(timer)
      get().invalidate()
    }
    canvas.addEventListener('webglcontextlost', wait)
    canvas.addEventListener('webglcontextrestored', back)
    return () => {
      clearTimeout(timer)
      canvas.removeEventListener('webglcontextlost', wait)
      canvas.removeEventListener('webglcontextrestored', back)
    }
  }, [gl, fail, get])
}

// En el teléfono el trazado sigue a la vista cuando el corazón ya salió de la pantalla: el reloj
// avanza, pero el modelo no se dibuja hasta que vuelve a aparecer.
function Rest() {
  const gl = useThree((state) => state.gl)
  const get = useThree((state) => state.get)
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const { frameloop, setFrameloop, invalidate } = get()
      const next = entries.at(-1).isIntersecting ? 'demand' : 'never'
      if (next === frameloop) return
      setFrameloop(next)
      invalidate()
    })
    observer.observe(gl.domElement)
    return () => observer.disconnect()
  }, [gl, get])
  return null
}

// En la portada la vista da la vuelta según el avance de la página. Las luces, que llegan como
// contenido, la acompañan: así parece que gira el corazón, con el brillo siempre del mismo lado.
function Tour({ turn, fail, children }) {
  useContextLoss(fail)
  // Si el equipo no alcanza a dibujar 20 cuadros por segundo, siguen las fotos.
  const late = useRef(0)
  useFrame((_, delta) => {
    late.current = delta > 0.05 ? late.current + 1 : Math.max(0, late.current - 2)
    if (late.current === 15) loadPhotos().then(fail, () => {})
  })
  const get = useThree((state) => state.get)
  useEffect(() => turn.subscribe(() => get().invalidate()), [turn, get])
  const lights = useRef()
  const seen = useRef()
  useFrame(({ camera, invalidate }, delta) => {
    seen.current = follow(seen.current ?? turn.now, turn.now, delta)
    if (seen.current !== turn.now) invalidate()
    const { azimuth, height } = pose(seen.current)
    camera.position.setFromSphericalCoords(4.65, Math.PI / 2 - height, azimuth)
    camera.lookAt(0, 0, 0)
    lights.current.rotation.y = azimuth
  })
  return <group ref={lights}>{children}</group>
}

function Camera({ controlsRef, zoom, wheel, mapping, cut, region, fail }) {
  const { camera, gl, size } = useThree()
  const get = useThree((state) => state.get)
  const orbit = useRef()
  useContextLoss(fail)
  useEffect(() => {
    const o = new OrbitControls(camera, gl.domElement)
    const invalidate = get().invalidate
    const redraw = () => invalidate()
    o.addEventListener('change', redraw)
    o.enablePan = false
    o.addEventListener('start', () => cancelAnimationFrame(o.flight))
    o.enableZoom = zoom
    o.minDistance = 2.6
    o.maxDistance = 8
    o.rotateSpeed = 0.78
    o.enableDamping = true
    orbit.current = o
    if (controlsRef) controlsRef.current = o
    return () => {
      cancelAnimationFrame(o.flight)
      o.removeEventListener('change', redraw)
      o.dispose()
      if (controlsRef) controlsRef.current = null
    }
  }, [camera, gl, controlsRef, zoom, get])
  useEffect(() => {
    // Dentro de una página la rueda la desplaza. Con Ctrl, o al pellizcar el panel táctil, acerca.
    if (wheel) return
    const holder = gl.domElement.parentElement
    const pass = (e) => {
      if (!e.ctrlKey && !e.metaKey) e.stopPropagation()
    }
    const options = { capture: true, passive: true }
    holder.addEventListener('wheel', pass, options)
    return () => holder.removeEventListener('wheel', pass, options)
  }, [gl, wheel])
  useEffect(() => {
    const o = orbit.current
    o.minDistance = mapping ? 3.65 : 2.6
    const distance = mapping ? 6.6 : 4.65
    camera.position.normalize().multiplyScalar(distance)
    if (mapping && Math.abs(camera.position.z / distance) > 0.999)
      camera.position.set(0.6, -5.05, 4.18).setLength(distance)
    o.position0.set(0, 0, distance)
    o.update()
  }, [mapping, camera, controlsRef, zoom, gl])
  useEffect(() => {
    if (region != null) orient(orbit.current, 'wall' + region)
  }, [region])
  useEffect(() => {
    // Al abrir desde la parte posterior se vuelve de forma gradual. Un giro
    // anterior u oblicuo y el zoom elegidos por el estudiante se conservan.
    const controls = orbit.current
    if (cut && controls.object.position.clone().normalize().z < 0.35) orient(controls, 'frontal')
  }, [cut])
  useEffect(() => {
    // La cámara se lee del estado para ajustar el campo visual sin mutar el valor del hook.
    const view = get().camera
    // El corte se encuadra completo también en cajas angostas.
    const fit = Math.max(1.02, (0.76 * size.height) / Math.max(1, size.width)) / 4.65
    view.fov = mapping
      ? (2 * Math.atan(0.43 * Math.max(1, size.height / size.width)) * 180) / Math.PI
      : zoom
        ? (2 * Math.atan(fit) * 180) / Math.PI
        : 26
    view.updateProjectionMatrix()
  }, [get, mapping, zoom, size.width, size.height])
  useFrame(() => orbit.current?.update())
}

// turn es el avance de la portada. Con él la vista sigue a la página y no se arrastra.
export default function Scene({ controlsRef, probes, cut, wheel, fail, turn, ...props }) {
  // La descarga fallida queda guardada: se olvida para que otra visita pueda repetirla.
  const forget = () => {
    useLoader.clear(GLTFLoader, url)
    fail()
  }
  const lights = (
    <>
      <directionalLight position={[-3, 4, 4]} intensity={2.25} />
      <directionalLight position={[3, 1, -2]} color="#ffd9dd" intensity={3} />
      <directionalLight position={[2, -2, 3]} color="#ffdded" intensity={0.94} />
    </>
  )
  return (
    <SceneBoundary onFail={forget}>
      <Canvas
        frameloop="demand"
        dpr={turn ? [1, 2] : [controlsRef ? 2 : 1, 2.5]}
        camera={{ fov: 26, position: [0, 0, 4.65] }}
        gl={{ alpha: true, antialias: true }}
        // El lienzo de la portada se agranda con un estilo: su tamaño real no cambia.
        resize={turn && { offsetSize: true, scroll: false }}
      >
        <Rest />
        <ambientLight intensity={1.82} />
        {turn ? (
          <Tour turn={turn} fail={fail}>
            {lights}
          </Tour>
        ) : (
          <>
            {lights}
            <Camera
              fail={fail}
              region={props.region}
              mapping={!!probes}
              controlsRef={controlsRef}
              zoom={!!controlsRef}
              wheel={wheel}
              cut={!!cut}
            />
          </>
        )}
        <Model
          dissectable={!!controlsRef && props.region == null}
          {...props}
          mapping={!!probes}
          face={!!cut}
        />
        {probes && <LeadMap {...probes} clock={props.clock} />}
      </Canvas>
    </SceneBoundary>
  )
}
