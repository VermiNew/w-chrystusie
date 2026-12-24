import { Link } from 'react-router-dom'
import { LuChevronRight, LuStar } from 'react-icons/lu'
import { getIndexPrayerOfDay, prayerIndex, songIndex } from '../data/contentIndex'
import { getHourForTime, hourNames, type HourId } from '../data/breviaryHours'
import { colorNames, getLiturgicalDay, getNextCelebration } from '../data/liturgicalCalendar'
import { mysterySets } from '../data/rosary'
import { scriptureCatalog } from '../data/scriptureCatalog'
import { useContentLibrary, type RecentContent } from '../hooks/useContentLibrary'

interface ContentTarget {
  path: string
  label: string
  title: string
}

const prayerPath = (id: string) => `/modlitwy/${encodeURIComponent(id)}`
const hourPath = (hour: HourId) => `/liturgia-godzin?godzina=${hour}`

// Resolves a saved item (favourite, recent) from lightweight catalogs only, so the home
// page does not have to download full prayer, psalm or Bible texts.
function getContentTarget({ kind, id }: RecentContent): ContentTarget | null {
  if (kind === 'prayer') {
    const prayer = prayerIndex.find((entry) => entry.id === id)
    return prayer ? { path: prayerPath(id), label: 'Kontynuuj modlitwę', title: prayer.title } : null
  }
  if (kind === 'song') {
    const song = songIndex.find((entry) => entry.id === id)
    return song ? { path: `/spiewnik/${encodeURIComponent(id)}`, label: 'Kontynuuj śpiew', title: song.title } : null
  }
  if (kind === 'psalm') {
    const number = Number(id)
    return Number.isInteger(number) && number >= 1 && number <= 150
      ? { path: `/pismo-swiete/psalmy/${number}`, label: 'Kontynuuj Psalm', title: `Psalm ${number}` }
      : null
  }
  // Scripture chapters are stored as "<book id>:<chapter>", e.g. "jhn:3".
  const [bookId, chapter] = id.split(':')
  const book = scriptureCatalog.find((entry) => entry.id === bookId && entry.isAvailable)
  const chapterNumber = Number(chapter)
  if (!book || !Number.isInteger(chapterNumber) || chapterNumber < 1 || chapterNumber > book.chapterCount) return null
  return {
    path: `/pismo-swiete/${book.slug}/${chapterNumber}`,
    label: 'Kontynuuj czytanie',
    title: `${book.name}, rozdział ${chapterNumber}`,
  }
}

function readSavedPosition(storageKey: string): number {
  try {
    return Number.parseInt(localStorage.getItem(storageKey) ?? '', 10)
  } catch {
    return Number.NaN
  }
}

const hasPrayer = (id: string) => prayerIndex.some((entry) => entry.id === id)

interface NowSuggestion {
  time: string
  title: string
  note: string
  to: string
  action: string
}

/** What fits this moment of the day: the Angelus at noon, the Chaplet at three, and so on. */
function getNowSuggestion(now: Date, isEaster: boolean, rosaryName: string): NowSuggestion {
  const hour = now.getHours()
  const rosary: NowSuggestion = {
    time: 'Dziś',
    title: `Różaniec, ${rosaryName.toLowerCase()}`,
    note: 'Pięć dziesiątków, około 20 minut',
    to: '/rozaniec',
    action: 'Zacznij różaniec',
  }

  if (hour >= 5 && hour < 10) {
    return { time: 'Rano', title: 'Jutrznia', note: 'Liturgia Godzin', to: hourPath('lauds'), action: 'Otwórz brewiarz' }
  }
  if (hour === 12) {
    // In Eastertide the Regina Caeli is said in place of the Angelus.
    const id = isEaster && hasPrayer('Regina Caeli') ? 'Regina Caeli' : 'Anioł Pański'
    if (hasPrayer(id)) {
      return { time: 'Południe', title: id, note: 'Krótka modlitwa maryjna', to: prayerPath(id), action: 'Módl się' }
    }
  }
  if (hour === 15) {
    return { time: '15:00', title: 'Koronka do Miłosierdzia Bożego', note: 'Godzina Miłosierdzia, około 10 minut', to: '/koronka', action: 'Zacznij koronkę' }
  }
  if (hour >= 18 && hour < 21) {
    return { time: 'Wieczór', title: 'Nieszpory', note: 'Liturgia Godzin', to: hourPath('vespers'), action: 'Otwórz brewiarz' }
  }
  if (hour >= 21 || hour < 5) {
    return { time: 'Noc', title: 'Kompleta', note: 'Modlitwa przed snem', to: hourPath('compline'), action: 'Otwórz brewiarz' }
  }
  return rosary
}

