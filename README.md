# SOS ECG

Guía interactiva en español para aprender a leer un electrocardiograma o resolver una duda puntual. Antes se llamaba «ECG en 1 hora»; el repositorio y la dirección conservan ese nombre. Incluye trazados SVG, un corazón 3D con corte animado, doce derivaciones y veinte fichas de arritmias.

## Desarrollo

Usar Node.js 22.12 o posterior y npm. Desde la raíz del repositorio, ejecutar `npm ci` y luego `npm run dev`. El punto de entrada es `index.html`. Las rutas de las lecciones usan el fragmento de la URL.

## Comprobaciones

- `npm run lint` revisa el código. `npm test` verifica tiempos, señales, mediciones, mallas y secuencias de activación.
- Instalar los motores de prueba con `npx playwright install chromium webkit firefox`.
- `AXE=1 npm run verify` ejecuta el análisis estático, las pruebas unitarias, la compilación y los recorridos de navegador con controles automáticos de accesibilidad. En Windows se puede definir AXE en el entorno antes de ejecutar npm.
- Para repetir un perfil después de compilar, usar por ejemplo `node scripts/browser-test.mjs iPhone`. Al final se indica cuántos perfiles pasaron y qué quedó sin probar. El recorrido lee el contenido de `dist` desde disco e intercepta las peticiones externas. La emulación de iPhone y iPad permite revisar dimensiones e interacción táctil. Conviene hacer también una pasada en dispositivos físicos.

## Distribución

- `npm run build` limpia y vuelve a generar `dist` para la ruta `/ecg-en-1-hora/`. El contenido web incluye la configuración de Google Analytics de la página original. Si cambia el alojamiento, revisar la base en Vite, los metadatos en el HTML, robots y sitemap.
- `npm run prototype` genera después una copia autónoma en `dist/ECG.html`. Se abre directamente en un navegador, sin servidor ni analítica. Mantener esta copia separada del paquete web para evitar duplicar los recursos.
- El visor carga Three.js por separado y ajusta la resolución a la pantalla. Si WebGL falla, se mantienen disponibles los trazados y las alternativas gráficas. El navegador guarda localmente la preferencia de etiquetas y flechas, el número de visitas y, si la persona responde, su curso y universidad. No hay cuentas ni progreso. Qué se mide y cómo leerlo está en la [guía de métricas](docs/cv-metrics.md).

## Revisión antes de publicar

La [auditoría clínica](docs/auditoria-clinica.md) reúne las propuestas pendientes de aprobación. La [guía de revisión](docs/prototipo.md) describe la interacción, la atribución del modelo y los límites de la reconstrucción. La [revisión docente de trazados](docs/revision-trazados.md) documenta las simulaciones, las referencias y las imágenes compartidas. Los ejemplos son didácticos. Quedan por confirmar la revisión clínica y los permisos de redistribución de los registros de terceros. El modelo de rbproduction160 se distribuye con licencia [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).
