import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Publicar únicamente las imágenes de las lecciones. Las capturas antiguas y
// los originales sin usar siguen disponibles en el proyecto, fuera del paquete.
function lessonAssets() {
  return {
    name: 'lesson-assets',
    apply: 'build',
    generateBundle(_, bundle) {
      const files = new Set([
        'mark.svg',
        'apple-touch-icon.png',
        'heart.webp',
        'og-image.png',
        'font-licenses.txt',
        'robots.txt',
        'sitemap.xml',
      ])
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue
        for (const [path] of chunk.code.matchAll(
          /(?:content-images|arrhythmias)\/[A-Za-z0-9-]+\.(?:png|jpg|webp)/g,
        ))
          files.add(path)
      }
      for (const fileName of files) {
        this.emitFile({
          type: 'asset',
          fileName,
          source: readFileSync(new URL('public/' + fileName, import.meta.url)),
        })
      }
    },
  }
}

// Adelantar las fuentes de todas las páginas y, solo en la portada, la imagen del corazón y
// la letra del título. Van antes de los estilos, que de otro modo retrasarían el script.
function preloads() {
  let base
  return {
    name: 'preloads',
    apply: 'build',
    configResolved(config) {
      base = config.base
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        const file = (name) => base + Object.keys(bundle).find((path) => path.includes(name))
        const fonts = ['dm-sans', 'manrope'].map(
          (name) =>
            `<link rel="preload" as="font" type="font/woff2" crossorigin href="${file(name)}" />`,
        )
        const home = [
          { as: 'image', href: base + 'heart.webp' },
          { as: 'font', type: 'font/woff2', crossOrigin: '', href: file('newsreader') },
        ]
        const script = `<script>
      if (/^(#inicio)?$/.test(location.hash))
        for (const file of ${JSON.stringify(home)})
          document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', ...file }))
    </script>`
        return html.replace('<title>', () => [...fonts, script, '<title>'].join('\n    '))
      },
    },
  }
}

export default defineConfig({
  base: '/ecg-en-1-hora/',
  build: { copyPublicDir: false },
  plugins: [react(), lessonAssets(), preloads()],
})
