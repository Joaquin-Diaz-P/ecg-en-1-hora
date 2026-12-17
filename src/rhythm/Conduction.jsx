import { useId } from 'react'
import { points } from './engine'

// Trazos del sistema de conducción sobre el dibujo base (coordenadas del recorte 520 × 780).
const paths = {
  his: 'M143 440 C144 412 152 396 172 392 C192 390 205 402 214 418 C232 440 252 452 262 470',
  left: 'M262 470 C268 492 274 515 284 538',
  anterior: 'M284 538 C300 556 330 568 365 563 C395 556 415 525 428 478',
  posterior:
    'M284 538 C292 600 304 660 330 712 C360 735 400 720 440 700 C470 670 480 610 474 540 C468 490 450 460 432 440',
  right:
    'M262 470 C272 540 285 600 300 660 C312 700 318 730 296 735 C250 735 200 710 160 680 C120 645 95 600 80 545',
}
// Vías internodales y haz de Bachmann sobre las flechas amarillas del dibujo: [trazo, inicio, duración] en segundos.
const tracts = [
  ['M93 368 C110 352 120 346 128 345 Q150 352 166 380', 0, 0.03],
  ['M92 402 Q100 418 128 422', 0, 0.035],
  ['M66 414 C62 440 66 462 75 472 Q90 485 114 490', 0, 0.045],
  ['M93 368 C120 340 160 322 230 316 C290 312 340 318 377 342', 0, 0.055],
  ['M190 322 C230 326 290 334 335 358', 0.02, 0.045],
]
const loops = {
  flutter: 'M193 450 A58 60 0 1 0 77 450 A58 60 0 1 0 193 450',
  avnrt: 'M126 430 A20 20 0 1 0 166 430 A20 20 0 1 0 126 430',
  reentry:
    'M143 440 C144 412 152 396 172 392 C192 390 205 402 214 418 C240 452 262 480 284 538 C300 620 320 690 360 720 C420 735 470 680 476 600 C480 520 470 460 462 428 C440 360 330 330 230 350 C190 360 155 395 143 440',
  scar: 'M356 600 A34 48 0 1 0 424 600 A34 48 0 1 0 356 600',
}
// Contornos ajustados al dibujo: aurículas sobre los anillos AV y ventrículos bajo ellos.
const regions = {
  atria:
    'M40 470 L45 400 62 330 75 298 125 268 230 262 345 282 410 300 450 335 470 385 470 410 430 412 395 425 340 455 290 475 240 455 200 430 170 450 135 500 90 520 52 520 Z',
  ventricles:
    'M52 522 L90 524 135 502 170 452 200 432 240 458 290 478 340 457 395 428 430 414 472 412 490 450 498 520 500 620 492 688 468 722 430 742 350 755 250 745 172 710 108 668 64 600 48 540 Z',
}
const green = '#12b76a'
const violet = '#8b5cf6'
const gold = '#ffd54a'

const wrap = (t, d) => ((t % d) + d) % d
const at = (from) => (typeof from === 'string' ? points[from] : from) || points.SA
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

function Wavelets({ t, box, every, life, size, seed }) {
  const [x0, y0, x1, y1] = box
  const first = Math.floor(t / every)
  return Array.from({ length: Math.ceil(life / every) + 1 }, (_, k) => {
    const n = first - k
    const age = t - n * every
    if (age < 0 || age > life) return null
    const x = x0 + (x1 - x0) * hash(n + seed),
      y = y0 + (y1 - y0) * hash(n * 1.7 + seed + 9)
    const k2 = age / life
    return (
      <circle
        key={n}
        cx={x}
        cy={y}
        r={size * (0.25 + k2)}
        fill={green}
        fillOpacity={0.3 * (1 - k2)}
        stroke={green}
        strokeWidth="7"
        strokeOpacity={1 - k2}
      />
    )
  })
}

function Cross({ x, y, opacity }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ')'} opacity={opacity}>
      <circle r="21" fill="white" stroke="#d92d20" strokeWidth="4" />
      <path d="M-9-9 9 9M9-9-9 9" stroke="#d92d20" strokeWidth="5" strokeLinecap="round" />
    </g>
  )
}

function Pills({ sim }) {
  return sim.labels.map(([text, x, y]) => (
    <g key={text} className="conduction-label" transform={'translate(' + x + ' ' + y + ')'}>
      <rect x={-text.length * 6.4 - 12} y="-19" width={text.length * 12.8 + 24} height="38" rx="19" />
      <text textAnchor="middle" y="7">
        {text}
      </text>
    </g>
  ))
}

