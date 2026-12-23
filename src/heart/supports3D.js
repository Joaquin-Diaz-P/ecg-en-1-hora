// La prueba crea un contexto WebGL, así que se hace una vez y solo en páginas con modelo.
// Con smooth se exige tarjeta gráfica: sin ella el procesador dibuja el 3D, pero a tirones.
const software = /swiftshader|llvmpipe|softpipe|software|basic render/i
const results = {}
export default function supports3D(smooth = false) {
  results[smooth] ??= test(smooth)
  return results[smooth]
}
function test(smooth) {
  const context = document
    .createElement('canvas')
    .getContext('webgl2', { failIfMajorPerformanceCaveat: smooth })
  if (!context) return false
  const names = context.getExtension('WEBGL_debug_renderer_info')
  const name = context.getParameter(names ? names.UNMASKED_RENDERER_WEBGL : context.RENDERER)
  context.getExtension('WEBGL_lose_context')?.loseContext()
  return !smooth || !software.test(name)
}
