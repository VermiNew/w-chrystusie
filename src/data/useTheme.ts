import { useSyncExternalStore } from 'react'
import { readStorage, removeStorage, writeStorage } from './storage'
import { getScheduledTheme, readSchedule, writeSchedule, type ThemeSchedule } from './themeSchedule'

const STORAGE_KEY = 'theme'
export type Theme = 'light' | 'dark' | 'sepia' | 'sepia-dark'

// The theme button cycles through the themes in this order.
const THEME_ORDER: Theme[] = ['light', 'dark', 'sepia', 'sepia-dark']

export const themeLabels: Record<Theme, string> = {
  light: 'Tryb jasny',
  dark: 'Tryb ciemny',
  sepia: 'Czytanie jasne',
  'sepia-dark': 'Czytanie ciemne',
}

// Browser UI color (address bar on Android) — matches --color-bg of each theme.
const themeColors: Record<Theme, string> = {
  light: '#f2f4f7',
  dark: '#121418',
  sepia: '#f2e9d8',
  'sepia-dark': '#191713',
}

const isTheme = (value: string | null): value is Theme =>
  value === 'light' || value === 'dark' || value === 'sepia' || value === 'sepia-dark'

export const getNextTheme = (theme: Theme): Theme => THEME_ORDER[(THEME_ORDER.indexOf(theme) + 1) % THEME_ORDER.length]

// Saved instead of a theme when the theme follows the time of day.
const SCHEDULE_VALUE = 'schedule'

function getStoredTheme(): Theme {
  const stored = readStorage(STORAGE_KEY)
  if (isTheme(stored)) return stored
  if (stored === SCHEDULE_VALUE) return getScheduledTheme(readSchedule(), new Date()).theme
  // Respect OS preference
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyTheme(theme: Theme) {
  document.documentElement.setAttribute('data-theme', theme)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColors[theme])
}

let listeners: (() => void)[] = []
let snapshot: Theme = getStoredTheme()
let themeTransitionTimer: number | undefined
let scheduleTimer: number | undefined
let schedule: ThemeSchedule = readSchedule()

// Apply on load
applyTheme(snapshot)

// React to OS-level theme changes when the user hasn't set a manual preference
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
  if (readStorage(STORAGE_KEY)) return
  snapshot = e.matches ? 'dark' : 'light'
  applyTheme(snapshot)
  listeners.forEach((l) => l())
})

// ---- Time-based theme ----

const isScheduled = () => readStorage(STORAGE_KEY) === SCHEDULE_VALUE

// Timers can be late after sleep; re-check at least hourly and whenever the tab is shown.
const MAX_TIMER_MS = 60 * 60 * 1000

/** Applies the theme for this moment and plans the next check. */
function syncSchedule() {
  window.clearTimeout(scheduleTimer)
  if (!isScheduled()) return
  const { theme, until } = getScheduledTheme(schedule, new Date())
  if (theme !== snapshot) {
    snapshot = theme
    applyThemeWithTransition(theme)
    notify()
  }
  const wait = Math.min(Math.max(until.getTime() - Date.now() + 1000, 1000), MAX_TIMER_MS)
  scheduleTimer = window.setTimeout(syncSchedule, wait)
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') syncSchedule()
})
syncSchedule()

function subscribe(listener: () => void) {
  listeners = [...listeners, listener]
  return () => { listeners = listeners.filter((l) => l !== listener) }
}

function getSnapshot() { return snapshot }

function notify() {
  listeners.forEach((l) => l())
}

function applyThemeWithTransition(theme: Theme) {
  const root = document.documentElement
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    applyTheme(theme)
    return
  }

  window.clearTimeout(themeTransitionTimer)
  root.dataset.themeTransition = 'true'
  applyTheme(theme)
  themeTransitionTimer = window.setTimeout(() => {
    delete root.dataset.themeTransition
  }, 260)
}

/** Switches to the next theme: light → dark → reading light → reading dark → light. */
export function toggleTheme() {
  snapshot = getNextTheme(snapshot)
  writeStorage(STORAGE_KEY, snapshot)
  applyThemeWithTransition(snapshot)
  notify()
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, getSnapshot)
}

/** A chosen theme, 'system' when the app follows the device (no saved choice), or 'schedule' for the time-based theme. */
export type ThemePreference = Theme | 'system' | 'schedule'

const getPreferenceSnapshot = (): ThemePreference => {
  const stored = readStorage(STORAGE_KEY)
  if (stored === SCHEDULE_VALUE) return 'schedule'
  return isTheme(stored) ? stored : 'system'
}

/** Sets a theme explicitly, 'system' to follow the device again, or 'schedule' to follow the time of day. */
export function setThemePreference(preference: ThemePreference) {
  window.clearTimeout(scheduleTimer)
  if (preference === 'system') {
    removeStorage(STORAGE_KEY)
    snapshot = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  } else if (preference === 'schedule') {
    writeStorage(STORAGE_KEY, SCHEDULE_VALUE)
    snapshot = getScheduledTheme(schedule, new Date()).theme
    syncSchedule()
  } else {
    writeStorage(STORAGE_KEY, preference)
    snapshot = preference
  }
  applyThemeWithTransition(snapshot)
  notify()
}

/** Changes the time-based theme settings and applies them at once. */
export function updateThemeSchedule(changes: Partial<ThemeSchedule>) {
  schedule = { ...schedule, ...changes }
  writeSchedule(schedule)
  syncSchedule()
  notify()
}

export function useThemeSchedule(): ThemeSchedule {
  return useSyncExternalStore(subscribe, () => schedule)
}

export function useThemePreference(): ThemePreference {
  // Re-read on every theme notification (the preference lives in storage)
  useSyncExternalStore(subscribe, getSnapshot)
  return getPreferenceSnapshot()
}
