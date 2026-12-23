// El eje horizontal usa ms. La referencia de comparación conserva el mismo origen.
export const basic = ['P', 'PR', 'QRS', 'ST', 'T', 'U']
export const more = ['Q', 'R', 'S', 'R′', 'J', 'QT', 'QTc', 'RR', 'segPR', 'TP']
// Selector agrupado: [título, pista breve, partes]. Ondas, segmentos e intervalos se estudian por separado.
export const groups = [
  ['Ondas', 'Deflexiones del trazado', ['P', 'QRS', 'T', 'U']],
  ['Segmentos', 'Línea entre dos ondas', ['segPR', 'ST', 'TP']],
  ['Intervalos', 'Incluyen ondas y segmentos', ['PR', 'QT', 'QTc', 'RR']],
  ['Dentro del QRS', 'Componentes y punto J', ['Q', 'R', 'S', 'R′', 'J']],
]
// Partes con apuntes propios en WaveNotes.
export const noted = ['P', 'PR', 'QRS', 'ST', 'T', 'U', 'QTc']
export const names = {
  P: 'Onda P',
  PR: 'Intervalo PR',
  QRS: 'Complejo QRS',
  ST: 'Segmento ST',
  T: 'Onda T',
  U: 'Onda U',
  Q: 'Onda Q',
  R: 'Onda R',
  S: 'Onda S',
  'R′': 'Onda R′',
  J: 'Punto J',
  QT: 'Intervalo QT',
  QTc: 'QT corregido',
  RR: 'Intervalo RR',
  segPR: 'Segmento PR',
  TP: 'Segmento TP',
}
export const variants = {
  P: ['P alta', 'P ancha y mellada', 'P invertida'],
  PR: ['PR prolongado'],
  QRS: ['QRS ancho', 'Q profunda', 'QS', 'R′'],
  ST: ['Supradesnivel', 'Infradesnivel'],
  T: ['T invertida', 'T puntiaguda', 'T hiperaguda'],
  U: ['Sin onda U'],
}
export function wave(variant = '') {
  const delay = variant === 'PR prolongado' ? 100 : 0
  const pEnd = variant === 'P ancha y mellada' ? 240 : 190
  const p =
    {
      'P alta': 'Q120 300 135 201 Q145 154 155 201 Q170 300 190 300',
      'P ancha y mellada': 'C125 300 132 213 170 267 C208 213 215 300 240 300',
      'P invertida': 'C125 300 128 373 155 344 Q173 300 190 300',
    }[variant] || 'C120 300 122 255 145 255 S170 300 190 300'
  const wide = variant === 'QRS ancho',
    extra = variant === 'R′',
    deep = variant === 'Q profunda',
    qs = variant === 'QS'
  const j = wide || extra ? 410 : deep ? 356 : qs ? 344 : 350
  const level = variant === 'Supradesnivel' ? 224 : variant === 'Infradesnivel' ? 366 : 300
  const complex = extra
    ? 'L278 177 305 389 353 70 410 300'
    : wide
      ? 'L285 334 322 68 375 388 410 300'
      : qs
        ? 'C267 300 271 312 278 382 L284 448 Q287 465 290 447 L301 331 Q305 300 344 300'
        : deep
          ? 'L268 317 281 429 Q284 443 287 427 L306 300 320 213 338 324 356 300'
          : 'L277 333 300 68 326 373 350 ' + level
  const t =
    {
      'T invertida': 'C490 300 500 408 554 408 S620 300 650 300',
      'T puntiaguda': 'C510 300 526 202 551 127 Q557 110 563 127 C585 202 592 300 650 300',
      'T hiperaguda': 'C466 300 469 96 559 96 C632 96 617 300 650 300',
    }[variant] ||
    'C485 ' +
      level +
      ' 528 ' +
      (level - 75) +
      ' 565 ' +
      (level - 75) +
      ' C613 ' +
      (level - 75) +
      ' 616 300 650 300'
  const u = variant === 'Sin onda U' ? '' : 'L700 300 C723 300 728 278 750 278 S778 300 800 300'
  const path = 'M0 300 H100 ' + p + ' H' + (260 + delay)
  const end = 'M260 300 ' + complex + ' L450 ' + level + ' ' + t + ' ' + u + ' H900'
  return {
    path,
    end,
    delay,
    spans: {
      P: [100, pEnd],
      PR: [100, 260 + delay],
      QRS: [260 + delay, j + delay],
      ST: [j + delay, 450 + delay],
      T: [450 + delay, 650 + delay],
      U: [700 + delay, 800 + delay],
      Q: [260, 280],
      R: [280, 316],
      S: [316, 350],
      'R′': [320, 410],
      J: [j, j],
      QT: [260, 650],
      QTc: [260, 650],
      RR: [300, 1100],
      segPR: [pEnd, 260 + delay],
      TP: [650, 900],
    },
  }
}
