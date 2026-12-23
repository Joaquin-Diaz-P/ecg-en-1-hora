import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Rotate3D } from 'lucide-react'
import SceneBoundary from './SceneBoundary'
// La prueba crea un contexto WebGL, así que se hace una vez y solo en páginas con modelo.
let webgl
function supports3D() {
  if (webgl === undefined) {
    const context = document.createElement('canvas').getContext('webgl2')
    webgl = !!context
    context?.getExtension('WEBGL_lose_context')?.loseContext()
  }
  return webgl
}
const load = () => lazy(() => import('./Scene'))
let Scene = load()

// fallback reemplaza el modelo si no hay WebGL. Mientras carga se ve la imagen fija.
export default function Heart({ onFail, fallback, ...props }) {
  const [status, setStatus] = useState(() => (supports3D() ? 'loading' : 'failed'))
  const ready = useCallback(() => setStatus('ready'), [])
  const fail = useCallback(() => setStatus('failed'), [])
  // Si se cortó la descarga, la próxima visita vuelve a pedirla.
  const lost = useCallback(() => {
    Scene = load()
    fail()
  }, [fail])
  const failed = status === 'failed'
  useEffect(() => {
    if (failed) onFail?.()
  }, [failed, onFail])
  return (
    <div className={'heart-render ' + status}>
      <div className="heart-canvas">
        {failed && fallback
          ? fallback
          : status !== 'ready' && <img src="heart.webp" alt="Vista anterior del corazón" />}
        {!failed && (
          <SceneBoundary onFail={lost}>
            <Suspense fallback={null}>
              <Scene {...props} ready={ready} fail={fail} />
            </Suspense>
          </SceneBoundary>
        )}
      </div>
      <span className="drag-tip">
        {failed ? (
          fallback ? (
            'Esquema 2D'
          ) : (
            'Vista estática · 3D no disponible'
          )
        ) : status === 'loading' ? (
          'Cargando modelo…'
        ) : (
          <>
            <Rotate3D size={17} /> Arrastra para girar
          </>
        )}
      </span>
    </div>
  )
}
