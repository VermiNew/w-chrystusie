import { useSyncExternalStore } from 'react'
import { getLiturgicalDay, type LiturgicalColor } from './liturgicalCalendar'
import { readStorage, writeStorage } from './storage'

/**
 * Appearance settings beyond the theme:
 * - liturgical accent: the accent colour follows the vestment colour of the day
 *   (data-accent on <html>; the shades per theme live in index.css),
 * - accessibility mode: larger text, firm outlines, plain fonts, no motion (data-a11y).
 * Both apply on load, before the first paint of the app.
 */

const LITURGICAL_KEY = 'accent-liturgical'
const A11Y_KEY = 'a11y-mode'

export interface Appearance {
  liturgicalAccent: boolean
  accessibilityMode: boolean
  /** Today's vestment colour, also when the liturgical accent is off (shown in the settings). */
  todayColor: LiturgicalColor
}

const readAppearance = (): Appearance => ({
  // On by default: the app should feel the liturgical year without any setup.
  liturgicalAccent: readStorage(LITURGICAL_KEY) !== 'off',
  accessibilityMode: readStorage(A11Y_KEY) === 'on',
  todayColor: getLiturgicalDay(new Date()).color,
})

let snapshot = readAppearance()
let listeners: (() => void)[] = []

function apply(appearance: Appearance) {
  const root = document.documentElement
  if (appearance.liturgicalAccent) root.dataset.accent = appearance.todayColor
  else delete root.dataset.accent
  if (appearance.accessibilityMode) root.dataset.a11y = 'true'
  else delete root.dataset.a11y
}

function update(next: Appearance) {
  snapshot = next
  apply(snapshot)
  listeners.forEach((listener) => listener())
}

apply(snapshot)

// A tab left open overnight picks up the new day's colour when it is shown again.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return
  const todayColor = getLiturgicalDay(new Date()).color
  if (todayColor !== snapshot.todayColor) update({ ...snapshot, todayColor })
})

export function setLiturgicalAccent(enabled: boolean) {
  writeStorage(LITURGICAL_KEY, enabled ? 'on' : 'off')
  update({ ...snapshot, liturgicalAccent: enabled })
}

export function setAccessibilityMode(enabled: boolean) {
  writeStorage(A11Y_KEY, enabled ? 'on' : 'off')
  update({ ...snapshot, accessibilityMode: enabled })
}

function subscribe(listener: () => void) {
  listeners = [...listeners, listener]
  return () => { listeners = listeners.filter((l) => l !== listener) }
}

export function useAppearance(): Appearance {
  return useSyncExternalStore(subscribe, () => snapshot)
}
