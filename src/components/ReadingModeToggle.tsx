import { LuMaximize2, LuMinimize2, LuPause, LuPlay, LuRotateCcw, LuShare2, LuSquare, LuStar, LuTarget, LuVolume2 } from 'react-icons/lu'
import { StarFilledIcon } from './AppIcons'
import { useEffect, useRef, useState } from 'react'
import { useScreenWakeLock } from '../hooks/useScreenWakeLock'
import { useReadingPosition } from '../hooks/useReadingPosition'
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis'
import ContentFontSizeControl from './ContentFontSizeControl'
import FocusMode from './FocusMode'
import { isPageShortcutBlocked } from '../data/keyboard'
import { createSpeechHighlighter, type SpeechHighlighter } from '../data/speechHighlight'

const AUTO_SCROLL_STEPS = [
  { intervalMs: 4200, distance: 120 },
  { intervalMs: 3200, distance: 160 },
  { intervalMs: 2400, distance: 210 },
]

// Bible chapters render verse numbers as <sup>; reading them aloud ("1 Na początku… 2 …") breaks the flow.
function getReadableText(element: HTMLElement): string {
  if (!element.querySelector('sup')) return element.innerText.trim()
  return Array.from(element.children, (child) => {
    const copy = child.cloneNode(true) as HTMLElement
    copy.querySelectorAll('sup').forEach((number) => number.remove())
    return copy.textContent?.trim() ?? ''
  }).filter(Boolean).join('\n')
}

interface Props {
  contentKey: string
  contentTitle: string
  isFavorite: boolean
  onToggleFavorite: () => void
}

