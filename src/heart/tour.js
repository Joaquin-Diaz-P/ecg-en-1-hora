// Recorrido de la portada. El avance es 0 arriba de la página y 1 cuando el corazón, que
// estaba fijo, se suelta y sigue con ella. En ese tramo da una vuelta completa.
const limit = (x) => Math.min(1, Math.max(0, x))
export const ease = (x) => limit(x) ** 2 * (3 - 2 * limit(x))

// Desde dónde se mira: de frente, por la izquierda del paciente, por detrás, por la derecha
// y otra vez de frente. De perfil la vista baja o sube un poco, para que no sea un giro plano.
export function pose(progress) {
  const azimuth = progress * 2 * Math.PI
  return { azimuth, height: -0.2 * Math.sin(azimuth) }
}

// El giro alcanza la posición de la página con un poco de inercia. delta va en segundos.
export function follow(seen, goal, delta) {
  const next = goal + (seen - goal) * Math.exp(-9 * Math.min(delta, 0.06))
  return Math.abs(goal - next) < 0.0002 ? goal : next
}

// Pulso de la portada a lo largo del ciclo: sube a 1 en plena sístole.
export const beat = (t) => Math.exp(-(((t - 0.33) / 0.075) ** 2))

// La misma vuelta en fotos, para los equipos sin tarjeta gráfica: scripts/giro.mjs las toma y
// las reúne en giro.webp, por filas.
export const photos = { count: 72, columns: 9, width: 320, height: 480 }