export default function Conduction({ sim, time, labels = true }) {
  const id = useId()
  const d = sim.duration
  const t = wrap(time, d)
  const age = (t0) => wrap(t - t0, d)
  const layers = []
  // Despolarización auricular: el frente nace en el origen de cada P y deja la aurícula activada hasta el PR.
  for (const [i, p] of sim.atria.entries()) {
    const a = age(p.t)
    const span = p.kind === 'retro' ? 0.08 : 0.1
    if (a > span + 0.2) continue
    const [x, y] = at(p.from)
    if (p.from === 'SA' && a < 0.08)
      layers.push(
        <circle key={'sa' + i} cx={x} cy={y} r={16 + 60 * a} fill={gold} opacity={0.9 - 9 * a} />,
      )
    if (p.exit === false) continue
    if (labels && p.from === 'SA')
      for (const [j, [d, start, length]] of tracts.entries()) {
        const k = (a - start) / length
        // Borde blanco para separar el impulso de las flechas amarillas del dibujo.
        if (k > 0 && k < 1.6)
          layers.push(
            <g
              key={'t' + i + j}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={Math.min(1, k) + ' 1'}
              opacity={k < 1 ? 1 : (1.6 - k) / 0.6}
            >
              <path d={d} pathLength="1" stroke="white" strokeWidth="17" opacity=".9" />
              <path d={d} pathLength="1" stroke={green} strokeWidth="9" />
            </g>,
          )
      }
    const k = Math.min(1, a / span)
    const front = 1 - (1 - k) ** 2
    const r = 15 + 420 * front
    layers.push(
      <g
        key={'p' + i}
        clipPath={'url(#' + id + 'atria)'}
        opacity={a < span ? 1 : Math.max(0, 1 - (a - span) / 0.2)}
      >
        <circle cx={x} cy={y} r={r} fill={green} fillOpacity=".3" />
        {a < span && (
          <circle cx={x} cy={y} r={r} fill="none" stroke="white" strokeWidth="22" strokeOpacity=".75" />
        )}
        {a < span && <circle cx={x} cy={y} r={r} fill="none" stroke={green} strokeWidth="12" />}
      </g>,
    )
  }
  for (const [i, v] of sim.ventricles.entries()) {
    const a = age(v.t)
    const early = wrap(v.t - t, d)
    // Paso por el nodo AV y el haz de His antes del QRS.
    if (v.av && wrap(t - v.av[0], d) < v.av[1] - v.av[0] + 0.03)
      layers.push(
        <circle
          key={'av' + i}
          cx={points.AV[0]}
          cy={points.AV[1]}
          r="17"
          fill={gold}
          opacity=".95"
          className="pulse"
        />,
      )
    if ((v.via === 'his' || v.via === 'junction') && early < 0.035) {
      const k = 1 - early / 0.035
      layers.push(
        <path
          key={'his' + i}
          d={paths.his}
          pathLength="1"
          strokeDasharray={k + ' 1'}
          stroke={gold}
          strokeWidth="11"
          fill="none"
          strokeLinecap="round"
        />,
      )
    }
    if (a > v.qt + 0.08) continue
    if ((v.via === 'his' || v.via === 'junction') && a < 0.06) {
      const k = Math.min(1, a / 0.035)
      for (const name of ['his', 'left', 'anterior', 'posterior', 'right'])
        layers.push(
          <path
            key={name + i}
            d={paths[name]}
            pathLength="1"
            strokeDasharray={(name === 'his' ? 1 : k) + ' 1'}
            stroke={gold}
            strokeWidth="9"
            fill="none"
            strokeLinecap="round"
            opacity={a < 0.035 ? 1 : 1 - (a - 0.035) / 0.025}
          />,
        )
    }
    const [x, y] = v.via === 'his' || v.via === 'junction' ? points.SEPTUM : at(v.from)
    if (a < v.dur + 0.05) {
      const k = Math.min(1, a / v.dur)
      layers.push(
        <circle
          key={'q' + i}
          cx={x}
          cy={y}
          r={25 + (v.wide ? 430 : 360) * k}
          fill={'url(#' + id + 'front)'}
          clipPath={'url(#' + id + 'ventricles)'}
        />,
      )
    }
    // El tejido despolarizado queda verde hasta que la onda T lo repolariza.
    const held = a < v.dur ? a / v.dur : Math.max(0, 1 - (a - v.dur) / (v.qt - v.dur))
    const repol = v.hasT && a > v.tStart && a < v.qt
      ? Math.sin(Math.PI * (a - v.tStart) / (v.qt - v.tStart))
      : 0
    layers.push(
      <path key={'h' + i} d={regions.ventricles} fill={green} opacity={0.16 * held} />,
      <path key={'r' + i} d={regions.ventricles} fill={violet} opacity={0.34 * repol} />,
    )
  }
  if (sim.atrialMode === 'fib')
    layers.push(
      <g key="fib" clipPath={'url(#' + id + 'atria)'}>
        <Wavelets t={t} box={[50, 300, 470, 500]} every={0.022} life={0.18} size={46} seed={sim.seed} />
      </g>,
    )
  if (sim.atrialMode === 'flutter') {
    const k = (wrap(t - sim.loop.offset, 0.2) / 0.2 - 0.2) / 0.5
    if (k >= 0 && k <= 1)
      layers.push(
        <g key="fl" clipPath={'url(#' + id + 'atria)'}>
          <circle cx="171" cy="365" r={k * 284} stroke={green} strokeWidth="16" fill="none" />
        </g>,
      )
  }
  if (sim.ventMode === 'vf')
    layers.push(
      <g key="vf" clipPath={'url(#' + id + 'ventricles)'}>
        <path d={regions.ventricles} fill={green} opacity=".1" />
        <Wavelets t={t} box={[70, 450, 500, 760]} every={0.022} life={0.2} size={58} seed={sim.seed} />
      </g>,
    )
  if (sim.loop) {
    const { name, period, offset = 0 } = sim.loop
    const k = wrap(t - offset, period) / period
    const route = name === 'orthodromic' || name === 'antidromic' ? 'reentry' : name
    layers.push(
      <g key="loop" fill="none" strokeLinecap="round">
        {name === 'scar' && <ellipse cx="392" cy="604" rx="22" ry="34" fill="#5d4a52" opacity=".55" />}
        {labels && <path d={loops[route]} stroke="white" strokeWidth="9" opacity=".7" />}
        {labels && (
          <path d={loops[route]} stroke={green} strokeWidth="4" strokeDasharray="7 9" opacity=".9" />
        )}
        <path
          d={loops[route]}
          pathLength="1"
          stroke={green}
          strokeWidth="11"
          strokeDasharray="0.1 0.9"
          strokeDashoffset={name === 'antidromic' ? k : -k}
        />
      </g>,
    )
  }
  if (
    sim.atria.some((p) => p.kind === 'retro' && p.from === points.KENT) ||
    sim.ventricles.some((v) => v.via === 'kent')
  )
    layers.push(
      <path
        key="kent"
        d="M454 404 L470 452"
        stroke="#0b7a4b"
        strokeWidth="13"
        strokeLinecap="round"
        opacity=".8"
      />,
    )
  const foci = [...sim.atria, ...sim.ventricles].filter(
    (e) => Array.isArray(e.from) && e.from !== points.KENT,
  )
  for (const [x, y] of new Set(foci.map((e) => e.from)))
    layers.push(
      <g key={'f' + x + y} transform={'translate(' + x + ' ' + y + ')'}>
        <circle r="10" fill="white" stroke={green} strokeWidth="4" />
        <circle r="4" fill={green} />
      </g>,
    )
  for (const [i, b] of sim.blocked.entries()) {
    const a = age(b.t)
    if (a > 0.45) continue
    const [x, y] = b.at === 'SA' ? [104, 404] : b.at === 'HIS' ? [204, 404] : points.AV
    layers.push(
      <Cross
        key={'b' + i}
        x={x}
        y={y}
        opacity={b.quiet ? 0.65 * (1 - a / 0.45) : 1 - (a / 0.45) ** 3}
      />,
    )
  }
  return (
    <svg
      className="conduction"
      viewBox="0 0 520 780"
      role="img"
      aria-label="Esquema animado de la conducción eléctrica"
    >
      <defs>
        <radialGradient id={id + 'front'}>
          <stop offset="0" stopColor={green} stopOpacity=".05" />
          <stop offset=".72" stopColor={green} stopOpacity=".2" />
          <stop offset=".93" stopColor={green} stopOpacity=".75" />
          <stop offset="1" stopColor={green} stopOpacity="0" />
        </radialGradient>
        <clipPath id={id + 'atria'}>
          <path d={regions.atria} />
        </clipPath>
        <clipPath id={id + 'ventricles'}>
          <path d={regions.ventricles} />
        </clipPath>
      </defs>
      <image href="arrhythmias/base-heart.jpg" width="520" height="780" />
      <g>{layers}</g>
      {labels && <Pills sim={sim} />}
    </svg>
  )
}