export default function ReadingModeToggle({ contentKey, contentTitle, isFavorite, onToggleFavorite }: Props) {
  const [isActive, setIsActive] = useState(false)
  const [autoScrollActive, setAutoScrollActive] = useState(false)
  const [speedIndex, setSpeedIndex] = useState(1)
  const [shareStatus, setShareStatus] = useState('')
  const [resumeStatusHiddenFor, setResumeStatusHiddenFor] = useState('')
  // Text shown in focus mode (one fragment at a time); null = focus mode closed.
  const [focusText, setFocusText] = useState<string | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const stepStartedAtRef = useRef<number | null>(null)
  const pendingReadingProgressRef = useRef<number | null>(null)
  const controlsRef = useRef<HTMLDivElement>(null)
  const highlighterRef = useRef<SpeechHighlighter | null>(null)
  const { wasRestored, restart } = useReadingPosition(contentKey)
  const speech = useSpeechSynthesis()
  useScreenWakeLock(isActive || speech.status !== 'idle')

  // The highlight belongs to the current reading; remove it when reading stops or the page changes.
  useEffect(() => {
    if (speech.status === 'idle') highlighterRef.current?.clear()
  }, [speech.status])

  useEffect(() => () => highlighterRef.current?.clear(), [contentKey])

  useEffect(() => {
    if (!shareStatus) return
    const timer = window.setTimeout(() => setShareStatus(''), 2500)
    return () => window.clearTimeout(timer)
  }, [shareStatus])

  useEffect(() => {
    if (!wasRestored) return
    const timer = window.setTimeout(() => setResumeStatusHiddenFor(contentKey), 6000)
    return () => window.clearTimeout(timer)
  }, [contentKey, wasRestored])

  useEffect(() => {
    if (!isActive) return

    // Root state lets reading mode adjust the shared layout without coupling Header to page state.
    document.documentElement.dataset.readingMode = 'true'

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isPageShortcutBlocked(event)) return

      if (event.key === 'Escape') {
        setAutoScrollActive(false)
        setIsActive(false)
        return
      }

      if (event.key === ' ') {
        event.preventDefault()
        setAutoScrollActive((active) => !active)
        return
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault()
        setSpeedIndex((index) => Math.min(index + 1, AUTO_SCROLL_STEPS.length - 1))
        return
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setSpeedIndex((index) => Math.max(index - 1, 0))
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      delete document.documentElement.dataset.readingMode
    }
  }, [isActive])

  useEffect(() => {
    if (!isActive || !autoScrollActive) {
      stepStartedAtRef.current = null
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current)
        animationFrameRef.current = null
      }
      return
    }

    const scroll = (timestamp: number) => {
      const step = AUTO_SCROLL_STEPS[speedIndex]
      const startedAt = stepStartedAtRef.current ?? timestamp
      const elapsedMs = timestamp - startedAt
      const progress = Math.min(1, elapsedMs / step.intervalMs)
      stepStartedAtRef.current = startedAt

      const scrollRoot = document.scrollingElement ?? document.documentElement
      const maxScroll = scrollRoot.scrollHeight - window.innerHeight
      if (scrollRoot.scrollTop >= maxScroll - 1) {
        setAutoScrollActive(false)
        return
      }

      if (progress >= 1) {
        scrollRoot.scrollBy({ top: step.distance, behavior: 'smooth' })
        stepStartedAtRef.current = timestamp
      }

      animationFrameRef.current = requestAnimationFrame(scroll)
    }

    animationFrameRef.current = requestAnimationFrame(scroll)

    return () => {
      if (animationFrameRef.current !== null) cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
      stepStartedAtRef.current = null
    }
  }, [autoScrollActive, isActive, speedIndex])

  useEffect(() => {
    const readingProgress = pendingReadingProgressRef.current
    if (readingProgress === null) return

    let innerFrame: number | null = null
    const outerFrame = requestAnimationFrame(() => {
      innerFrame = requestAnimationFrame(() => {
        const scrollRoot = document.scrollingElement ?? document.documentElement
        const maxScroll = Math.max(0, scrollRoot.scrollHeight - window.innerHeight)
        window.scrollTo(0, readingProgress * maxScroll)
        pendingReadingProgressRef.current = null
      })
    })

    return () => {
      cancelAnimationFrame(outerFrame)
      if (innerFrame !== null) cancelAnimationFrame(innerFrame)
    }
  }, [isActive])

  const toggleReadingMode = () => {
    const scrollRoot = document.scrollingElement ?? document.documentElement
    const maxScroll = Math.max(1, scrollRoot.scrollHeight - window.innerHeight)
    pendingReadingProgressRef.current = scrollRoot.scrollTop / maxScroll

    if (isActive) setAutoScrollActive(false)
    setIsActive(!isActive)
  }

  const shareContent = async () => {
    const shareData = { title: contentTitle, url: window.location.href }

    try {
      if (navigator.share) {
        await navigator.share(shareData)
        return
      }

      await navigator.clipboard.writeText(shareData.url)
      setShareStatus('Skopiowano')
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setShareStatus('Błąd')
    }
  }

  const readingContent = () => controlsRef.current
    ?.closest('.content-detail-page')
    ?.querySelector<HTMLElement>('.prayer-text, .song-text, .psalm-verses')

  const openFocusMode = () => {
    const content = readingContent()
    if (!content) return
    speech.stop()
    highlighterRef.current?.clear()
    setAutoScrollActive(false)
    setFocusText(getReadableText(content))
  }

  const closeFocusMode = () => {
    speech.stop()
    setFocusText(null)
  }

  const toggleSpeech = () => {
    if (speech.status === 'speaking') {
      speech.pause()
      return
    }
    if (speech.status === 'paused') {
      speech.resume()
      return
    }

    const content = readingContent()
    highlighterRef.current?.clear()
    highlighterRef.current = content ? createSpeechHighlighter(content) : null
    speech.start(
      content ? getReadableText(content) : '',
      (chunk) => highlighterRef.current?.show(chunk),
      (chunk, charIndex, charLength) => highlighterRef.current?.showWord(chunk, charIndex, charLength),
    )
  }

  return (
    <div ref={controlsRef} className="content-reading-controls">
      <button
        className="content-reading-toggle"
        type="button"
        aria-pressed={isActive}
        title={isActive ? 'Wróć do zwykłego widoku' : 'Tryb czytania: duży tekst na cały ekran i przewijanie'}
        onClick={toggleReadingMode}
      >
        {isActive ? <LuMinimize2 aria-hidden="true" /> : <LuMaximize2 aria-hidden="true" />}
        <span className="reserve-width" data-reserve="Zakończ">{isActive ? 'Zakończ' : 'Czytanie'}</span>
      </button>

      <button
        className="content-reading-toggle content-reading-toggle--secondary content-reading-toggle--focus"
        type="button"
        title="Jeden fragment naraz, w środku ekranu"
        onClick={openFocusMode}
      >
        <LuTarget aria-hidden="true" />
        <span>Skupienie</span>
      </button>

      <button
        className="content-reading-toggle content-reading-toggle--secondary content-reading-toggle--share"
        type="button"
        title="Udostępnij bezpośredni link"
        onClick={() => void shareContent()}
      >
        <LuShare2 aria-hidden="true" />
        <span>{shareStatus || 'Udostępnij'}</span>
      </button>

      <button
        className="content-reading-toggle content-reading-toggle--speech"
        type="button"
        aria-pressed={speech.status !== 'idle'}
        disabled={!speech.supported}
        title={speech.supported ? 'Czytaj treść na głos' : 'Ta przeglądarka nie umie czytać na głos'}
        onClick={toggleSpeech}
      >
        {speech.status === 'speaking' && <LuPause aria-hidden="true" />}
        {speech.status === 'paused' && <LuPlay aria-hidden="true" />}
        {speech.status === 'idle' && <LuVolume2 aria-hidden="true" />}
        {/* Keeps the width of the longest label, so the buttons next to it do not move */}
        <span className="reserve-width" data-reserve="Słuchaj">
          {speech.status === 'speaking' ? 'Pauza' : speech.status === 'paused' ? 'Wznów' : 'Słuchaj'}
        </span>
      </button>

      {speech.status !== 'idle' && (
        <button
          className="content-reading-toggle content-reading-toggle--speech-stop"
          type="button"
          title="Zatrzymaj czytanie"
          aria-label="Zatrzymaj czytanie"
          onClick={speech.stop}
        >
          <LuSquare aria-hidden="true" />
        </button>
      )}

      {!isActive && <ContentFontSizeControl className="content-reading-secondary" />}

      <button
        className="content-reading-toggle content-reading-toggle--secondary"
        type="button"
        aria-pressed={isFavorite}
        aria-label={isFavorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
        title={isFavorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
        onClick={onToggleFavorite}
      >
        {isFavorite ? <StarFilledIcon aria-hidden="true" /> : <LuStar aria-hidden="true" />}
        <span>Ulubione</span>
      </button>

      {isActive && (
        <button
          className="content-reading-toggle content-reading-toggle--auto"
          type="button"
          aria-pressed={autoScrollActive}
          title="Spacja pauzuje przewijanie, strzałki góra/dół zmieniają tempo"
          onClick={() => setAutoScrollActive((active) => !active)}
        >
          {autoScrollActive ? <LuPause aria-hidden="true" /> : <LuPlay aria-hidden="true" />}
          <span>{autoScrollActive ? 'Pauza' : 'Przewijaj'}</span>
          <small>{speedIndex + 1}x</small>
        </button>
      )}

      {focusText !== null && (
        <FocusMode title={contentTitle} text={focusText} speech={speech} onClose={closeFocusMode} />
      )}

      {wasRestored && resumeStatusHiddenFor !== contentKey && !isActive && (
        <span className="content-reading-resume" role="status">
          Wrócono do miejsca czytania
          <button type="button" onClick={restart}>
            <LuRotateCcw aria-hidden="true" /> Od początku
          </button>
        </span>
      )}
    </div>
  )
}
