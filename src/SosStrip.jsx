// SOS en morse escrito como un ECG: tres complejos angostos, tres anchos y tres angostos.
const narrow = 'h13l3 5 5 -47 5 55 4 -13h12'
const wide = 'h10c7 0 9 -40 19 -40s9 58 20 58 10 -18 19 -18h8'
const letters = [
  [narrow.repeat(3), 'S', 87],
  [wide.repeat(3), 'O', 288],
  [narrow.repeat(3), 'S', 489],
]
export default function SosStrip() {
  return (
    <svg className="sos-strip" viewBox="0 0 576 96" role="img" aria-label="SOS en clave morse, dibujado como un ECG">
      <path
        d={'M0 56h24' + letters.map(([path]) => path).join('h24') + 'h24'}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {letters.map(([, letter, x]) => (
        <text key={x} x={x} y="93" textAnchor="middle">
          {letter}
        </text>
      ))}
    </svg>
  )
}
