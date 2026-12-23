import { FaArrowRotateLeft, FaMinus, FaPlus } from 'react-icons/fa6'
import { setThemePreference, useThemePreference, type ThemePreference } from '../data/useTheme'
import {
  DEFAULT_FONT_SIZE,
  FONT_SIZE_STEP,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  setContentFontSize,
  useContentFontSize,
} from '../data/useContentFontSize'

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'Jak w telefonie' },
  { value: 'light', label: 'Jasny' },
  { value: 'dark', label: 'Ciemny' },
  { value: 'sepia', label: 'Czytanie jasne' },
  { value: 'sepia-dark', label: 'Czytanie ciemne' },
]

/** Global look settings: theme and reading text size, in one place (settings window). */
export default function AppearanceSettings() {
  const preference = useThemePreference()
  const fontSize = useContentFontSize()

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

      <div className="appearance-font">
        <span className="appearance-font-label">Wielkość tekstu modlitw</span>
        <div className="appearance-font-stepper">
          <button
            type="button"
            aria-label="Zmniejsz tekst"
            disabled={fontSize <= MIN_FONT_SIZE}
            onClick={() => setContentFontSize(fontSize - FONT_SIZE_STEP)}
          >
            <FaMinus aria-hidden="true" />
          </button>
          <output aria-live="polite">{fontSize}%</output>
          <button
            type="button"
            aria-label="Powiększ tekst"
            disabled={fontSize >= MAX_FONT_SIZE}
            onClick={() => setContentFontSize(fontSize + FONT_SIZE_STEP)}
          >
            <FaPlus aria-hidden="true" />
          </button>
          {fontSize !== DEFAULT_FONT_SIZE && (
            <button
              type="button"
              className="appearance-font-reset"
              aria-label="Przywróć 100%"
              title="Przywróć 100%"
              onClick={() => setContentFontSize(DEFAULT_FONT_SIZE)}
            >
              <FaArrowRotateLeft aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
