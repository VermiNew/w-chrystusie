import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { FaChevronLeft, FaChevronRight, FaPause, FaPlay, FaVolumeHigh, FaXmark } from 'react-icons/fa6'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { useHorizontalSwipe } from '../hooks/useHorizontalSwipe'
import { useScreenWakeLock } from '../hooks/useScreenWakeLock'
import { splitForSpeech, type useSpeechSynthesis } from '../hooks/useSpeechSynthesis'

type Speech = ReturnType<typeof useSpeechSynthesis>

interface Props {
  title: string
  /** Readable text of the prayer or song (no verse numbers), as passed to speech synthesis. */
  text: string
  speech: Speech
  onClose: () => void
}

/**
 * Focus mode: one fragment at a time (the line or sentence being prayed), with the
 * previous one fading out above and the next one waiting below. The fragments are the
 * same pieces the "Czytaj" button speaks, so reading aloud moves through them too.
 */
export default function FocusMode({ title, text, speech, onClose }: Props) {
  const [segments] = useState(() => splitForSpeech(text))
  const [index, setIndex] = useState(0)
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const followRef = useRef(0)
  const titleId = useId()
  const last = segments.length - 1

  useFocusTrap(dialogRef, true)
  useScreenWakeLock(true)

  const go = useCallback((delta: number) => {
    setIndex((current) => Math.min(last, Math.max(0, current + delta)))
  }, [last])
  const next = useCallback(() => go(1), [go])
  const previous = useCallback(() => go(-1), [go])

  // Moving by hand while reading aloud would leave the voice somewhere else: stop it.
  const step = (delta: number) => {
    if (speech.status !== 'idle') speech.stop()
    go(delta)
  }

  useEffect(() => {
    // Back to the button that opened focus mode when it closes.
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    closeRef.current?.focus()
    const scrollRoot = document.documentElement
    const previousOverflow = scrollRoot.style.overflow
    scrollRoot.style.overflow = 'hidden'
    return () => {
      scrollRoot.style.overflow = previousOverflow
      opener?.focus()
    }
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      } else if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(event.key)) {
        // Buttons keep their own Enter/Space behaviour.
        if ((event.key === ' ' || event.key === 'Enter') && (event.target as HTMLElement)?.closest('button')) return
        event.preventDefault()
        if (speech.status !== 'idle') speech.stop()
        next()
      } else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(event.key)) {
        event.preventDefault()
        if (speech.status !== 'idle') speech.stop()
        previous()
      } else if (event.key === 'Home') {
        event.preventDefault()
        setIndex(0)
      } else if (event.key === 'End') {
        event.preventDefault()
        setIndex(last)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [last, next, onClose, previous, speech])

  const swipe = useHorizontalSwipe(() => step(1), () => step(-1))

  const toggleSpeech = () => {
    if (speech.status === 'speaking') return speech.pause()
    if (speech.status === 'paused') return speech.resume()
    // Read from the current fragment on; each spoken piece moves the view along.
    const from = index >= last && index > 0 ? 0 : index
    followRef.current = from
    setIndex(from)
    speech.start(segments.slice(from).join('\n'), (chunk) => {
      const found = segments.indexOf(chunk, followRef.current)
      if (found < 0) return
      followRef.current = found
      setIndex(found)
    })
  }

  if (segments.length === 0) return null

  // Rendered into <body>: page wrappers with transforms or animations would otherwise
  // trap the fixed overlay inside them and the site header would cover it.
  return createPortal(
    <div
      ref={dialogRef}
      className="focus-mode"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      {...swipe}
    >
      <header className="focus-mode-header">
        <h2 id={titleId}>{title}</h2>
        <span className="focus-mode-progress" aria-live="off">{index + 1} / {segments.length}</span>
        <button ref={closeRef} type="button" className="focus-mode-close" onClick={onClose} aria-label="Zakończ tryb skupienia">
          <FaXmark aria-hidden="true" />
        </button>
      </header>

      <div className="focus-mode-stage">
        <p className="focus-mode-line focus-mode-line--previous" aria-hidden="true">{segments[index - 1] ?? ''}</p>
        <p key={index} className="focus-mode-line focus-mode-line--current" aria-live="polite">{segments[index]}</p>
        <p className="focus-mode-line focus-mode-line--next" aria-hidden="true">{segments[index + 1] ?? ''}</p>
      </div>

      <div className="focus-mode-progress-bar" aria-hidden="true">
        <span style={{ width: `${((index + 1) / segments.length) * 100}%` }} />
      </div>

      <footer className="focus-mode-controls">
        <button type="button" onClick={() => step(-1)} disabled={index === 0} aria-label="Poprzedni fragment">
          <FaChevronLeft aria-hidden="true" />
        </button>
        <button
          type="button"
          className="focus-mode-speech"
          onClick={toggleSpeech}
          disabled={!speech.supported}
          aria-pressed={speech.status !== 'idle'}
          title={speech.supported ? 'Czytaj od tego fragmentu' : 'Czytanie na głos nie jest obsługiwane'}
        >
          {speech.status === 'speaking' ? <FaPause aria-hidden="true" /> : speech.status === 'paused' ? <FaPlay aria-hidden="true" /> : <FaVolumeHigh aria-hidden="true" />}
          <span>{speech.status === 'speaking' ? 'Pauza' : speech.status === 'paused' ? 'Wznów' : 'Czytaj'}</span>
        </button>
        <button type="button" onClick={() => step(1)} disabled={index === last} aria-label="Następny fragment">
          <FaChevronRight aria-hidden="true" />
        </button>
      </footer>
      <p className="focus-mode-hint">Strzałki, spacja albo przesunięcie palcem zmieniają fragment. Esc kończy.</p>
    </div>,
    document.body,
  )
}
