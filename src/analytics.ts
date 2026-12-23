import { useSyncExternalStore } from 'react'

const GA_ID = import.meta.env.VITE_GA_MEASUREMENT_ID
const KEY = 'analytics-consent'

type Choice = 'granted' | 'denied' | null
interface State {
  choice: Choice
  open: boolean
}

export const analyticsEnabled = Boolean(GA_ID)

const SERVER_STATE: State = { choice: null, open: false }
const listeners = new Set<() => void>()
let state = SERVER_STATE
let ready = false

function readChoice(): Choice {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'granted' || value === 'denied' ? value : null
  } catch {
    return null
  }
}

function loadGoogleAnalytics() {
  if (!GA_ID || document.getElementById('ga-script')) return
  const w = window as unknown as Record<string, unknown>
  w[`ga-disable-${GA_ID}`] = false
  const layer = (w.dataLayer = (w.dataLayer as unknown[]) ?? [])
  w.gtag = function () {
    // gtag attend l'objet `arguments`, pas un tableau
    // eslint-disable-next-line prefer-rest-params
    layer.push(arguments)
  }
  const gtag = w.gtag as (...args: unknown[]) => void
  gtag('js', new Date())
  gtag('config', GA_ID)
  const script = document.createElement('script')
  script.id = 'ga-script'
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`
  document.head.append(script)
}

function removeGoogleCookies() {
  if (GA_ID) (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = true
  const parts = location.hostname.split('.')
  const domains = ['', location.hostname, ...parts.slice(1).map((_, i) => `.${parts.slice(i + 1).join('.')}`)]
  for (const cookie of document.cookie.split(';')) {
    const name = cookie.split('=')[0].trim()
    if (!name.startsWith('_ga')) continue
    for (const domain of domains) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain ? `; domain=${domain}` : ''}`
    }
  }
}

// Envoie un événement GA4 ; sans effet tant que le visiteur n'a pas accepté.
export function trackEvent(name: string, params?: Record<string, string>) {
  const w = window as unknown as Record<string, unknown>
  if (typeof w.gtag === 'function') (w.gtag as (...args: unknown[]) => void)('event', name, params)
}

function init() {
  if (ready || typeof window === 'undefined') return
  ready = true
  const choice = readChoice()
  state = { choice, open: analyticsEnabled && choice === null }
  if (analyticsEnabled && choice === 'granted') loadGoogleAnalytics()
}

function set(next: State) {
  state = next
  listeners.forEach((l) => l())
}

export function setConsent(choice: 'granted' | 'denied') {
  try {
    localStorage.setItem(KEY, choice)
  } catch {
    /* stockage indisponible : le choix vaut pour la session */
  }
  if (choice === 'granted') loadGoogleAnalytics()
  else removeGoogleCookies()
  set({ choice, open: false })
}

export function reopenConsent() {
  set({ ...state, open: true })
}

export function useConsent(): State {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => {
      init()
      return state
    },
    () => SERVER_STATE,
  )
}
