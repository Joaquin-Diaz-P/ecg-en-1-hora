// Toma las fotos del corazón de la portada y las reúne en src/heart/giro.webp. Se muestran en
// los equipos sin tarjeta gráfica. Repetir con «npm run giro» si cambian el modelo o las luces.
import { writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { build } from 'vite'
import { photos } from '../src/heart/tour.js'

const { output } = await build({
  logLevel: 'warn',
  build: {
    write: false,
    assetsInlineLimit: Infinity,
    rollupOptions: { input: 'scripts/giro.jsx', output: { inlineDynamicImports: true } },
  },
})
const { width, height, count } = photos
const browser = await chromium.launch()
// Al doble de tamaño y luego reducidas, para que el contorno quede limpio.
const page = await browser.newPage({
  viewport: { width: height, height },
  deviceScaleFactor: 2,
})
await page.setContent('<style>body{margin:0}#root{height:100vh}</style><div id="root"></div>')
await page.addScriptTag({
  type: 'module',
  content: output.find((entry) => entry.type === 'chunk').code,
})
await page.waitForFunction(() => window.giro?.ready)
const clip = { x: (height - width) / 2, y: 0, width, height }
for (let i = 0; i < count; i++) {
  await page.evaluate((i) => window.giro.look(i), i)
  // La vista llega a su lugar con inercia.
  await page.waitForTimeout(700)
  const png = await page.screenshot({ clip, omitBackground: true })
  await page.evaluate(([i, png]) => window.giro.keep(i, png), [i, png.toString('base64')])
}
writeFileSync(
  'src/heart/giro.webp',
  Buffer.from(await page.evaluate(() => window.giro.save(0.72)), 'base64'),
)
await browser.close()
