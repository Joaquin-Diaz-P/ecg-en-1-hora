// Ejecuta el paquete de producción desde memoria sin publicar ni enviar analítica.
import { chromium, webkit, firefox, devices } from 'playwright'
import { readFileSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, sep } from 'node:path'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const base = 'https://example.test/ecg-en-1-hora/'
const profiles = [
  [chromium, { viewport: { width: 1366, height: 850 } }, 'Chromium'],
  [webkit, { viewport: { width: 1440, height: 900 } }, 'WebKit'],
  [webkit, devices['iPhone 13'], 'iPhone'],
  [webkit, devices['iPad (gen 7)'], 'iPad'],
  [firefox, { viewport: { width: 1280, height: 800 } }, 'Firefox'],
  [chromium, { viewport: { width: 360, height: 760 } }, 'sin WebGL'],
]
const addAxe = (p) =>
  p.addScriptTag({ content: readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8') })
async function checkAxe(p, name, page, errors) {
  const v = await p.evaluate(async () =>
    (
      await window.axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
      })
    ).violations.map((r) => [
      r.id,
      r.nodes.length,
      r.nodes.slice(0, 2).map((n) => [n.target, n.failureSummary.slice(0, 165)]),
    ]),
  )
  if (!v.length) return
  console.log(name, page, JSON.stringify(v))
  errors.push('Accesibilidad ' + page)
}
// Curso, universidad y número de visita: qué se pregunta, qué se guarda y qué se envía.
async function checkProfile(p, name, axe, errors) {
  const card = p.locator('.profile')
  const events = (type) =>
    p.evaluate(
      (type) =>
        window.dataLayer.filter((e) => e[0] === 'event' && e[1] === type).map((e) => ({ ...e[2] })),
      type,
    )
  // Recargar con el corazón a medio cargar cortaría sus texturas.
  const reload = async () => {
    await p.reload()
    await p.waitForSelector('.heart-render.ready,.heart-render.failed')
  }
  // Otra visita: la última actividad queda una hora atrás.
  const comeBack = async () => {
    await p.evaluate(() => {
      const visit = JSON.parse(localStorage.getItem('ecg.visitas'))
      localStorage.setItem('ecg.visitas', JSON.stringify({ ...visit, at: visit.at - 3600000 }))
    })
    await reload()
  }
  await card.waitFor()
  if (axe) await checkAxe(p, name, 'tarjeta', errors)
  const [first] = await events('study_session_start')
  assert.equal(first.visit_number, 1)
  assert.equal(first.curso, 'Sin responder')
  await card.getByRole('button', { name: 'Ahora no' }).click()
  await reload()
  assert.equal(await card.count(), 0, 'No insistir en la misma visita')
  assert.equal((await events('study_session_start')).length, 0, 'Recargar no es otra visita')
  await comeBack()
  await card.waitFor()
  assert.equal((await events('study_session_start'))[0].visit_range, '02-04')
  await card.getByRole('button', { name: 'Guardar' }).click()
  assert.equal(await card.count(), 1, 'Faltan respuestas')
  await card.getByLabel('7.º', { exact: true }).click()
  await card.locator('select').selectOption('Universidad de Chile')
  await card.getByRole('button', { name: 'Guardar' }).click()
  const [saved] = await events('profile_saved')
  assert.deepEqual([saved.curso, saved.universidad], ['7.º', 'Universidad de Chile'])
  await comeBack()
  assert.equal(await card.count(), 0, 'Ya respondió')
  const [third] = await events('study_session_start')
  assert.deepEqual([third.visit_number, third.curso], [3, '7.º'])
  // El curso caduca al empezar otro año académico.
  await p.evaluate(() => {
    const profile = JSON.parse(localStorage.getItem('ecg.perfil'))
    localStorage.setItem('ecg.perfil', JSON.stringify({ ...profile, season: profile.season - 1 }))
  })
  await reload()
  await card.waitFor()
  assert(await card.getByLabel('7.º', { exact: true }).isChecked())
  await card.getByRole('button', { name: 'Guardar' }).click()
  if (axe) await addAxe(p)
}
// Espera a que la portada quede quieta. El giro tiene inercia: tarda cerca de un segundo, o
// 16 cuadros si el equipo es lento.
const rest = (p) =>
  p.evaluate(
    () =>
      new Promise((done) => {
        const start = performance.now()
        let frames = 0
        requestAnimationFrame(function step(now) {
          if (++frames > 30 && now - start > 1500) done()
          else requestAnimationFrame(step)
        })
      }),
  )
