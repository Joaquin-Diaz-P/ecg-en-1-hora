import { Component, lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Rotate3D } from 'lucide-react'
function supports3D() {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2')
  context?.getExtension('WEBGL_lose_context')?.loseContext()
  return !!context
}
const supported = supports3D()
const Scene = lazy(() => import('./Scene'))

class SceneBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onFail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

// poster reemplaza la imagen fija mientras carga o si no hay WebGL.
export default function Heart({ onFail, poster, ...props }) {
  const [status, setStatus] = useState(supported ? 'loading' : 'failed')
  const ready = useCallback(() => setStatus('ready'), [])
  const fail = useCallback(() => {
    setStatus('failed')
    onFail?.()
  }, [onFail])
  useEffect(() => {
    if (!supported) onFail?.()
  }, [onFail])
  return (
    <div className={'heart-render ' + status}>
      {status !== 'ready' &&
        (poster ? (
          <div className="poster">{poster}</div>
        ) : (
          <img className="poster" src="heart.webp" alt="Vista anterior del corazón" />
        ))}
      {supported && status !== 'failed' && (
        <SceneBoundary onFail={fail}>
          <Suspense fallback={null}>
            <Scene {...props} ready={ready} fail={fail} />
          </Suspense>
        </SceneBoundary>
      )}
      <span className="drag-tip">
        {status === 'failed' ? (
          poster ? (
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
