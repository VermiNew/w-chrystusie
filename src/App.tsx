import { BrowserRouter, Navigate, Routes, Route, useLocation, useNavigate, useNavigationType, useParams } from 'react-router-dom'
import { useEffect, useLayoutEffect, useRef, Suspense } from 'react'
import Header from './components/Header'
import ReminderToast from './components/ReminderToast'
import SeoMetadata from './components/SeoMetadata'
import ErrorBoundary from './components/ErrorBoundary'
import './App.css'
import {
  AnnouncementsPage, BreviaryPage, CalendarPage, ChapletPage, HomePage, MayDevotionPage, NotFoundPage, PrayersPage,
  PsalmsPage, RosaryPage, ScriptureBookPage, ScripturePage, SearchPage, SongbookPage, SourcesPage, SupportPage,
} from './routing/pages'

// The catalog slug of the Psalms is "psalmow", but they live under /pismo-swiete/psalmy.
function PsalmsSlugRedirect() {
  const { id } = useParams()
  return <Navigate to={id ? `/pismo-swiete/psalmy/${id}` : '/pismo-swiete/psalmy'} replace />
}

function AppRoutes() {
  const location = useLocation()
  const navigate = useNavigate()

  const navigationType = useNavigationType()
  const scrollPositions = useRef(new Map<string, number>())

  // Remember how far each history entry was scrolled, to return there with Back.
  useEffect(() => {
    const save = () => scrollPositions.current.set(location.key, window.scrollY)
    window.addEventListener('scroll', save, { passive: true })
    return () => window.removeEventListener('scroll', save)
  }, [location.key])

  useLayoutEffect(() => {
    // Lists of prayers and songs restore their own position (with the open category).
    if (location.pathname === '/modlitwy' || location.pathname === '/spiewnik') return

    const saved = scrollPositions.current.get(location.key)
    if (navigationType === 'POP' && saved !== undefined) {
      // Content that loads a moment later (a chapter, a psalm) may not be tall enough yet: retry briefly.
      let frame = 0
      let attempts = 0
      const restore = () => {
        window.scrollTo(0, saved)
        if (Math.abs(window.scrollY - saved) > 2 && attempts++ < 30) frame = requestAnimationFrame(restore)
      }
      restore()
      return () => cancelAnimationFrame(frame)
    }

    const isContentDetail = ['/modlitwy/', '/spiewnik/', '/pismo-swiete/'].some(
      (prefix) => location.pathname.startsWith(prefix) && location.pathname.length > prefix.length,
    )
    if (isContentDetail) return

    window.scrollTo(0, 0)
  }, [location.key, location.pathname, navigationType])

  // '/' key as a global shortcut to jump to search
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault()
        navigate('/szukaj')
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [navigate])

  return (
    // key forces a full remount on route change, resetting all page-level state
    <>
      <SeoMetadata />
      <main className="main" key={location.pathname}>
        <ErrorBoundary>
          <Suspense fallback={<div className="page-loading" aria-hidden="true" />}>
            <Routes location={location}>
              <Route path="/" element={<HomePage />} />
              <Route path="/modlitwy" element={<PrayersPage />} />
              <Route path="/modlitwy/:id" element={<PrayersPage />} />
              <Route path="/pismo-swiete" element={<ScripturePage />} />
              <Route path="/pismo-swiete/psalmy" element={<PsalmsPage />} />
              <Route path="/pismo-swiete/psalmy/:id" element={<PsalmsPage />} />
              <Route path="/pismo-swiete/psalmow" element={<PsalmsSlugRedirect />} />
              <Route path="/pismo-swiete/psalmow/:id" element={<PsalmsSlugRedirect />} />
              <Route path="/pismo-swiete/:book" element={<ScriptureBookPage />} />
              <Route path="/pismo-swiete/:book/:chapter" element={<ScriptureBookPage />} />
              <Route path="/psalmy" element={<PsalmsPage />} />
              <Route path="/psalmy/:id" element={<PsalmsPage />} />
              <Route path="/spiewnik" element={<SongbookPage />} />
              <Route path="/spiewnik/:id" element={<SongbookPage />} />
              <Route path="/rozaniec" element={<RosaryPage />} />
              <Route path="/koronka" element={<ChapletPage />} />
              <Route path="/ogloszenia" element={<AnnouncementsPage />} />
              <Route path="/ogloszenia/:id" element={<AnnouncementsPage />} />
              <Route path="/nabozenstwo-majowe" element={<MayDevotionPage />} />
              <Route path="/kalendarz" element={<CalendarPage />} />
              <Route path="/liturgia-godzin" element={<BreviaryPage />} />
              <Route path="/brewiarz" element={<Navigate to="/liturgia-godzin" replace />} />
              <Route path="/szukaj" element={<SearchPage />} />
              <Route path="/zrodla" element={<SourcesPage />} />
              <Route path="/wesprzyj" element={<SupportPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>
    </>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Header />
      <AppRoutes />
      <ReminderToast />
    </BrowserRouter>
  )
}

export default App
