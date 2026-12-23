import { LuExternalLink, LuFlag, LuHeart } from 'react-icons/lu'
import { support, supportProgress } from '../data/support'

// "70 zł", but "12,50 zł" when there are grosze.
const formatPln = (value: number) =>
  new Intl.NumberFormat('pl-PL', {
    style: 'currency',
    currency: 'PLN',
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value)

const formatDate = (date: string) => {
  const [year, month, day] = date.split('-')
  return year && month && day ? `${Number(day)}.${month}.${year}` : ''
}

export default function SupportPage() {
  const percent = Math.round(supportProgress * 100)
  const reached = support.collected >= support.goal

  return (
    <div className="page support-page">
      <h1>Wesprzyj projekt</h1>
      <p className="page-lead">
        W Chrystusie jest darmowe i nie ma reklam. Utrzymanie strony kosztuje {formatPln(support.goal)} rocznie.
        Jeśli chcesz, możesz dołożyć się do tej kwoty.
      </p>

      <section className="support-card" aria-labelledby="support-goal-title">
        <h2 id="support-goal-title">Na rok {support.period}</h2>
        <p className="support-amount">
          <strong>{formatPln(support.collected)}</strong> z {formatPln(support.goal)}
        </p>
        <div
          className="support-progress"
          role="progressbar"
          aria-labelledby="support-goal-title"
          aria-valuemin={0}
          aria-valuemax={support.goal}
          aria-valuenow={Math.min(support.collected, support.goal)}
          aria-valuetext={`${formatPln(support.collected)} z ${formatPln(support.goal)}`}
        >
          <span style={{ width: `${percent}%` }} />
        </div>
        <p className="support-updated">
          {reached
            ? 'Na ten rok już wystarczy. Dziękuję! To, co przyjdzie ponad cel, pójdzie na kolejny rok.'
            : `Stan na ${formatDate(support.updatedAt)}. Kwotę uzupełniam ręcznie, więc może być kilka dni do tyłu.`}
        </p>
        {support.url ? (
          <a className="button-primary support-button" href={support.url} target="_blank" rel="noopener noreferrer">
            <LuHeart aria-hidden="true" /> Wpłać przez {support.serviceName}
            <LuExternalLink aria-hidden="true" className="support-button-external" />
          </a>
        ) : (
          <p className="support-soon">Przycisk do wpłat pojawi się tu niedługo.</p>
        )}
      </section>

      <section className="support-other" aria-labelledby="support-other-title">
        <h2 id="support-other-title">Bez pieniędzy też pomożesz</h2>
        <p>
          Pomodlić się w intencji projektu, polecić aplikację komuś bliskiemu albo zgłosić błąd w tekście.
          Przy każdej modlitwie i pieśni jest przycisk <LuFlag aria-hidden="true" className="support-inline-icon" />{' '}
          „Zgłoś problem”.
        </p>
      </section>
    </div>
  )
}
