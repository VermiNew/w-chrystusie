import { LuChevronDown, LuHistory, LuKeyboard, LuX } from 'react-icons/lu'
import { Fragment, useEffect, useState, useMemo, useRef, type KeyboardEventHandler, type ReactNode, type Ref } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { prayers } from '../data/prayers'
import { songs } from '../data/songs'
import { psalms } from '../data/psalms'
import { announcements } from '../data/announcements'
import { scriptureBooksBySlug } from '../data/scriptureCatalog'
import { loadScriptureBook, scriptureBookSlugs } from '../data/scriptureBookLoaders'
import { normalizeSearchText } from '../data/searchText'
import { pluralPl } from '../data/plural'
import { addSearchHistory, clearSearchHistory, readSearchHistory, removeSearchHistory } from '../data/searchHistory'

type ResultType = 'prayer' | 'song' | 'psalm' | 'scripture' | 'announcement'
type SearchSection = 'all' | ResultType
type SearchScope = 'all' | 'title' | 'content'

interface SearchResult {
  type: ResultType
  key: string
  href: string
  title: string
  category?: string
  content: string
  normalizedContent: string
}

interface SearchGroups {
  titleMatches: SearchResult[]
  contentMatches: SearchResult[]
}

interface SearchDocument extends SearchResult {
  normalizedTitle: string
}

// Sections that have no category filter of their own
const SECTIONS_WITHOUT_CATEGORIES: SearchSection[] = ['psalm', 'scripture']

const FALLBACK_CATEGORY = 'Bez kategorii'
const SNIPPET_LENGTH = 180

const normalize = normalizeSearchText

