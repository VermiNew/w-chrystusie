import { LuArrowLeft, LuRotateCw } from 'react-icons/lu'

interface PrayerCompletionProps {
  message: string
  exitLabel: string
  onRepeat: () => void
  onExit: () => void
}

export default function PrayerCompletion({
  message,
  exitLabel,
  onRepeat,
  onExit,
}: PrayerCompletionProps) {
  return (
    <div className="page prayer-completion-page">
      <section className="prayer-completion" aria-labelledby="prayer-completion-title">
        {/* The last word of the prayer, as in a prayer book: no icon, no label above it */}
        <h1 id="prayer-completion-title">Amen.</h1>
        <p className="prayer-completion-message">{message}</p>
        <p className="prayer-completion-silence">
          Zostań jeszcze przez chwilę w ciszy. Podziękuj Bogu i powierz Mu to,
          co pozostało w Twoim sercu.
        </p>
        <div className="prayer-completion-actions">
          <button className="prayer-completion-button prayer-completion-button--primary" onClick={onRepeat}>
            <LuRotateCw aria-hidden="true" />
            <span>Odmów ponownie</span>
          </button>
          <button className="prayer-completion-button" onClick={onExit}>
            <LuArrowLeft aria-hidden="true" />
            <span>{exitLabel}</span>
          </button>
        </div>
      </section>
    </div>
  )
}
