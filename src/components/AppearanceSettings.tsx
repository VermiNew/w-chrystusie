import { LuMinus, LuPlus, LuRotateCcw } from 'react-icons/lu'
import { setThemePreference, useThemePreference, type ThemePreference } from '../data/useTheme'
import {
  DEFAULT_FONT_SIZE,
  FONT_SIZE_STEP,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  setContentFontSize,
  useContentFontSize,
} from '../data/useContentFontSize'
import { setAccessibilityMode, setLiturgicalAccent, useAppearance } from '../data/useAppearance'
import { colorNames } from '../data/liturgicalCalendar'
import ThemeScheduleSettings from './ThemeScheduleSettings'

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'Automatycznie' },
  { value: 'light', label: 'Jasny' },
  { value: 'dark', label: 'Ciemny' },
  { value: 'sepia', label: 'Czytanie jasne' },
  { value: 'sepia-dark', label: 'Czytanie ciemne' },
  { value: 'schedule', label: 'Według pory dnia' },
]

/** Global look settings: theme (also by time of day), reading text size, liturgical accent and accessibility mode (settings window). */
export default function AppearanceSettings() {
  const preference = useThemePreference()
  const fontSize = useContentFontSize()
  const appearance = useAppearance()

  return (
    <section className="appearance-settings" aria-labelledby="appearance-settings-title">
      <h3 id="appearance-settings-title" className="appearance-settings-title">Wygląd</h3>

      <div className="appearance-settings-row" role="radiogroup" aria-label="Motyw">
        {THEME_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={preference === option.value}
            className={`appearance-option${preference === option.value ? ' appearance-option--active' : ''}`}
            onClick={() => setThemePreference(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>

      {preference === 'schedule' && <ThemeScheduleSettings />}

      <div className="appearance-font">
        <span className="appearance-font-label">Wielkość tekstu modlitw</span>
        <div className="appearance-font-stepper">
          <button
            type="button"
            aria-label="Zmniejsz tekst"
            disabled={fontSize <= MIN_FONT_SIZE}
            onClick={() => setContentFontSize(fontSize - FONT_SIZE_STEP)}
          >
            <LuMinus aria-hidden="true" />
          </button>
          <output aria-live="polite">{fontSize}%</output>
          <button
            type="button"
            aria-label="Powiększ tekst"
            disabled={fontSize >= MAX_FONT_SIZE}
            onClick={() => setContentFontSize(fontSize + FONT_SIZE_STEP)}
          >
            <LuPlus aria-hidden="true" />
          </button>
          {fontSize !== DEFAULT_FONT_SIZE && (
            <button
              type="button"
              className="appearance-font-reset"
              aria-label="Przywróć 100%"
              title="Przywróć 100%"
              onClick={() => setContentFontSize(DEFAULT_FONT_SIZE)}
            >
              <LuRotateCcw aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={appearance.liturgicalAccent}
        className="appearance-switch"
        onClick={() => setLiturgicalAccent(!appearance.liturgicalAccent)}
      >
        <span className="appearance-switch-text">
          <span className="appearance-switch-label">Kolor okresu liturgicznego</span>
          <span className="appearance-switch-desc">
            Kolor przycisków i wyróżnień zmienia się z okresem liturgicznym. Dziś: {colorNames[appearance.todayColor]}
          </span>
        </span>
        <span className={`reminders-toggle${appearance.liturgicalAccent ? ' reminders-toggle--on' : ''}`} aria-hidden="true">
          <span className="reminders-toggle-thumb" />
        </span>
      </button>

      <button
        type="button"
        role="switch"
        aria-checked={appearance.accessibilityMode}
        className="appearance-switch"
        onClick={() => setAccessibilityMode(!appearance.accessibilityMode)}
      >
        <span className="appearance-switch-text">
          <span className="appearance-switch-label">Tryb dostępności</span>
          <span className="appearance-switch-desc">Większy tekst, wyraźne ramki, prosta czcionka, bez animacji</span>
        </span>
        <span className={`reminders-toggle${appearance.accessibilityMode ? ' reminders-toggle--on' : ''}`} aria-hidden="true">
          <span className="reminders-toggle-thumb" />
        </span>
      </button>
    </section>
  )
}
