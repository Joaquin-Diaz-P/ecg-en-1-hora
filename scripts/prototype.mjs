// Copia de revisión que abre directamente desde disco, sin servidor ni analítica.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { extname } from 'node:path'
import { build } from 'vite'

const { output } = await build({
  base: './',
  build: {
    write: false,
    copyPublicDir: false,
    assetsInlineLimit: Infinity,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
const css = output.find((entry) => entry.fileName.endsWith('.css')).source
const js = output.find((entry) => entry.type === 'chunk').code
const types = { '.jpg': 'jpeg', '.png': 'png', '.webp': 'webp', '.svg': 'svg+xml' }
function inline(file) {
  return (
    'data:image/' + types[extname(file)] + ';base64,' + readFileSync('public/' + file).toString('base64')
  )
}
const bundle = js.replace(
  /(?:content-images|arrhythmias)\/[A-Za-z0-9-]+\.(?:png|jpg)|mark\.svg|heart\.webp/g,
  inline,
)
const licenses = readFileSync('public/font-licenses.txt', 'utf8')
const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ECG en 1 hora</title><link rel="icon" href="${inline('mark.svg')}"><style>${css}</style></head><body><template id="font-licenses">${licenses}</template><div id="root"></div><script type="module">${bundle.replace(/<\/script/gi, '<\\/script')}</script></body></html>`
mkdirSync('dist', { recursive: true })
writeFileSync('dist/ECG.html', html)
