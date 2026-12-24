import { useEffect, useState } from 'react'
import { LuMapPin, LuMoon, LuSun } from 'react-icons/lu'
import { updateThemeSchedule, useThemeSchedule } from '../data/useTheme'
import { getDayBounds, getScheduledTheme, type ScheduledTheme } from '../data/themeSchedule'

const THEME_NAMES: Record<ScheduledTheme, string> = {
  light: 'Jasny',
  dark: 'Ciemny',
  sepia: 'Czytanie jasne',
  'sepia-dark': 'Czytanie ciemne',
}

const formatTime = (date: Date) => date.toLocaleTimeString('pl-PL', { hour: 'numeric', minute: '2-digit' })

// About 1 km: precise enough for sun times, and the exact place is not kept.
const roundCoordinate = (value: number) => Math.round(value * 100) / 100

type LocationState = 'idle' | 'asking' | 'denied' | 'unavailable'

/** Settings of the time-based theme, shown in the settings window when it is chosen. */
export default function ThemeScheduleSettings() {
  const schedule = useThemeSchedule()
  const [now, setNow] = useState(() => new Date())
  const [locationState, setLocationState] = useState<LocationState>('idle')

  // Keeps "now" and "until" right while the window stays open.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const bounds = getDayBounds({ ...schedule, mode: 'sun' }, now)
  const current = getScheduledTheme(schedule, now)

  const requestDeviceLocation = () => {
    if (!('geolocation' in navigator)) {
      setLocationState('unavailable')
      return
    }
    setLocationState('asking')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        updateThemeSchedule({
          place: { latitude: roundCoordinate(coords.latitude), longitude: roundCoordinate(coords.longitude) },
        })
        setLocationState('idle')
      },
      (error) => setLocationState(error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable'),
      { maximumAge: 24 * 60 * 60 * 1000, timeout: 15_000 },
    )
  }

  return (
    <div className="theme-schedule">
      <div className="theme-schedule-pair">
        <label className="theme-schedule-field">
          <span><LuSun aria-hidden="true" /> W dzień</span>
          <select value={schedule.day} onChange={(event) => updateThemeSchedule({ day: event.target.value as ScheduledTheme })}>
            {Object.entries(THEME_NAMES).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
        </label>
        <label className="theme-schedule-field">
          <span><LuMoon aria-hidden="true" /> W nocy</span>
          <select value={schedule.night} onChange={(event) => updateThemeSchedule({ night: event.target.value as ScheduledTheme })}>
            {Object.entries(THEME_NAMES).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
        </label>
      </div>

      <div className="appearance-settings-row theme-schedule-mode" role="radiogroup" aria-label="Kiedy zmieniać motyw">
        <button
          type="button"
          role="radio"
          aria-checked={schedule.mode === 'sun'}
          className={`appearance-option${schedule.mode === 'sun' ? ' appearance-option--active' : ''}`}
          onClick={() => updateThemeSchedule({ mode: 'sun' })}
        >
          Wschód i zachód słońca
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={schedule.mode === 'fixed'}
          className={`appearance-option${schedule.mode === 'fixed' ? ' appearance-option--active' : ''}`}
          onClick={() => updateThemeSchedule({ mode: 'fixed' })}
        >
          Stałe godziny
        </button>
      </div>

      {schedule.mode === 'sun' ? (
        <div className="theme-schedule-sun">
          <p>
            Dziś wschód o <strong>{formatTime(bounds.dayStart)}</strong>, zachód o <strong>{formatTime(bounds.nightStart)}</strong>
            {schedule.place ? ' (według Twojej lokalizacji).' : ' (dla środka Polski).'}
          </p>
          <div className="theme-schedule-location">
            <button type="button" className="theme-schedule-link" onClick={requestDeviceLocation} disabled={locationState === 'asking'}>
              <LuMapPin aria-hidden="true" />
              {locationState === 'asking' && 'Sprawdzam lokalizację…'}
              {locationState !== 'asking' && (schedule.place ? 'Odśwież lokalizację' : 'Użyj mojej lokalizacji')}
            </button>
            {schedule.place && (
              <button type="button" className="theme-schedule-link" onClick={() => updateThemeSchedule({ place: undefined })}>
                Licz dla środka Polski
              </button>
            )}
          </div>
          {locationState === 'denied' && (
            <p className="theme-schedule-note" role="status">Brak zgody na lokalizację, więc liczę dla środka Polski.</p>
          )}
          {locationState === 'unavailable' && (
            <p className="theme-schedule-note" role="status">Nie udało się ustalić lokalizacji, więc liczę dla środka Polski.</p>
          )}
          <p className="theme-schedule-note">Lokalizacja zostaje tylko na tym urządzeniu. Wschód i zachód są liczone bez internetu.</p>
        </div>
      ) : (
        <div className="theme-schedule-pair">
          <label className="theme-schedule-field">
            <span>Dzień od</span>
            <input
              type="time"
              lang="pl"
              value={schedule.dayStart}
              onChange={(event) => event.target.value && updateThemeSchedule({ dayStart: event.target.value })}
            />
          </label>
          <label className="theme-schedule-field">
            <span>Noc od</span>
            <input
              type="time"
              lang="pl"
              value={schedule.nightStart}
              onChange={(event) => event.target.value && updateThemeSchedule({ nightStart: event.target.value })}
            />
          </label>
        </div>
      )}

      <p className="theme-schedule-now" role="status">
        Teraz: <strong>{THEME_NAMES[current.theme]}</strong>, do {formatTime(current.until)}
      </p>
    </div>
  )
}
