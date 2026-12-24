import { readStorage, writeStorage } from './storage'
import { getSunTimes, POLAND_CENTER, type Coordinates } from './sunTimes'

/**
 * Settings of the time-based theme: which theme by day and which by night, and
 * when the day starts and ends — at sunrise and sunset, or at fixed hours.
 */

export type ScheduledTheme = 'light' | 'dark' | 'sepia' | 'sepia-dark'
export type ScheduleMode = 'sun' | 'fixed'

export interface ThemeSchedule {
  day: ScheduledTheme
  night: ScheduledTheme
  mode: ScheduleMode
  /** "HH:MM", used in fixed mode */
  dayStart: string
  nightStart: string
  /** Rounded device location for sun times; absent means the centre of Poland. */
  place?: Coordinates
}

export const SCHEDULE_STORAGE_KEY = 'theme-schedule'

export const DEFAULT_SCHEDULE: ThemeSchedule = {
  day: 'light',
  night: 'sepia-dark',
  mode: 'sun',
  dayStart: '07:00',
  nightStart: '20:00',
}

const THEMES: ScheduledTheme[] = ['light', 'dark', 'sepia', 'sepia-dark']
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

const isCoordinates = (value: unknown): value is Coordinates =>
  typeof value === 'object' && value !== null
  && Number.isFinite((value as Coordinates).latitude) && Math.abs((value as Coordinates).latitude) <= 90
  && Number.isFinite((value as Coordinates).longitude) && Math.abs((value as Coordinates).longitude) <= 180

/** Reads the saved schedule; anything missing or damaged falls back to the defaults. */
export function readSchedule(): ThemeSchedule {
  let saved: Partial<ThemeSchedule> = {}
  try {
    saved = JSON.parse(readStorage(SCHEDULE_STORAGE_KEY) ?? '{}') ?? {}
  } catch {
    saved = {}
  }
  return {
    day: THEMES.includes(saved.day as ScheduledTheme) ? saved.day as ScheduledTheme : DEFAULT_SCHEDULE.day,
    night: THEMES.includes(saved.night as ScheduledTheme) ? saved.night as ScheduledTheme : DEFAULT_SCHEDULE.night,
    mode: saved.mode === 'fixed' ? 'fixed' : 'sun',
    dayStart: TIME_PATTERN.test(saved.dayStart ?? '') ? saved.dayStart as string : DEFAULT_SCHEDULE.dayStart,
    nightStart: TIME_PATTERN.test(saved.nightStart ?? '') ? saved.nightStart as string : DEFAULT_SCHEDULE.nightStart,
    place: isCoordinates(saved.place) ? saved.place : undefined,
  }
}

export function writeSchedule(schedule: ThemeSchedule) {
  writeStorage(SCHEDULE_STORAGE_KEY, JSON.stringify(schedule))
}

const atTime = (date: Date, time: string) => {
  const [hours, minutes] = time.split(':').map(Number)
  const result = new Date(date)
  result.setHours(hours, minutes, 0, 0)
  return result
}

/** When the day theme starts and ends on the calendar day of `date`. */
export function getDayBounds(schedule: ThemeSchedule, date: Date): { dayStart: Date; nightStart: Date } {
  if (schedule.mode === 'sun') {
    const { sunrise, sunset } = getSunTimes(date, schedule.place ?? POLAND_CENTER)
    // Polar day or night: no sunrise or sunset, so the fixed hours take over.
    if (sunrise && sunset) return { dayStart: sunrise, nightStart: sunset }
  }
  return { dayStart: atTime(date, schedule.dayStart), nightStart: atTime(date, schedule.nightStart) }
}

/** The theme for this moment, and when it changes next. */
export function getScheduledTheme(schedule: ThemeSchedule, now: Date): { theme: ScheduledTheme; until: Date } {
  const today = getDayBounds(schedule, now)
  // Fixed hours may put the night start before the day start (e.g. a day from 20:00 to 7:00).
  const dayFirst = today.dayStart <= today.nightStart
  const inDay = dayFirst
    ? now >= today.dayStart && now < today.nightStart
    : now >= today.dayStart || now < today.nightStart

  const candidates = [today.dayStart, today.nightStart]
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  const next = getDayBounds(schedule, tomorrow)
  candidates.push(next.dayStart, next.nightStart)
  const until = candidates.filter((time) => time > now).sort((a, b) => a.getTime() - b.getTime())[0]

  return { theme: inDay ? schedule.day : schedule.night, until }
}
