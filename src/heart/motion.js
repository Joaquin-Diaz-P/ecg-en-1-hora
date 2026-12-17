import { Matrix4, Vector3, Vector4 } from 'three'
const smooth = (a, b, x) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return k * k * (3 - 2 * k)
}
export function createMotion(open) {
  const pose = new Matrix4(),
    offset = new Vector3()
  const uniforms = {
    atrialBeat: { value: 0 },
    ventricularBeat: { value: 0 },
    wallPose: { value: pose },
    exposure: { value: open ? 1 : 0 },
    rhythmSignal: { value: new Vector4(0, 0, 0, 0) },
    region: { value: -1 },
    atrialPattern: { value: 0 },
    atrialPeriod: { value: 1 },
    cycleTime: { value: 0 },
    electricity: { value: 0 },
  }
  let progress = open ? 1 : 0
  return {
    uniforms,
    update(time, rhythm, electric, target, delta, reduced, region) {
      uniforms.region.value = region ?? -1
      uniforms.atrialPattern.value = rhythm?.fib ? 2 : rhythm?.flutter ? 1 : 0
      uniforms.atrialPeriod.value = rhythm?.duration ?? 1
      const a = rhythm?.atrial ?? time - 0.06
      const v = rhythm ? rhythm.ventricular * Math.max(1, 0.475 / rhythm.rr) : time - 0.22
      uniforms.atrialBeat.value = rhythm?.fib ? 0 : smooth(0.045, 0.13, a) * (1 - smooth(0.14, 0.255, a))
      uniforms.ventricularBeat.value = rhythm?.vf
        ? 0
        : smooth(0.045, 0.215, v) * (1 - smooth(0.24, 0.46, v))
      const signal = uniforms.rhythmSignal.value
      if (rhythm?.surface) signal.set(...rhythm.surface, 1)
      else signal.set(0, 0, 0, 0)
      uniforms.cycleTime.value = time
      uniforms.electricity.value = electric ? 1 : 0
      const step = Math.min(delta, 0.06) / 0.95
      progress = reduced ? Number(target) : Math.min(1, Math.max(0, progress + (target ? step : -step)))
      const f = smooth(0, 1, progress)
      uniforms.exposure.value = f
      // Primero se levanta la pared en dirección anterior. Luego gira hacia
      // la derecha y se aparta. El cierre recorre la misma curva.
      const angle = 1.27 * smooth(0.04, 1, progress)
      const lift = 0.31 * smooth(0, 0.52, progress)
      pose.makeRotationY(angle)
      offset.set(-0.46, 0, -0.16).applyMatrix4(pose)
      offset.x += 0.46 + 0.92 * smooth(0.22, 1, progress)
      offset.z += 0.16 + lift
      pose.setPosition(offset)
      return f
    },
  }
}

// La misma deformación en coordenadas de escena mantiene juntas las costuras
// incluso cuando las piezas tienen sistemas de coordenadas locales distintos.
export function bindMotion(material, motion, moving = false) {
  const original = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key + '-heart-motion-' + moving
  material.onBeforeCompile = (shader, renderer) => {
    original.call(material, shader, renderer)
    Object.assign(shader.uniforms, motion.uniforms)
    shader.vertexShader =
      `
    uniform float atrialBeat, ventricularBeat, exposure, cycleTime, electricity;
    uniform mat4 wallPose;
   ` +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
    vec4 rest=modelMatrix*vec4(transformed,1.);
    float level=rest.y-.145*rest.x;
    float atrium=smoothstep(-.05,.115,level);
    float fraction=mix(ventricularBeat,atrialBeat,atrium)*(1.-smoothstep(.17,.58,rest.y));
    float twist=-.115*ventricularBeat*(1.-atrium)*(.42-level);
    mat2 torsion=mat2(cos(twist),sin(twist),-sin(twist),cos(twist));
    rest.xz=torsion*(rest.xz-vec2(.035,0.))*(1.-.102*fraction)+vec2(.035,0.);
    rest.y+=(.08-level)*.067*fraction;
    ${moving ? 'rest=wallPose*rest;' : ''}
    vec4 mvPosition=viewMatrix*rest;
    ${
      moving
        ? `
    // La pieza sale del encuadre también en vistas oblicuas y panorámicas.
    float halfWidth=length(cameraPosition)/projectionMatrix[0][0];
    mvPosition.x+=smoothstep(.45,1.,exposure)*(halfWidth+1.3);
    `
        : ''
    }
    gl_Position=projectionMatrix*mvPosition;
   `,
      )
    if (moving)
      shader.vertexShader = shader.vertexShader.replace(
        '#include <defaultnormal_vertex>',
        `
    #include <defaultnormal_vertex>
    mat3 rotation=mat3(viewMatrix)*mat3(wallPose)*transpose(mat3(viewMatrix));
    transformedNormal=rotation*transformedNormal;
    #ifdef USE_TANGENT
      transformedTangent=rotation*transformedTangent;
    #endif
   `,
      )
  }
}