const formatDate = (date: Date) => {
  const text = date.toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })
  return text.charAt(0).toUpperCase() + text.slice(1)
}
const formatShortDay = (date: Date) => date.toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })

export default function HomePage() {
  const now = new Date()
  const { latestRecent, favorites } = useContentLibrary('prayer')
  const continueTarget = latestRecent ? getContentTarget(latestRecent) : null
  const savedPosition = latestRecent
    ? readSavedPosition(`reading-position:${latestRecent.kind}:${latestRecent.id}`)
    : Number.NaN
  const showContinue = continueTarget && Number.isFinite(savedPosition) && savedPosition >= 40
  const prayerOfDay = getIndexPrayerOfDay()
  const day = getLiturgicalDay(now)
  const next = getNextCelebration(now)
  const rosarySet = mysterySets.find((set) => set.days.includes(now.getDay())) ?? mysterySets[0]
  const suggestion = getNowSuggestion(now, day.season.id === 'easter', rosarySet.name)
  const currentHour = getHourForTime(now)
  const favoriteTargets = favorites
    .map((item) => getContentTarget(item))
    .filter((target): target is ContentTarget => target !== null)
    .slice(0, 8)

  const today: ContentTarget[] = [
    { path: prayerPath(prayerOfDay.id), label: 'Modlitwa', title: prayerOfDay.title },
  ]
  // The "Teraz" card may already point to this hour of the breviary
  if (suggestion.to !== hourPath(currentHour)) {
    today.push({ path: hourPath(currentHour), label: 'Liturgia Godzin na tę porę', title: hourNames[currentHour] })
  }
  if (suggestion.to !== '/rozaniec') {
    today.push({ path: '/rozaniec', label: 'Różaniec', title: rosarySet.name })
  }

  return (
    <div className="home">
      <header className="home-heading">
        <p className="home-date">{formatDate(now)}</p>
        <h1 className="home-day">
          <span className={`liturgy-color liturgy-color--${day.color}`} aria-hidden="true" />
          {day.title}
        </h1>
        <p className="home-day-meta">
          {day.season.name} · kolor szat {colorNames[day.color]}
          {day.holyDayOfObligation && <> · <strong>dzień święty nakazany</strong></>}
        </p>
      </header>

      <div className="home-layout">
        <div className="home-main">
          <section className="home-now" aria-labelledby="home-now-title">
            <h2 id="home-now-title" className="home-now-title">{suggestion.title}</h2>
            <p className="home-now-note">{suggestion.time} · {suggestion.note}</p>
            <Link to={suggestion.to} className="button-primary home-now-action">
              {suggestion.action}
            </Link>
          </section>

          {showContinue && (
            <Link className="home-continue" to={continueTarget.path}>
              <span className="home-row-text">
                <strong>{continueTarget.title}</strong>
                <small>{continueTarget.label}</small>
              </span>
              <LuChevronRight className="home-row-chevron" aria-hidden="true" />
            </Link>
          )}

          <section className="home-section" aria-labelledby="home-today-title">
            <h2 id="home-today-title" className="home-section-title">Na dziś</h2>
            <ul className="home-list">
              {today.map((item) => (
                <li key={item.path}>
                  <Link to={item.path} className="home-row">
                    <span className="home-row-text">
                      <strong>{item.title}</strong>
                      <small>{item.label}</small>
                    </span>
                    <LuChevronRight className="home-row-chevron" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="home-side">
          <section className="home-section" aria-labelledby="home-favorites-title">
            <h2 id="home-favorites-title" className="home-section-title">Ulubione</h2>
            {favoriteTargets.length > 0 ? (
              <ul className="home-chips">
                {favoriteTargets.map((item) => (
                  <li key={item.path}>
                    <Link to={item.path} className="home-chip">{item.title}</Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="home-empty">
                <LuStar aria-hidden="true" /> Dotknij gwiazdki przy modlitwie lub pieśni, a pojawi się tutaj.
              </p>
            )}
          </section>

          {next && (
            <section className="home-section" aria-labelledby="home-next-title">
              <h2 id="home-next-title" className="home-section-title">W kalendarzu</h2>
              <Link to="/kalendarz" className="home-row">
                <span className={`liturgy-color liturgy-color--${next.day.color}`} aria-hidden="true" />
                <span className="home-row-text">
                  <strong>{next.day.title}</strong>
                  <small>{formatShortDay(next.date)}</small>
                </span>
                <LuChevronRight className="home-row-chevron" aria-hidden="true" />
              </Link>
            </section>
          )}
        </aside>
      </div>

      <blockquote className="home-verse">
        <p>„Proście, a będzie wam dano; szukajcie, a najdziecie; kołaczcie, a będzie wam otworzono.”</p>
        <cite>Mt 7,7</cite>
      </blockquote>
    </div>
  )
}
