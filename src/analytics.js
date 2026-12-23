import { brand } from './brand'

// Una visita termina tras 30 minutos sin actividad, igual que una sesión de Google Analytics.
const gap = 30 * 60 * 1000
const visitKey = 'ecg.visitas'
const profileKey = 'ecg.perfil'
const laterKey = 'ecg.perfil-despues'

// Cada dato se relee al usarlo porque otra pestaña pudo cambiarlo. Lo que el navegador no
// deja guardar vale mientras la página siga abierta.
const unsaved = new Map()
function read(key) {
  if (unsaved.has(key)) return unsaved.get(key)
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    unsaved.delete(key)
  } catch {
    unsaved.set(key, value)
  }
}

// Un registro incompleto o ilegible cuenta como si no existiera.
function savedVisit() {
  const visit = read(visitKey)
  return visit?.n > 0 && Number.isInteger(visit.n) && Number.isFinite(visit.at) ? visit : null
}
const answered = (value) => typeof value === 'string' && value.trim() !== ''
export function savedProfile() {
  const profile = read(profileKey)
  return answered(profile?.course) && answered(profile?.university) ? profile : null
}

// Tramos acumulables: cada persona pasa por todos hasta el suyo, así que los usuarios del
// tramo «20+» son quienes llegaron a veinte visitas.
function visitRange(n) {
  if (n >= 20) return '20+'
  if (n >= 10) return '10-19'
  if (n >= 5) return '05-09'
  return n >= 2 ? '02-04' : '01'
}

// El año académico parte en marzo: desde entonces se vuelve a preguntar el curso.
const season = (date = new Date()) => date.getFullYear() - (date.getMonth() < 2 ? 1 : 0)

// Envía sin contar como actividad: un hito de tiempo no alarga ni abre una visita.
export function sendEvent(eventName, params) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') {
    return
  }

  const profile = savedProfile()
  const visits = savedVisit()?.n ?? 1
  window.gtag('event', eventName, {
    app_name: brand,
    curso: profile?.season === season() ? profile.course : 'Sin responder',
    universidad: profile?.university ?? 'Sin responder',
    visit_number: visits,
    visit_range: visitRange(visits),
    ...params,
  })
}

// Abrir la página, usarla y volver a una pestaña que quedó abierta cuentan como actividad.
export function registerActivity() {
  const visit = savedVisit()
  const now = Date.now()
  const fresh = !visit || now - visit.at > gap
  write(visitKey, { n: (visit?.n ?? 0) + (fresh ? 1 : 0), at: now })
  if (fresh) sendEvent('study_session_start')
}

export function trackAnalyticsEvent(eventName, params) {
  registerActivity()
  sendEvent(eventName, params)
}

// Sin analítica, como en la copia autónoma, la respuesta no serviría de nada y no se pregunta.
export function shouldAskProfile() {
  return (
    typeof window.gtag === 'function' &&
    savedProfile()?.season !== season() &&
    read(laterKey) !== savedVisit()?.n
  )
}

export function postponeProfile() {
  registerActivity()
  write(laterKey, savedVisit()?.n)
}

export function saveProfile(course, university) {
  write(profileKey, { course, university, season: season() })
  trackAnalyticsEvent('profile_saved')
}

export function trackSectionView(sectionId, sectionLabel, includePageView = true) {
  trackAnalyticsEvent('study_section_view', {
    section_id: sectionId,
    section_title: sectionLabel,
    content_group: 'study_section',
  })

  if (!includePageView || typeof window === 'undefined') {
    return
  }

  const cleanPath = `${window.location.pathname.replace(/\/$/, '')}/#${sectionId}`
  trackAnalyticsEvent('page_view', {
    page_title: `${sectionLabel} | ${brand}`,
    page_location: `${window.location.origin}${cleanPath}`,
    page_path: cleanPath,
    section_id: sectionId,
  })
}
