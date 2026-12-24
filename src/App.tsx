import { BrowserRouter, Navigate, Routes, Route, useLocation, useNavigate, useNavigationType, useParams } from 'react-router-dom'
import { useEffect, useLayoutEffect, useRef, useState, Suspense } from 'react'
import { flushSync } from 'react-dom'
import Header from './components/Header'
import ReminderToast from './components/ReminderToast'
import SeoMetadata from './components/SeoMetadata'
import ErrorBoundary from './components/ErrorBoundary'
import './App.css'
import {
  AnnouncementsPage, BreviaryPage, CalendarPage, ChapletPage, HomePage, MayDevotionPage, NotFoundPage, PrayersPage,
  PsalmsPage, RosaryPage, ScriptureBookPage, ScripturePage, SearchPage, SongbookPage, SourcesPage, SupportPage,
  preloadPage,
} from './routing/pages'
import { canAnimatePages, getPageDirection, runPageTransition } from './routing/pageTransition'

// The catalog slug of the Psalms is "psalmow", but they live under /pismo-swiete/psalmy.
function PsalmsSlugRedirect() {
  const { id } = useParams()
  return <Navigate to={id ? `/pismo-swiete/psalmy/${id}` : '/pismo-swiete/psalmy'} replace />
}

function AppRoutes() {
  const currentLocation = useLocation()
  const navigate = useNavigate()
  const currentNavigationType = useNavigationType()

  // The page on screen can lag the address for one transition: the old page stays until the new
  // one's code is ready, then both are swapped inside a view transition.
  const [shown, setShown] = useState({ location: currentLocation, navigationType: currentNavigationType })
  const animate = canAnimatePages() && currentLocation.pathname !== shown.location.pathname
  if (currentLocation.key !== shown.location.key && !animate) {
    setShown({ location: currentLocation, navigationType: currentNavigationType })
  }

  useEffect(() => {
    if (!animate || currentLocation.key === shown.location.key) return
    let cancelled = false
    const next = { location: currentLocation, navigationType: currentNavigationType }
    const direction = getPageDirection(shown.location.pathname, currentLocation.pathname, currentNavigationType === 'POP')
    preloadPage(currentLocation.pathname)
      .catch(() => undefined)
      .then(() => {
        if (!cancelled) runPageTransition(direction, () => flushSync(() => setShown(next)))
      })
    return () => {
      cancelled = true
    }
  }, [animate, currentLocation, currentNavigationType, shown.location])

  const location = shown.location
  const navigationType = shown.navigationType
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
      <main className="main" id="tresc" tabIndex={-1} key={location.pathname}>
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

// Keyboard users can jump over the eight header links straight to the page
function SkipLink() {
  return (
    <a
      className="skip-link"
      href="#tresc"
      onClick={(event) => {
        event.preventDefault()
        document.getElementById('tresc')?.focus()
      }}
    >
      Przejdź do treści
    </a>
  )
}

function App() {
  return (
    <BrowserRouter>
      <SkipLink />
      <Header />
      <AppRoutes />
      <ReminderToast />
    </BrowserRouter>
  )
}

export default App