const compactContent = (content: string) => content
  .replace(/[#*_>`[\]]/g, '')
  .replace(/\s+/g, ' ')
  .trim()

interface DocumentInput {
  type: ResultType
  key: string
  href: string
  title: string
  category?: string
  rawContent: string
  // Verse citations ("Psalm 23:1") are not meaningful title matches
  titleSearchable?: boolean
}

function createSearchDocument({ titleSearchable = true, rawContent, ...input }: DocumentInput): SearchDocument {
  const content = compactContent(rawContent)
  return {
    ...input,
    content,
    normalizedTitle: titleSearchable ? normalize(input.title) : '',
    normalizedContent: normalize(content),
  }
}

const encodeRouteId = (routeId: string) => encodeURIComponent(routeId)

const searchIndex: SearchDocument[] = [
  ...prayers.map((prayer) => createSearchDocument({
    type: 'prayer',
    key: `prayer-${prayer.id}`,
    href: `/modlitwy/${encodeRouteId(prayer.id)}`,
    title: prayer.title,
    category: prayer.category,
    rawContent: prayer.body,
  })),
  ...songs.map((song) => createSearchDocument({
    type: 'song',
    key: `song-${song.id}`,
    href: `/spiewnik/${encodeRouteId(song.id)}`,
    title: song.title,
    category: song.category,
    rawContent: song.body,
  })),
  ...psalms.flatMap((psalm) => psalm.verses.map((verse) => createSearchDocument({
    type: 'psalm',
    key: `psalm-${psalm.number}:${verse.number}`,
    href: `/pismo-swiete/psalmy/${psalm.number}`,
    title: `${psalm.title}:${verse.number}`,
    category: 'Psalmy',
    rawContent: verse.text,
  }))),
  ...announcements.map((announcement) => createSearchDocument({
    type: 'announcement',
    key: `announcement-${announcement.id}`,
    href: `/ogloszenia/${encodeRouteId(announcement.id)}`,
    title: announcement.title,
    category: announcement.category,
    rawContent: announcement.body,
  })),
]

// The other 63 books (~4 MB of text) are indexed only once somebody actually
// searches them, so opening the search page stays light. Offline this still
// works, because the service worker precaches every book chunk.
let scriptureIndexPromise: Promise<SearchDocument[]> | null = null

function loadScriptureIndex(): Promise<SearchDocument[]> {
  scriptureIndexPromise ??= Promise.all(scriptureBookSlugs.map(async (slug) => {
    const book = await loadScriptureBook(slug)
    const bookSlug = scriptureBooksBySlug[slug]?.slug ?? slug
    return book.chapters.flatMap((chapter) => chapter.verses.map((verse) => createSearchDocument({
      type: 'scripture',
      key: `scripture-${book.id}:${chapter.number}:${verse.number}`,
      href: `/pismo-swiete/${bookSlug}/${chapter.number}`,
      title: `${book.name} ${chapter.number},${verse.number}`,
      category: 'Pismo Święte',
      rawContent: verse.text,
      titleSearchable: false,
    })))
  }))
    .then((books) => books.flat())
    .catch((error: unknown) => {
      scriptureIndexPromise = null
      throw error
    })
  return scriptureIndexPromise
}

function getContextSnippet(content: string, normalizedContent: string, normalizedQuery: string): string {
  const matchIndex = normalizedContent.indexOf(normalizedQuery)

  if (content.length <= SNIPPET_LENGTH) return content
  if (matchIndex < 0) return `${content.slice(0, SNIPPET_LENGTH).trim()}…`

  const contextBefore = Math.floor((SNIPPET_LENGTH - normalizedQuery.length) / 2)
  const start = Math.max(0, matchIndex - contextBefore)
  const end = Math.min(content.length, start + SNIPPET_LENGTH)

  return `${start > 0 ? '…' : ''}${content.slice(start, end).trim()}${end < content.length ? '…' : ''}`
}

function getTitleRank(title: string, query: string): number {
  const normalizedTitle = normalize(title)
  const normalizedQuery = normalize(query)
  if (normalizedTitle === normalizedQuery) return 0
  if (normalizedTitle.startsWith(normalizedQuery)) return 1
  return 2
}

function sortTitleMatches(results: SearchResult[], query: string): SearchResult[] {
  return results.sort((a, b) => {
    const rankDifference = getTitleRank(a.title, query) - getTitleRank(b.title, query)
    return rankDifference || a.title.localeCompare(b.title, 'pl')
  })
}

function searchEntries(
  documents: readonly SearchDocument[],
  query: string,
  section: SearchSection,
  category: string,
  scope: SearchScope,
): SearchGroups {
  const normalizedQuery = normalize(query)
  const titleMatches: SearchResult[] = []
  const contentMatches: SearchResult[] = []
  if (!normalizedQuery) return { titleMatches, contentMatches }

  for (const document of documents) {
    if (section !== 'all' && document.type !== section) continue
    if (category !== 'all' && (document.category ?? FALLBACK_CATEGORY) !== category) continue

    if (scope !== 'content' && document.normalizedTitle.includes(normalizedQuery)) {
      titleMatches.push(document)
      continue
    }

    if (scope !== 'title' && document.normalizedContent.includes(normalizedQuery)) {
      contentMatches.push(document)
    }
  }

  return {
    titleMatches: sortTitleMatches(titleMatches, query),
    contentMatches,
  }
}

const typeLabels: Record<ResultType, string> = {
  prayer: 'Modlitwa',
  song: 'Pieśń',
  psalm: 'Psalm',
  scripture: 'Pismo Święte',
  announcement: 'Ogłoszenie',
}

const DEBOUNCE_MS = 200
const RESULTS_PAGE_SIZE = 12

function highlightQuery(text: string, query: string): ReactNode {
  if (!query) return text

  const displayText = text.normalize('NFC')
  const normalizedText = normalize(displayText)
  const normalizedQuery = normalize(query)
  if (!normalizedQuery) return displayText
  const parts: ReactNode[] = []
  let cursor = 0
  let matchIndex = normalizedText.indexOf(normalizedQuery)

  while (matchIndex >= 0) {
    if (matchIndex > cursor) {
      parts.push(<Fragment key={`text-${cursor}`}>{displayText.slice(cursor, matchIndex)}</Fragment>)
    }

    const matchEnd = matchIndex + normalizedQuery.length
    parts.push(
      <mark key={`match-${matchIndex}`} className="search-highlight">
        {displayText.slice(matchIndex, matchEnd)}
      </mark>,
    )
    cursor = matchEnd
    matchIndex = normalizedText.indexOf(normalizedQuery, cursor)
  }

  if (cursor === 0) return displayText
  if (cursor < displayText.length) {
    parts.push(<Fragment key={`text-${cursor}`}>{displayText.slice(cursor)}</Fragment>)
  }

  return parts
}

interface SearchResultItemProps {
  result: SearchResult
  query: string
  resultRef?: Ref<HTMLAnchorElement>
  onKeyDown?: KeyboardEventHandler<HTMLAnchorElement>
  onOpen?: () => void
}

function SearchResultItem({ result, query, resultRef, onKeyDown, onOpen }: SearchResultItemProps) {
  const snippet = getContextSnippet(result.content, result.normalizedContent, normalize(query))
  // Scripture results already name the book in the title; repeating it as a category adds noise.
  const showCategory = result.category && result.type !== 'scripture'

  return (
    <Link ref={resultRef} onKeyDown={onKeyDown} onClick={onOpen} className="search-result search-result-clickable" to={result.href}>
      <span className="search-result-type">{typeLabels[result.type]}</span>
      {showCategory && <span className="search-result-category">{result.category}</span>}
      <strong className="search-result-title">{highlightQuery(result.title, query)}</strong>
      {snippet && (
        <p className="search-result-snippet">{highlightQuery(snippet, query)}</p>
      )}
    </Link>
  )
}

export default function SearchPage() {
  const searchInputRef = useRef<HTMLInputElement>(null)
  const firstResultRef = useRef<HTMLAnchorElement>(null)
  // The phrase lives in ?q= so going back from a result (or sharing the link) restores it.
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '')
  const [debouncedQuery, setDebouncedQuery] = useState(query)
  const [section, setSection] = useState<SearchSection>('all')
  const [category, setCategory] = useState('all')
  const [scope, setScope] = useState<SearchScope>('all')
  const [visibleTitleCount, setVisibleTitleCount] = useState(RESULTS_PAGE_SIZE)
  const [visibleContentCount, setVisibleContentCount] = useState(RESULTS_PAGE_SIZE)
  const [history, setHistory] = useState(readSearchHistory)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const activeFilterCount = [section !== 'all', category !== 'all', scope !== 'all'].filter(Boolean).length

  const resetVisibleResults = () => {
    setVisibleTitleCount(RESULTS_PAGE_SIZE)
    setVisibleContentCount(RESULTS_PAGE_SIZE)
  }

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    const phrase = debouncedQuery.trim()
    if ((searchParams.get('q') ?? '') === phrase) return
    // replace: typing should not add a history entry per keystroke
    setSearchParams(phrase ? { q: phrase } : {}, { replace: true })
  }, [debouncedQuery, searchParams, setSearchParams])

  const categories = useMemo(() => {
    const values = new Set<string>()
    if (section === 'all' || section === 'prayer') {
      for (const prayer of prayers) values.add(prayer.category ?? FALLBACK_CATEGORY)
    }
    if (section === 'all' || section === 'song') {
      for (const song of songs) values.add(song.category ?? FALLBACK_CATEGORY)
    }
    if (section === 'all' || section === 'announcement') {
      for (const announcement of announcements) values.add(announcement.category)
    }
    return [...values].sort((a, b) => a.localeCompare(b, 'pl'))
  }, [section])

  const trimmed = debouncedQuery.trim()
  const [scriptureDocuments, setScriptureDocuments] = useState<SearchDocument[] | null>(null)
  const [scriptureFailed, setScriptureFailed] = useState(false)
  const needsScripture = trimmed.length >= 2 && (section === 'all' || section === 'scripture')
  const scriptureLoading = needsScripture && !scriptureDocuments && !scriptureFailed

  useEffect(() => {
    if (!needsScripture || scriptureDocuments) return
    let cancelled = false
    loadScriptureIndex().then(
      (documents) => { if (!cancelled) setScriptureDocuments(documents) },
      () => { if (!cancelled) setScriptureFailed(true) },
    )
    return () => { cancelled = true }
  }, [needsScripture, scriptureDocuments])

  const documents = useMemo(
    () => (scriptureDocuments ? [...searchIndex, ...scriptureDocuments] : searchIndex),
    [scriptureDocuments],
  )
  const groups = useMemo(
    () => trimmed.length >= 2
      ? searchEntries(documents, trimmed, section, category, scope)
      : { titleMatches: [], contentMatches: [] },
    [documents, trimmed, section, category, scope],
  )
  const resultCount = groups.titleMatches.length + groups.contentMatches.length
  const visibleTitleMatches = groups.titleMatches.slice(0, visibleTitleCount)
  const visibleContentMatches = groups.contentMatches.slice(0, visibleContentCount)

  const focusFirstResult = () => firstResultRef.current?.focus()

  const rememberQuery = () => setHistory(addSearchHistory(query))

  const applyHistoryPhrase = (phrase: string) => {
    setQuery(phrase)
    setDebouncedQuery(phrase)
    resetVisibleResults()
    searchInputRef.current?.focus()
  }

  const handleSearchInputKeyDown: KeyboardEventHandler<HTMLInputElement> = (event) => {
    if (event.key === 'Enter') {
      rememberQuery()
      return
    }
    if (event.key !== 'ArrowDown' || resultCount === 0) return
    event.preventDefault()
    focusFirstResult()
  }

  const handleFirstResultKeyDown: KeyboardEventHandler<HTMLAnchorElement> = (event) => {
    if (event.key !== 'ArrowUp') return
    event.preventDefault()
    searchInputRef.current?.focus()
  }

  return (
    <div className="page">
      <h1>Szukaj</h1>
      <input
        className="search-input"
        type="text"
        ref={searchInputRef}
        aria-label="Szukana fraza"
        placeholder="Wpisz frazę…"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value)
          resetVisibleResults()
        }}
        onKeyDown={handleSearchInputKeyDown}
        autoFocus
      />
      {/* On phones the three filters fold under one button, so results start right below the field. */}
      <button
        type="button"
        className="search-filters-toggle"
        aria-expanded={filtersOpen}
        aria-controls="search-filters"
        onClick={() => setFiltersOpen((open) => !open)}
      >
        Zawęź wyniki
        {activeFilterCount > 0 && <span className="search-filters-count">{activeFilterCount}</span>}
        <LuChevronDown aria-hidden="true" />
      </button>
      <div
        id="search-filters"
        className={filtersOpen ? 'search-filters is-open' : 'search-filters'}
        aria-label="Filtry wyszukiwania"
      >
        <label>
          Sekcja
          <select
            value={section}
            onChange={(event) => {
              setSection(event.target.value as SearchSection)
              setCategory('all')
              resetVisibleResults()
            }}
          >
            <option value="all">Wszystkie sekcje</option>
            <option value="prayer">Modlitwy</option>
            <option value="song">Pieśni</option>
            <option value="psalm">Psalmy</option>
            <option value="scripture">Pozostałe księgi Pisma</option>
            <option value="announcement">Ogłoszenia</option>
          </select>
        </label>
        <label>
          Kategoria
          <select
            value={category}
            onChange={(event) => {
              setCategory(event.target.value)
              resetVisibleResults()
            }}
            disabled={SECTIONS_WITHOUT_CATEGORIES.includes(section)}
          >
            <option value="all">Wszystkie kategorie</option>
            {categories.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label>
          Szukaj w
          <select
            value={scope}
            onChange={(event) => {
              setScope(event.target.value as SearchScope)
              resetVisibleResults()
            }}
          >
            <option value="all">Tytułach i treści</option>
            <option value="title">Tylko w tytułach</option>
            <option value="content">Tylko w treści</option>
          </select>
        </label>
      </div>
      {!query.trim() && (
        <p className="search-hint search-hint-keyboard"><LuKeyboard /> Naciśnij <kbd>/</kbd> z dowolnej strony, aby szybko przejść do wyszukiwania.</p>
      )}
      {!query.trim() && history.length > 0 && (
        <section className="search-history" aria-labelledby="search-history-title">
          <div className="search-history-header">
            <h2 id="search-history-title"><LuHistory aria-hidden="true" /> Ostatnio szukane</h2>
            <button type="button" className="search-history-clear" onClick={() => setHistory(clearSearchHistory())}>
              Wyczyść
            </button>
          </div>
          <ul>
            {history.map((phrase) => (
              <li key={phrase} className="search-history-item">
                <button type="button" className="search-history-phrase" onClick={() => applyHistoryPhrase(phrase)}>
                  {phrase}
                </button>
                <button
                  type="button"
                  className="search-history-remove"
                  aria-label={`Usuń „${phrase}” z historii wyszukiwania`}
                  title="Usuń z historii"
                  onClick={() => setHistory(removeSearchHistory(phrase))}
                >
                  <LuX aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {query.trim().length === 1 && (
        <p className="search-hint">Wpisz jeszcze co najmniej jeden znak, aby rozpocząć wyszukiwanie.</p>
      )}
      {trimmed.length >= 2 && (
        <p className="search-count" aria-live="polite" aria-atomic="true">
          Znaleziono: {resultCount} {pluralPl(resultCount, 'wynik', 'wyniki', 'wyników')}
        </p>
      )}
      {scriptureLoading && (
        <p className="search-hint" role="status">Wczytywanie Pisma Świętego do wyszukiwania…</p>
      )}
      {needsScripture && scriptureFailed && (
        <p className="search-hint" role="status">Nie udało się wczytać Pisma Świętego — wyniki obejmują pozostałe sekcje.</p>
      )}
      {trimmed.length >= 2 && resultCount === 0 && !scriptureLoading && (
        <p className="search-empty" role="status">Brak wyników dla wybranych filtrów.</p>
      )}
      {groups.titleMatches.length > 0 && (
        <section className="search-group">
          <h2>Tytuły <span>({groups.titleMatches.length})</span></h2>
          <ul className="search-results">
            {visibleTitleMatches.map((result, index) => (
              <li key={result.key}>
                <SearchResultItem
                  result={result}
                  query={trimmed}
                  resultRef={index === 0 ? firstResultRef : undefined}
                  onKeyDown={index === 0 ? handleFirstResultKeyDown : undefined}
                  onOpen={rememberQuery}
                />
              </li>
            ))}
          </ul>
          {visibleTitleCount < groups.titleMatches.length && (
            <button
              type="button"
              className="search-show-more"
              onClick={() => setVisibleTitleCount((count) => count + RESULTS_PAGE_SIZE)}
            >
              Pokaż więcej tytułów
              <span>({groups.titleMatches.length - visibleTitleCount})</span>
            </button>
          )}
        </section>
      )}
      {groups.contentMatches.length > 0 && (
        <section className="search-group">
          <h2>W treści <span>({groups.contentMatches.length})</span></h2>
          <ul className="search-results">
            {visibleContentMatches.map((result, index) => (
              <li key={result.key}>
                <SearchResultItem
                  result={result}
                  query={trimmed}
                  resultRef={groups.titleMatches.length === 0 && index === 0 ? firstResultRef : undefined}
                  onKeyDown={groups.titleMatches.length === 0 && index === 0 ? handleFirstResultKeyDown : undefined}
                  onOpen={rememberQuery}
                />
              </li>
            ))}
          </ul>
          {visibleContentCount < groups.contentMatches.length && (
            <button
              type="button"
              className="search-show-more"
              onClick={() => setVisibleContentCount((count) => count + RESULTS_PAGE_SIZE)}
            >
              Pokaż więcej wyników z treści
              <span>({groups.contentMatches.length - visibleContentCount})</span>
            </button>
          )}
        </section>
      )}
    </div>
  )
}
