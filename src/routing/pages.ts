import { lazyPage, type LazyPage } from './lazyPage'

// Route-level code splitting — pages load on demand (or ahead of time, see preloadPage)
export const HomePage = lazyPage(() => import('../pages/HomePage'))
export const PrayersPage = lazyPage(() => import('../pages/PrayersPage'))
export const ScripturePage = lazyPage(() => import('../pages/ScripturePage'))
export const PsalmsPage = lazyPage(() => import('../pages/PsalmsPage'))
export const ScriptureBookPage = lazyPage(() => import('../pages/ScriptureBookPage'))
export const SongbookPage = lazyPage(() => import('../pages/SongbookPage'))
export const RosaryPage = lazyPage(() => import('../pages/RosaryPage'))
export const ChapletPage = lazyPage(() => import('../pages/ChapletPage'))
export const AnnouncementsPage = lazyPage(() => import('../pages/AnnouncementsPage'))
export const MayDevotionPage = lazyPage(() => import('../pages/MayDevotionPage'))
export const SearchPage = lazyPage(() => import('../pages/SearchPage'))
export const SourcesPage = lazyPage(() => import('../pages/SourcesPage'))
export const SupportPage = lazyPage(() => import('../pages/SupportPage'))
export const CalendarPage = lazyPage(() => import('../pages/CalendarPage'))
export const BreviaryPage = lazyPage(() => import('../pages/BreviaryPage'))
export const NotFoundPage = lazyPage(() => import('../pages/NotFoundPage'))

const ALL_PAGES = [
  HomePage, PrayersPage, ScripturePage, PsalmsPage, ScriptureBookPage, SongbookPage, RosaryPage, ChapletPage,
  AnnouncementsPage, MayDevotionPage, SearchPage, SourcesPage, SupportPage, CalendarPage, BreviaryPage, NotFoundPage,
]

/** The page component a path opens, mirroring the routes below. */
function pageForPath(pathname: string): LazyPage {
  const parts = pathname.split('/').filter(Boolean)
  const [first, second] = parts
  if (!first) return HomePage
  if (first === 'pismo-swiete') {
    if (!second) return ScripturePage
    return second === 'psalmy' || second === 'psalmow' ? PsalmsPage : ScriptureBookPage
  }
  const bySection: Record<string, LazyPage> = {
    modlitwy: PrayersPage,
    psalmy: PsalmsPage,
    spiewnik: SongbookPage,
    rozaniec: RosaryPage,
    koronka: ChapletPage,
    ogloszenia: AnnouncementsPage,
    'nabozenstwo-majowe': MayDevotionPage,
    kalendarz: CalendarPage,
    'liturgia-godzin': BreviaryPage,
    brewiarz: BreviaryPage,
    szukaj: SearchPage,
    zrodla: SourcesPage,
    wesprzyj: SupportPage,
  }
  return bySection[first] ?? NotFoundPage
}

/** Loads the code of the page at `pathname`, so the first render shows it at once. */
export const preloadPage = (pathname: string) => pageForPath(pathname).preload()

/** Loads every page in the background, so moving between sections never shows an empty frame. */
export function preloadAllPages() {
  for (const page of ALL_PAGES) page.preload().catch(() => {})
}

