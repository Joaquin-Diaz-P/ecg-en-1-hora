// Control deslizante. La pista se rellena hasta el valor, salvo en escalas sin origen.
export default function Slider({ min, max, value, plain = false, className = '', ...props }) {
  return (
    <input
      type="range"
      className={('slider ' + (plain ? 'plain ' : '') + className).trim()}
      style={{ '--v': (value - min) / (max - min) }}
      min={min}
      max={max}
      value={value}
      {...props}
    />
  )
}
