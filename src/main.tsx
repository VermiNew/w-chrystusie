import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
// Applies the liturgical accent and accessibility mode before the first render.
import './data/useAppearance'
import App from './App.tsx'
import { preloadAllPages, preloadPage } from './routing/pages'

// After a deploy, an open tab may request a route chunk that no longer exists.
// Reload once to pick up the new version; the time guard prevents a reload loop
// (e.g. offline before precaching finished) and lets ErrorBoundary explain instead.
const CHUNK_RELOAD_KEY = 'chunk-reload-at'
window.addEventListener('vite:preloadError', (event) => {
  try {
    const lastReload = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) ?? 0)
    if (Date.now() - lastReload < 10_000) return
    sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()))
  } catch {
    return
  }
  event.preventDefault()
  window.location.reload()
})

// The page code is fetched before the first render, so the app appears in one step
// (no empty loading frame between the pre-rendered page and the app). A failed fetch
// still renders: the page's own loading and error handling take over.
// The app restores scroll positions itself (App.tsx): the browser's own attempt happens
// before the page is rendered and lands in the wrong place.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'

const start = () => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
  document.documentElement.dataset.app = 'ready'
  // The other sections load quietly afterwards, so switching tabs is instant.
  const idle = window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 1200))
  idle(() => preloadAllPages())
}
preloadPage(window.location.pathname).then(start, start)

// Register service worker for PWA offline cache + notifications.
// In dev it is enabled only for installed/standalone PWA sessions.
const isStandalonePwa = window.matchMedia?.('(display-mode: standalone)').matches
  || (navigator as Navigator & { standalone?: boolean }).standalone === true

if ('serviceWorker' in navigator && (import.meta.env.PROD || isStandalonePwa)) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`/sw.js?v=${encodeURIComponent(__APP_COMMIT__)}`)
      .then((registration) => {
        registration.addEventListener('updatefound', () => {
          const worker = registration.installing
          if (!worker) return
          worker.addEventListener('statechange', () => {
            // On first install controller is null — only skip waiting on updates (existing SW in control)
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              worker.postMessage({ type: 'SKIP_WAITING' })
            }
          })
        })
      })
      .catch(() => {
        // SW registration failed — app falls back to network-only mode.
      })
  })
}
