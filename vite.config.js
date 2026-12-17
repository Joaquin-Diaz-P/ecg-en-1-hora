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

export default defineConfig({
  base: '/ecg-en-1-hora/',
  build: { copyPublicDir: false },
  plugins: [react(), lessonAssets()],
})
