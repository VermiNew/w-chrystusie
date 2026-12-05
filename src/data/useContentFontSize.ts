import { useSyncExternalStore } from 'react'
import { readStorage, writeStorage } from './storage'

// Size of the reading text (prayers, songs, chaplet, breviary) in percent. One shared value for the
// whole app: the "Aa" control on reading pages and the settings window change the same setting.
const FONT_SIZE_KEY = 'content-font-size'
export const DEFAULT_FONT_SIZE = 100
export const MIN_FONT_SIZE = 90
export const MAX_FONT_SIZE = 160
export const FONT_SIZE_STEP = 10

const readFontSize = () => {
  const stored = Number.parseInt(readStorage(FONT_SIZE_KEY) ?? '', 10)
  return Number.isFinite(stored) && stored >= MIN_FONT_SIZE && stored <= MAX_FONT_SIZE
    ? stored
    : DEFAULT_FONT_SIZE
}

function applyFontSize(size: number) {
  const scale = size / 100
  const root = document.documentElement.style
  root.setProperty('--content-reading-scale', String(scale))
  root.setProperty('--content-reading-font-size', `${1.1 * scale}rem`)
  root.setProperty('--content-focus-font-size', `${1.8 * scale}rem`)
}

let fontSize = readFontSize()
let listeners: (() => void)[] = []
applyFontSize(fontSize)

export function setContentFontSize(size: number) {
  const next = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, Math.round(size / FONT_SIZE_STEP) * FONT_SIZE_STEP))
  if (next === fontSize) return
  fontSize = next
  writeStorage(FONT_SIZE_KEY, String(fontSize))
  applyFontSize(fontSize)
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners = [...listeners, listener]
  return () => { listeners = listeners.filter((l) => l !== listener) }
}

export function useContentFontSize(): number {
  return useSyncExternalStore(subscribe, () => fontSize)
}
