/**
 * Page transitions with the View Transitions API: the old page fades out and the new one comes in,
 * sideways when going into or back out of a section, softly upwards between tabs.
 * Browsers without the API, reduced motion and the accessibility mode get a plain change
 * (with the short fade on .main in page.css where motion is allowed).
 */
export type PageDirection = 'forward' | 'back' | 'switch'

export function canAnimatePages(): boolean {
  return (
    typeof document !== 'undefined' &&
    typeof document.startViewTransition === 'function' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
    document.documentElement.dataset.a11y !== 'true'
  )
}

/** Deeper into a section ("/modlitwy" → "/modlitwy/ojcze-nasz") is forward, the way out is back. */
export function getPageDirection(from: string, to: string, isBackNavigation: boolean): PageDirection {
  if (to.startsWith(`${from}/`)) return 'forward'
  if (from.startsWith(`${to}/`)) return 'back'
  const fromSection = from.split('/')[1]
  const toSection = to.split('/')[1]
  if (fromSection && fromSection === toSection) return isBackNavigation ? 'back' : 'forward'
  return 'switch'
}

let latestTransition: ViewTransition | null = null

export function runPageTransition(direction: PageDirection, update: () => void) {
  const root = document.documentElement
  root.dataset.pageTransition = direction
  const transition = document.startViewTransition(update)
  latestTransition = transition
  // A quick second click skips the first transition; that is expected, not an error.
  transition.ready.catch(() => undefined)
  transition.finished
    .catch(() => undefined)
    .then(() => {
      if (latestTransition === transition) delete root.dataset.pageTransition
    })
}
