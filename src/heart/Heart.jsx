import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Rotate3D } from 'lucide-react'
import Photos from './Photos'
import SceneBoundary from './SceneBoundary'
import supports3D from './supports3D'
const load = () => lazy(() => import('./Scene'))
let Scene = load()

// fallback reemplaza el modelo si no hay WebGL. Mientras carga se ve la imagen fija.
// Con turn, el avance de la portada, el corazón gira con la página: si el equipo no puede
// dibujarlo con fluidez, la vuelta se muestra en fotos.
export default function Heart({ onFail, fallback, ...props }) {
  const { clock, turn } = props
  const [status, setStatus] = useState(() => (supports3D(!!turn) ? 'loading' : 'failed'))
  const ready = useCallback(() => setStatus('ready'), [])
  const fail = useCallback(() => setStatus('failed'), [])
  // Si se cortó la descarga, la próxima visita vuelve a pedirla.
  const lost = useCallback(() => {
    Scene = load()
    fail()
  }, [fail])
  const failed = status === 'failed'
  const photos = failed && !!turn
  useEffect(() => {
    if (failed) onFail?.()
  }, [failed, onFail])
  return (
    <div className={'heart-render ' + status + (photos ? ' photos' : '')}>
      <div className="heart-canvas">
        {photos ? (
          <Photos clock={clock} turn={turn} />
        ) : failed && fallback ? (
          fallback
        ) : (
          status !== 'ready' && <img src="heart.webp" alt="Vista anterior del corazón" />
        )}
        {!failed && (
          <SceneBoundary onFail={lost}>
            <Suspense fallback={null}>
              <Scene {...props} ready={ready} fail={fail} />
            </Suspense>
          </SceneBoundary>
        )}
      </div>
      <span className="drag-tip">
        {failed && !photos ? (
          fallback ? (
            'Esquema 2D'
          ) : (
            'Vista estática · 3D no disponible'
          )
        ) : status === 'loading' ? (
          'Cargando modelo…'
        ) : (
          <>
            <Rotate3D size={17} /> {turn ? 'Baja para girar' : 'Arrastra para girar'}
          </>
        )}
      </span>
    </div>
  )
}
