import { useEffect, useRef, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import { LuArrowLeft, LuCheck, LuChevronLeft } from 'react-icons/lu'
import type { BeadKind, BeadStrip } from '../data/rosary'
import { useHorizontalSwipe } from '../hooks/useHorizontalSwipe'
import ContentFontSizeControl from './ContentFontSizeControl'

// A tap moves on; a drag (swipe, scroll, text selection) does not.
const TAP_SLOP_PX = 10

interface Props {
  /** Name of the prayer or the mystery set, shown in the top bar. */
  title: string
  /** Where we are, e.g. "Dziesiątek 2 z 5". */
  subtitle?: string
  /** 0..1 */
  progress: number
  /** Mystery shown above the prayer (rosary). */
  mystery?: { number: number; title: string }
  heading: string
  counter?: string
  prayer: string
  /** Extra content inside the prayer card, e.g. a source link. */
  footnote?: ReactNode
  beads: BeadStrip | null
  /** Changes with every step, so the card replays its entrance. */
  stepKey: number
  isFirst: boolean
  isLast: boolean
  onNext: () => void
  onPrev: () => void
  onExit: () => void
  onFinish: () => void
  exitLabel: string
  finishLabel?: string
  showKeyboardHint: boolean
  /** Shown under the card, e.g. optional endings on the last step. */
  children?: ReactNode
}

interface PlacedBead {
  kind: BeadKind
  left: string
  top: string
  state: 'done' | 'current' | 'todo'
}

/** Lays the beads of one part of the rosary on a gentle arc, as if held between two hands. */
function placeBeads(strip: BeadStrip): PlacedBead[] {
  const count = strip.beads.length
  // The opening of the rosary (crucifix and the beads below it) is a straight line, like the pendant;
  // a decade hangs in a gentle arc. Fewer beads take less width, so they do not look scattered.
  const straight = strip.beads[0] === 'cross'
  const width = Math.min(88, 20 + count * 7)
  return strip.beads.map((kind, index) => {
    const t = count === 1 ? 0.5 : index / (count - 1)
    // Even spacing across; in a decade the middle bead is highest.
    const left = 50 - width / 2 + t * width
    const top = straight ? 50 : 28 + 44 * (2 * t - 1) ** 2
    let state: PlacedBead['state'] = index < strip.done ? 'done' : 'todo'
    if (index === strip.current) state = 'current'
    return { kind, left: `${left.toFixed(2)}%`, top: `${top.toFixed(2)}%`, state }
  })
}

/** Shared screen for prayers said step by step (rosary, chaplet). */
export default function GuidedPrayerView({
  title,
  subtitle,
  progress,
  mystery,
  heading,
  counter,
  prayer,
  footnote,
  beads,
  stepKey,
  isFirst,
  isLast,
  onNext,
  onPrev,
  onExit,
  onFinish,
  exitLabel,
  finishLabel = 'Zakończ',
  showKeyboardHint,
  children,
}: Props) {
  const swipeHandlers = useHorizontalSwipe(onNext, onPrev)
  const pointerStart = useRef<{ x: number; y: number } | null>(null)
  const placed = beads ? placeBeads(beads) : []

  // The tab bar would compete with the prayer controls at the bottom of the screen.
  useEffect(() => {
    document.body.dataset.immersive = 'true'
    return () => { delete document.body.dataset.immersive }
  }, [])

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    pointerStart.current = { x: event.clientX, y: event.clientY }
    swipeHandlers.onPointerDown(event)
  }

  const handleCardClick = (event: MouseEvent<HTMLElement>) => {
    if (isLast) return
    if ((event.target as HTMLElement).closest('a, button, input, label')) return
    if (window.getSelection()?.toString()) return
    const start = pointerStart.current
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > TAP_SLOP_PX) return
    onNext()
  }

  return (
    <div className="page guided-prayer">
      <div className="guided-prayer-bar">
        <button type="button" className="icon-button" onClick={onExit} aria-label={exitLabel} title={exitLabel}>
          <LuChevronLeft aria-hidden="true" />
        </button>
        <div className="guided-prayer-bar-text">
          <span className="guided-prayer-title">{title}</span>
          {subtitle && <span className="guided-prayer-subtitle">{subtitle}</span>}
        </div>
        <ContentFontSizeControl className="guided-prayer-size" />
      </div>

      <div
        className="guided-prayer-progress"
        role="progressbar"
        aria-label="Postęp modlitwy"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
      >
        <span style={{ transform: `scaleX(${progress})` }} />
      </div>

      {mystery && (
        <p className="guided-prayer-mystery">
          <span className="guided-prayer-mystery-number">Tajemnica {mystery.number}</span>
          <span className="guided-prayer-mystery-title">{mystery.title}</span>
        </p>
      )}

      {/* Decorative: the counter in the heading already tells screen readers where we are */}
      <div className={`guided-prayer-beads${placed.length === 0 ? ' guided-prayer-beads--empty' : ''}`} aria-hidden="true">
        {placed.map((bead, index) => (
          <span
            key={index}
            className={`guided-bead guided-bead--${bead.kind} guided-bead--${bead.state}`}
            style={{ left: bead.left, top: bead.top }}
          />
        ))}
      </div>

      <section
        className={`guided-prayer-card${isLast ? '' : ' guided-prayer-card--tappable'}`}
        key={stepKey}
        onClick={handleCardClick}
        onPointerDown={handlePointerDown}
        onPointerUp={swipeHandlers.onPointerUp}
        onPointerCancel={swipeHandlers.onPointerCancel}
        aria-live="polite"
      >
        <h2 className="guided-prayer-heading">
          {heading}
          {counter && <span className="guided-prayer-counter">{counter}</span>}
        </h2>
        <p className="guided-prayer-text" lang="pl">{prayer}</p>
        {footnote}
      </section>

      {!isLast && <p className="guided-prayer-tap-hint">Dotknij tekstu, aby przejść dalej</p>}

      {children}

      <div className="guided-prayer-controls">
        <div className="guided-prayer-controls-inner">
          <button
            type="button"
            className="guided-prayer-prev"
            onClick={onPrev}
            disabled={isFirst}
            aria-label="Poprzedni krok"
          >
            <LuArrowLeft aria-hidden="true" />
          </button>
          {isLast ? (
            <button type="button" className="button-primary guided-prayer-next" onClick={onFinish}>
              <LuCheck aria-hidden="true" />
              {finishLabel}
            </button>
          ) : (
            <button type="button" className="button-primary guided-prayer-next" onClick={onNext}>
              Dalej
            </button>
          )}
        </div>
        {showKeyboardHint && <p className="guided-prayer-keys" aria-hidden="true">← → strzałki na klawiaturze</p>}
      </div>
    </div>
  )
}
