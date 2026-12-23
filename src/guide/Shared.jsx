import { useId, useRef } from 'react'
import { Maximize2, X } from 'lucide-react'

export function Heading({ title, children, action }) {
  return (
    <div className="between title-row guide-heading">
      <div>
        <h1>{title}</h1>
        {children && <p>{children}</p>}
      </div>
      {action}
    </div>
  )
}

// Papel milimetrado desde la altura indicada. Cubre de sobra: lo que sale del dibujo no se ve.
export function Grid({ size = 10, top = 0 }) {
  const id = useId()
  const major = size * 5
  return (
    <>
      <defs>
        <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse">
          <path d={'M' + size + ' 0H0V' + size} stroke="#f3d6dd" fill="none" strokeWidth={size * 0.1} />
        </pattern>
        <pattern id={id + 'big'} width={major} height={major} patternUnits="userSpaceOnUse">
          <rect width={major} height={major} fill={'url(#' + id + ')'} />
          <path
            d={'M' + major + ' 0H0V' + major}
            stroke="#e2acba"
            fill="none"
            strokeWidth={size * 0.14}
          />
        </pattern>
      </defs>
      <rect y={top} width="100%" height="200%" fill={'url(#' + id + 'big)'} />
    </>
  )
}

// Con las medidas de la imagen se reserva su espacio antes de que cargue.
export function Zoom({ src, alt, size: [width, height] }) {
  const ref = useRef(null)
  const picture = (
    <img loading="lazy" decoding="async" src={src} alt={alt} width={width} height={height} />
  )
  return (
    <>
      <button
        className="zoom"
        style={{ '--w': width, '--h': height }}
        onClick={() => ref.current.showModal()}
        aria-label={'Ampliar ' + alt}
      >
        {picture}
        <Maximize2 size={17} />
      </button>
      <dialog
        className="zoom-dialog"
        ref={ref}
        aria-label={alt}
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close()
        }}
      >
        <div className="between">
          <strong>{alt}</strong>
          <button className="icon-btn" aria-label="Cerrar" onClick={() => ref.current.close()}>
            <X />
          </button>
        </div>
        <div className="zoom-area" role="group" aria-label={alt} tabIndex={0}>
          {picture}
        </div>
      </dialog>
    </>
  )
}

// La guía conserva la misma posición del selector al cambiar de lección. Solo es una
// navegación si cada paso es un enlace.
export function Steps({ label, items, active, onSelect }) {
  const links = !onSelect
  const Box = links ? 'nav' : 'div'
  return (
    <Box
      className="sheet reading-steps lesson-steps"
      role={links ? undefined : 'group'}
      aria-label={label}
    >
      <p className="kicker">{label}</p>
      <div>
        {items.map(([name, href], i) => {
          const content = (
            <>
              <b aria-hidden="true">{i + 1}</b>
              {name}
            </>
          )
          return href ? (
            <a key={name} href={'#' + href} aria-current={active === i ? 'step' : undefined}>
              {content}
            </a>
          ) : (
            <button key={name} aria-pressed={active === i} onClick={() => onSelect(i)}>
              {content}
            </button>
          )
        })}
      </div>
    </Box>
  )
}
export function AnalysisSteps({ active }) {
  return (
    <Steps
      label="Análisis inicial"
      active={active}
      items={[
        ['Ritmo', 'analisis-inicial'],
        ['Frecuencia', 'frecuencia'],
        ['Eje eléctrico', 'eje'],
      ]}
    />
  )
}
