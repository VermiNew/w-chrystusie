import { LuCalendarDays, LuHandHeart, LuList } from 'react-icons/lu'
import { Link } from 'react-router-dom'
import { prayerCatalog, type ContentCatalogEntry } from '../data/contentCatalog'
import { prayerForDay } from '../data/dayTexts'
import { loadAllPrayers, loadPrayerEntry } from '../data/contentLoaders'
import ContentCollectionPage from '../components/ContentCollectionPage'
import { prayerPath } from '../data/entryPaths'

const categoryOrder = [
  'Modlitwy codzienne',
  'Litanie',
  'Koronki',
  'Modlitwy maryjne',
  'Modlitwy do Matki Bożej Szkaplerznej',
  'Modlitwy do Ducha Świętego',
  'Modlitwy o zdrowie',
  'Modlitwy za zmarłych',
  'Modlitwy za rodzinę',
  'Modlitwy za wstawiennictwem świętych',
  'Modlitwy za bliźnich',
  'Modlitwy osobiste',
  'Modlitwy w podróży',
  'Akty i ofiarowania',
  'Nabożeństwa',
  'Sakramenty',
  'Katechizm',
]

// Kind of prayer, read from the first word of the title.
const prayerTypes = [
  { type: 'Litanie', prefixes: ['Litania'] },
  { type: 'Nowenny', prefixes: ['Nowenna'] },
  { type: 'Koronki', prefixes: ['Koronka'] },
  { type: 'Akty', prefixes: ['Akt'] },
  { type: 'Drogi krzyżowe', prefixes: ['Droga Krzyżowa', 'Droga krzyżowa'] },
  { type: 'Hymny', prefixes: ['Hymn'] },
]
// Everything that is not one of the kinds above
const otherPrayersType = 'Pozostałe'

const types = {
  label: 'Rodzaj',
  typeOrder: [...prayerTypes.map(({ type }) => type), otherPrayersType],
  getType: (prayer: ContentCatalogEntry) => prayerTypes.find(({ prefixes }) => prefixes.some(
    (prefix) => prayer.title === prefix || prayer.title.startsWith(`${prefix} `),
  ))?.type ?? otherPrayersType,
}

const labels = {
  title: 'Modlitwy',
  siblingNav: 'Nawigacja między modlitwami',
  filterPlaceholder: 'Tytuł lub treść modlitwy...',
  emptyFilter: 'Brak modlitw pasujących do wybranych filtrów.',
}

export default function PrayersPage() {
  const prayerOfDay = prayerForDay(prayerCatalog).entry

  return (
    <ContentCollectionPage
      items={prayerCatalog}
      loadEntry={loadPrayerEntry}
      loadAllEntries={loadAllPrayers}
      kind="prayer"
      basePath="/modlitwy"
      scrollKey="prayers-scroll"
      categoryKey="prayers-category"
      anchorPrefix="prayer-category"
      categoryOrder={categoryOrder}
      textClassName="prayer-text"
      listClassName="prayer-list"
      itemClassName="prayer-item"
      labels={labels}
      types={types}
      renderDetailFooter={(selected, prepareListReturn) => (
        <nav className="content-next-actions" aria-labelledby="content-next-actions-title">
          <h2 id="content-next-actions-title">Co dalej?</h2>
          <div>
            <Link to="/modlitwy" onClick={prepareListReturn}>
              <LuList aria-hidden="true" /> Wróć do modlitw
            </Link>
            <Link to="/rozaniec">
              <LuHandHeart aria-hidden="true" /> Różaniec
            </Link>
            <Link to="/koronka">
              <LuHandHeart aria-hidden="true" /> Koronka
            </Link>
            {selected.id !== prayerOfDay.id && (
              <Link to={prayerPath(prayerOfDay.id)}>
                <LuCalendarDays aria-hidden="true" /> Modlitwa na dziś
              </Link>
            )}
          </div>
        </nav>
      )}
    />
  )
}