const scroll = async (p, y) => {
  await p.evaluate((y) => window.scrollTo(0, y), Math.round(y))
  await rest(p)
}
// Al bajar por la portada el corazón queda fijo y da la vuelta con la página, no a mano.
async function checkTour(p, errors) {
  await p.waitForSelector('.heart-render.ready,.photos canvas')
  // Con el equipo muy cargado, el 3D daría paso a las fotos a mitad de la prueba.
  if (!(await p.locator('.photos').count()))
    await p.route('**/giro-*.webp', (route) => route.fulfill({ body: '' }))
  const canvas = p.locator('.hero-model canvas')
  // Solo el corazón: el trazado que lo cruza se suaviza distinto según de dónde venga.
  const style = '.hero-ecg, .doubts { visibility: hidden }'
  const look = async () => p.screenshot({ clip: await canvas.boundingBox(), style })
  await p.getByRole('button', { name: 'Pausar latido' }).click()
  await p.mouse.move(0, 0)
  const [stop, end] = await p.evaluate(() => {
    const bar = parseFloat(getComputedStyle(document.querySelector('.hero-heart')).top)
    const mark = document.querySelector('.tour-stop').getBoundingClientRect()
    return [mark.top - bar, document.querySelector('.hero').getBoundingClientRect().bottom]
  })
  const at = async (progress) => {
    await scroll(p, progress * stop)
    const view = await look()
    return { top: Math.round((await p.locator('.hero-heart').boundingBox()).y), view }
  }
  const [start, side, back] = [await at(0), await at(0.75), await at(0.9)]
  assert.equal(side.top, start.top, 'El corazón debe quedar fijo')
  assert.equal(back.top, start.top, 'El corazón debe quedar fijo')
  assert(!side.view.equals(back.view), 'El corazón debe girar al bajar')
  const again = await at(0.75)
  assert(side.view.equals(again.view), 'Al subir, el giro se deshace')
  const doubts = await p.locator('.doubt.seen').count()
  assert(doubts > 0 && doubts < 8, 'Las dudas deben aparecer de a poco')
  const { x, y, width, height } = await canvas.boundingBox()
  await p.mouse.move(x + width / 2, y + height / 2)
  await p.mouse.down()
  await p.mouse.move(x + width / 4, y + height / 2, { steps: 4 })
  await p.mouse.up()
  await p.mouse.move(0, 0)
  await rest(p)
  assert(again.view.equals(await look()), 'En la portada no se gira a mano')
  await scroll(p, end)
  assert((await p.locator('.hero-heart').boundingBox()).y < 0, 'La página debe seguir después')
  if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1))
    errors.push('Ancho del recorrido')
}
// El botón de la portada y el teclado llevan directo a las ocho dudas, sin recorrer la vuelta.
async function checkDoubts(p, name, axe, errors) {
  const seen = (count) =>
    p.waitForFunction((n) => document.querySelectorAll('.doubt.seen').length === n, count)
  if (axe) await addAxe(p)
  await scroll(p, 0)
  await seen(0)
  if (axe) await checkAxe(p, name, 'portada', errors)
  await p.getByRole('button', { name: 'Tengo una duda' }).click()
  await seen(8)
  assert.equal(await p.evaluate(() => document.activeElement.id), 'dudas')
  // Al terminar de bajar, las ocho quedan a la vista y se pueden tocar.
  await p.waitForFunction(() =>
    [...document.querySelectorAll('.doubt')].every((doubt) => {
      const { left, top, width, height } = doubt.getBoundingClientRect()
      return doubt.contains(document.elementFromPoint(left + width / 2, top + height / 2))
    }),
  )
  await rest(p)
  if (axe) await checkAxe(p, name, 'dudas', errors)
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + name + 'dudas.png' })
  await scroll(p, 0)
  await seen(0)
  await p.locator('.doubt').last().focus()
  await seen(8)
  await p.locator('.doubt').nth(2).click()
  assert.equal(await p.evaluate(() => window.location.hash), '#frecuencia')
}
// Con el trazado a la vista y el corazón fuera de la pantalla, el reloj sigue y el 3D descansa.
async function checkRest(p) {
  await p.evaluate(() => (window.location.hash = 'arritmias'))
  const canvas = p.locator('.rhythm-3d .ready canvas')
  await canvas.waitFor()
  const count = async () => {
    const from = await p.evaluate(() => [window.draws, document.querySelector('.rhythm-scrub').value])
    await p.waitForTimeout(700)
    const to = await p.evaluate(() => [window.draws, document.querySelector('.rhythm-scrub').value])
    assert.notEqual(to[1], from[1], 'El trazado debe seguir avanzando')
    return to[0] - from[0]
  }
  await p.waitForTimeout(300)
  assert((await count()) > 0, 'El corazón a la vista debe moverse')
  const place = (inside) =>
    canvas.evaluate((el, inside) => {
      const { top, bottom } = el.getBoundingClientRect()
      window.scrollTo(0, window.scrollY + (inside ? top - 100 : bottom + 100))
    }, inside)
  await place(false)
  await p.waitForTimeout(300)
  assert.equal(await count(), 0, 'Fuera de la pantalla el corazón no se dibuja')
  await place(true)
  await p.waitForTimeout(300)
  assert((await count()) > 0, 'Al volver, el corazón sigue')
}
async function check([engine, options, name]) {
  const fallback = name === 'sin WebGL'
  const home =
    engine === firefox && process.platform === 'darwin'
      ? mkdtempSync(resolve(tmpdir(), 'ecg-firefox-'))
      : null
  if (home) {
    // Crear las carpetas antes de arrancar Firefox evita que macOS proteja
    // las de descargas y documentos dentro del perfil temporal de prueba.
    mkdirSync(resolve(home, 'Library/Application Support/Firefox/Profiles'), { recursive: true })
    for (const folder of ['Downloads', 'Documents'])
      mkdirSync(resolve(home, folder), { mode: 0o700 })
  }
  const b = await engine.launch({
    env: home ? { ...process.env, HOME: home, CFFIXED_USER_HOME: home } : process.env,
    args: engine === chromium ? [fallback ? '--disable-webgl' : '--enable-unsafe-swiftshader'] : [],
  })
  try {
    const errors = []
    const open = async (reducedMotion) => {
      const p = await b.newPage({ ...options, reducedMotion })
      p.setDefaultTimeout(10000)
      p.on('pageerror', (e) => errors.push(e.message))
      p.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text().slice(0, 180))
      })
      // No interceptar las URL blob: internas del GLB en WebKit.
      await p.route('https://**/*', (route) => {
        const url = route.request().url()
        if (!url.startsWith(base))
          return route.fulfill({ body: '', contentType: 'text/javascript' })
        const path = resolve(
          'dist',
          decodeURIComponent(url.slice(base.length).split(/[?#]/)[0]) || 'index.html',
        )
        if (!path.startsWith(resolve('dist') + sep)) throw Error('Ruta externa')
        return route.fulfill({ path }).catch(() => {
          errors.push('Falta ' + path)
          return route.abort()
        })
      })
      return p
    }
    const p = await open('reduce')
    const btn = (name) => p.getByRole('button', { name, exact: true }).first().click()
    const checkViewer = async (selector) => {
      const canvas = p.locator(selector + ' .ready canvas').first()
      await canvas.waitFor()
      const { height, pixels } = await canvas.evaluate((el) => ({
        height: el.clientHeight,
        pixels: el.height,
      }))
      assert(height >= 300, selector + ' demasiado pequeño')
      assert(pixels >= 2 * height - 2, selector + ' con resolución insuficiente')
    }
    const ready = async () => p.waitForSelector('.heart-render.ready,.heart-render.failed')
    await p.goto(base)
    await ready()
    assert.equal(await p.locator('.head-row nav a[href="#inicio"]').count(), 1)
    const gl = !!(await p.locator('.heart-render.ready').count())
    console.log(name, p.viewportSize(), gl ? 'WebGL' : 'alternativa')
    if (fallback) assert(!gl)
    if (name === 'Chromium') assert(gl)
    assert.equal(await p.locator('.tour').count(), 0, 'Con movimiento reducido no hay recorrido')
    const axe = process.env.AXE === '1'
    if (axe) await addAxe(p)
    await checkProfile(p, name, axe, errors)
    for (const page of [
      'inicio',
      'como-leer',
      'analisis-inicial',
      'frecuencia',
      'eje',
      'por-partes',
      'cardiopatia-isquemica',
      'corazon/Q',
      'arritmias',
    ]) {
      await p.goto(base + '#' + page)
      await p.waitForTimeout(180)
      if (page === 'corazon/Q' || page === 'arritmias') await ready()
      if (page === 'cardiopatia-isquemica') {
        await p.locator('.lesson-steps button').last().click()
        assert.equal(await p.locator('main a[href="#corazon/derivaciones"]').count(), 1)
        assert.equal(await p.locator('.locations .zoom').count(), 0)
        if (gl) await checkViewer('.atlas-heart')
        for (const wall of [
          'Anterior',
          'Inferior',
          'Lateral',
          'Anteroseptal',
          'Anterior extenso',
          'Lateral alto',
          'Ventrículo derecho',
          'Posterior',
        ]) {
          await btn(wall)
          if (wall === 'Posterior') assert.equal(await p.locator('.wall-leads svg').count(), 6)
          if (gl && process.env.SHOTS) {
            await p.waitForTimeout(300)
            await p
              .locator('.territories')
              .screenshot({ path: process.env.SHOTS + '/' + name + wall + '.png' })
          }
        }
      }
      if (page === 'por-partes' && p.viewportSize().width <= 740) {
        await p.locator('.mobile-wave').selectOption('QTc')
        assert.match(await p.locator('.study-text h2').innerText(), /QT corregido/)
      }
      if (page === 'arritmias' && p.viewportSize().width <= 740) {
        await btn('Filtrar')
        await p.getByRole('searchbox').fill('flutter')
        assert.equal(await p.locator('.result-list button').count(), 1)
        await p.locator('.result-list button').click()
        await p.locator('.quick-rhythm select').selectOption('taquicardia-sinusal')
      }
      if (page === 'arritmias') {
        assert.equal(await p.locator('.originals .zoom').count(), 1)
        assert.equal(await p.locator('button[aria-label="Flechas"]').count(), 0)
        if (p.viewportSize().width <= 740)
          await p.locator('.quick-rhythm select').selectOption('flutter-auricular')
        else await btn('Flutter auricular')
        await btn('2:1')
        assert.match(await p.locator('.facts').innerText(), /150/)
        await btn('4:1')
        assert.match(await p.locator('.facts').innerText(), /75/)
      }
      if (page === 'arritmias' && gl) {
        await checkViewer('.rhythm-3d')
        await btn('Cerrar corazón')
        await btn('Abrir corazón')
        const arrows = p.getByRole('button', { name: 'Etiquetas', exact: true })
        assert.equal(await arrows.getAttribute('aria-pressed'), 'false')
        await btn('Etiquetas')
        if (name === 'Chromium') {
          for (const entry of await p.locator('.result-list button').all()) {
            await entry.click()
            await p.locator('.rhythm-scrub').fill('260')
            await p.evaluate(() =>
              Promise.all(
                [...document.querySelectorAll('.originals .zoom img')].map((img) => {
                  const copy = new Image()
                  copy.src = img.src
                  return copy.decode()
                }),
              ),
            )
            assert.equal(await p.locator('.rhythm-scrub').inputValue(), '260')
          }
        }
        await btn('Ampliar simulación')
        await btn('Reducir simulación')
      }
      if (page === 'corazon/Q' && gl) {
        const slider = p.locator('.timeline input')
        assert.equal(await slider.inputValue(), '237')
        await btn('Etiquetas')
        assert.equal(await slider.inputValue(), '237')
        await btn('Etiquetas')
        await btn('Aurículas')
        assert.equal(await slider.inputValue(), '105')
        await btn('Repetir etapa')
        await p.waitForTimeout(450)
        const t = Number(await slider.inputValue())
        assert(t >= 60 && t < 150)
        await btn('Salir del bucle')
        await btn('His')
        await btn('Derivaciones')
        await btn('Precordiales')
        assert.equal(await p.locator('[data-lead]').count(), 12)
        await btn('Ciclo')
        await btn('q · Septo')
        await btn('Etiquetas')
      }
      if (axe) await checkAxe(p, name, page, errors)
      if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1))
        errors.push('Ancho ' + page)
      if (process.env.SHOTS)
        await p.screenshot({ path: process.env.SHOTS + '/' + name + page.split('/')[0] + '.png' })
    }
    const tour = await open('no-preference')
    await tour.addInitScript(() => {
      window.draws = 0
      for (const key of ['drawElements', 'drawArrays']) {
        const draw = WebGL2RenderingContext.prototype[key]
        WebGL2RenderingContext.prototype[key] = function (...args) {
          window.draws++
          return draw.apply(this, args)
        }
      }
    })
    await tour.goto(base)
    await tour.getByRole('button', { name: 'Ahora no' }).click()
    // En las pruebas Chromium no usa la tarjeta gráfica: la vuelta debe ir en fotos.
    if (engine === chromium) await tour.waitForSelector('.photos canvas')
    await checkTour(tour, errors)
    await checkDoubts(tour, name, axe, errors)
    if (gl && tour.viewportSize().width <= 740) await checkRest(tour)
    assert.deepEqual(errors, [])
    return gl
  } finally {
    await b.close()
    if (home) rmSync(home, { recursive: true, force: true })
  }
}
const names = profiles.map(([, , name]) => name)
const only = process.argv[2]
if (only && !names.includes(only)) {
  console.error('No existe el perfil «' + only + '». Usar uno de estos: ' + names.join(', '))
  process.exit(1)
}
const passed = []
const flat = []
for (const profile of profiles) {
  const name = profile[2]
  if (only && name !== only) continue
  try {
    const gl = await check(profile)
    passed.push(name)
    if (!gl && name !== 'sin WebGL') flat.push(name)
  } catch (e) {
    console.error(name, e.message.slice(0, 750))
    process.exitCode = 1
  }
}
// Lo que no se probó queda escrito: un resultado parcial no debe parecer completo.
const missing = names.filter((name) => !passed.includes(name))
console.log('Pasaron ' + passed.length + ' de ' + names.length + ' perfiles.')
if (missing.length) console.log('Sin aprobar o sin ejecutar: ' + missing.join(', '))
if (flat.length) console.log('Sin probar el 3D, porque no hubo WebGL: ' + flat.join(', '))
if (process.env.AXE !== '1') console.log('Sin probar la accesibilidad: falta AXE=1')
