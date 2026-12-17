export function trackAnalyticsEvent(eventName, params = {}) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') {
    return
  }

  window.gtag('event', eventName, {
    app_name: 'ECG en 1 hora',
    ...params,
  })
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
    page_title: `${sectionLabel} | ECG en 1 hora`,
    page_location: `${window.location.origin}${cleanPath}`,
    page_path: cleanPath,
    section_id: sectionId,
  })
}
