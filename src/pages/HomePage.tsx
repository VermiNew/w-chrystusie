import { Link } from 'react-router-dom'
import {
  LuArrowRight,
  LuBookOpen,
  LuBookOpenText,
  LuCalendarDays,
  LuChevronRight,
  LuCross,
  LuHandHeart,
  LuMegaphone,
  LuMusic,
  LuSearch,
  LuSparkles,
  LuStar,
} from 'react-icons/lu'
import { RosaryIcon } from '../components/AppIcons'
import { getIndexPrayerOfDay, prayerIndex, songIndex } from '../data/contentIndex'
import { getHourForTime, hourNames, type HourId } from '../data/breviaryHours'
import { colorNames, getLiturgicalDay, getNextCelebration } from '../data/liturgicalCalendar'
import { mysterySets } from '../data/rosary'
import { scriptureCatalog } from '../data/scriptureCatalog'
import { useContentLibrary, type RecentContent } from '../hooks/useContentLibrary'

const sections = [
  { to: '/modlitwy', icon: LuCross, title: 'Modlitwy' },
  { to: '/pismo-swiete', icon: LuBookOpenText, title: 'Pismo Święte' },
  { to: '/liturgia-godzin', icon: LuBookOpen, title: 'Brewiarz' },
  { to: '/spiewnik', icon: LuMusic, title: 'Śpiewnik' },
  { to: '/rozaniec', icon: RosaryIcon, title: 'Różaniec' },
  { to: '/koronka', icon: LuHandHeart, title: 'Koronka' },
  { to: '/kalendarz', icon: LuCalendarDays, title: 'Kalendarz' },
  { to: '/ogloszenia', icon: LuMegaphone, title: 'Ogłoszenia' },
]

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
    time: 'Różaniec na dziś',
    title: rosaryName,
    note: 'Pięć dziesiątków, około 20 minut',
    to: '/rozaniec',
    action: 'Zacznij różaniec',
  }

  if (hour >= 5 && hour < 10) {
    return { time: 'Rano', title: 'Jutrznia', note: 'Modlitwa Kościoła na początek dnia', to: hourPath('lauds'), action: 'Otwórz brewiarz' }
  }
  if (hour === 12) {
    // In Eastertide the Regina Caeli is said in place of the Angelus.
    const id = isEaster && hasPrayer('Regina Caeli') ? 'Regina Caeli' : 'Anioł Pański'
    if (hasPrayer(id)) {
      return { time: 'Południe', title: id, note: 'Modlitwa w samo południe', to: prayerPath(id), action: 'Módl się' }
    }
  }
  if (hour === 15) {
    return { time: 'Godzina 15:00', title: 'Koronka do Miłosierdzia Bożego', note: 'Godzina Miłosierdzia, około 10 minut', to: '/koronka', action: 'Zacznij koronkę' }
  }
  if (hour >= 18 && hour < 21) {
    return { time: 'Wieczorem', title: 'Nieszpory', note: 'Modlitwa Kościoła na wieczór', to: hourPath('vespers'), action: 'Otwórz brewiarz' }
  }
  if (hour >= 21 || hour < 5) {
    return { time: 'Przed snem', title: 'Kompleta', note: 'Ostatnia modlitwa dnia', to: hourPath('compline'), action: 'Otwórz brewiarz' }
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
    { path: prayerPath(prayerOfDay.id), label: 'Modlitwa dnia', title: prayerOfDay.title },
    { path: hourPath(currentHour), label: 'Liturgia Godzin teraz', title: hourNames[currentHour] },
  ]
  if (suggestion.to !== '/rozaniec') {
    today.push({ path: '/rozaniec', label: 'Różaniec na dziś', title: rosarySet.name })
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
            <p className="home-now-time">{suggestion.time}</p>
            <h2 id="home-now-title" className="home-now-title">{suggestion.title}</h2>
            <p className="home-now-note">{suggestion.note}</p>
            <Link to={suggestion.to} className="button-primary home-now-action">
              {suggestion.action}
              <LuArrowRight aria-hidden="true" />
            </Link>
          </section>

          {showContinue && (
            <Link className="home-continue" to={continueTarget.path}>
              <span className="home-continue-icon"><LuSparkles aria-hidden="true" /></span>
              <span className="home-row-text">
                <small>{continueTarget.label}</small>
                <strong>{continueTarget.title}</strong>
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
                      <small>{item.label}</small>
                      <strong>{item.title}</strong>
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
                <LuStar aria-hidden="true" /> Gwiazdka przy modlitwie lub pieśni doda ją tutaj.
              </p>
            )}
          </section>

          {next && (
            <section className="home-section" aria-labelledby="home-next-title">
              <h2 id="home-next-title" className="home-section-title">W kalendarzu</h2>
              <Link to="/kalendarz" className="home-row">
                <span className={`liturgy-color liturgy-color--${next.day.color}`} aria-hidden="true" />
                <span className="home-row-text">
                  <small>{formatShortDay(next.date)}</small>
                  <strong>{next.day.title}</strong>
                </span>
                <LuChevronRight className="home-row-chevron" aria-hidden="true" />
              </Link>
            </section>
          )}
        </aside>
      </div>

      <nav className="home-section" aria-labelledby="home-sections-title">
        <h2 id="home-sections-title" className="home-section-title">Wszystko w aplikacji</h2>
        <ul className="home-tiles">
          {sections.map(({ to, icon: Icon, title }) => (
            <li key={to}>
              <Link to={to} className="home-tile">
                <span className="home-tile-icon"><Icon aria-hidden="true" /></span>
                <span>{title}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link to="/szukaj" className="home-tile">
              <span className="home-tile-icon"><LuSearch aria-hidden="true" /></span>
              <span>Szukaj</span>
            </Link>
          </li>
        </ul>
      </nav>

      <blockquote className="home-verse">
        <p>„Proście, a będzie wam dane; szukajcie, a znajdziecie; kołaczcie, a otworzą wam.”</p>
        <cite>Mt 7,7</cite>
      </blockquote>
    </div>
  )
}
