import { useState, useMemo, useEffect, useCallback } from 'react'
import { LuArrowRight } from 'react-icons/lu'
import { buildChapletSteps } from '../data/chaplet'
import { getBeadStrip } from '../data/rosary'
import { hapticLight, hapticMedium } from '../data/haptics'
import { isPageShortcutBlocked } from '../data/keyboard'
import { useScreenWakeLock } from '../hooks/useScreenWakeLock'
import PrayerCompletion from '../components/PrayerCompletion'
import SourceAttributionLink from '../components/SourceAttributionLink'
import GuidedPrayerView from '../components/GuidedPrayerView'

type Screen = 'intro' | 'prayer' | 'complete'
const CHAPLET_PROGRESS_KEY = 'chaplet-progress'

interface ChapletProgress {
  screen: Screen
  currentStep: number
}

function readChapletProgress(): ChapletProgress {
  const emptyProgress: ChapletProgress = { screen: 'intro', currentStep: 0 }

  try {
    const storedProgress = sessionStorage.getItem(CHAPLET_PROGRESS_KEY)
    if (!storedProgress) return emptyProgress

    const parsedProgress: unknown = JSON.parse(storedProgress)
    if (
      typeof parsedProgress !== 'object'
      || parsedProgress === null
      || !('currentStep' in parsedProgress)
      || typeof parsedProgress.currentStep !== 'number'
      || !Number.isInteger(parsedProgress.currentStep)
      || parsedProgress.currentStep < 0
      || parsedProgress.currentStep >= buildChapletSteps().length
    ) {
      return emptyProgress
    }

    return { screen: 'prayer', currentStep: parsedProgress.currentStep }
  } catch {
    // Storage may be unavailable or contain malformed JSON; neither should block prayer.
    return emptyProgress
  }
}

export default function ChapletPage() {
  const [restoredProgress] = useState(readChapletProgress)
  const [screen, setScreen] = useState<Screen>(restoredProgress.screen)
  const [currentStep, setCurrentStep] = useState(restoredProgress.currentStep)
  const [showKeyboardHint, setShowKeyboardHint] = useState(
    () => window.matchMedia('(hover: hover) and (pointer: fine)').matches,
  )
  useScreenWakeLock(screen === 'prayer')

  const steps = useMemo(() => buildChapletSteps(), [])

  const step = steps[currentStep]
  const isFirst = currentStep === 0
  const isLast = currentStep === steps.length - 1

  const start = useCallback(() => {
    hapticMedium()
    setCurrentStep(0)
    setScreen('prayer')
    window.scrollTo(0, 0)
  }, [])

  const goNext = useCallback(() => {
    if (isLast) return
    hapticLight()
    setCurrentStep((s) => s + 1)
    window.scrollTo(0, 0)
  }, [isLast])

  const goPrev = useCallback(() => {
    if (isFirst) return
    hapticLight()
    setCurrentStep((s) => s - 1)
    window.scrollTo(0, 0)
  }, [isFirst])

  const reset = useCallback(() => {
    hapticMedium()
    try {
      sessionStorage.removeItem(CHAPLET_PROGRESS_KEY)
    } catch {
      // Reset must still work when browser storage is unavailable.
    }
    setScreen('intro')
    setCurrentStep(0)
    window.scrollTo(0, 0)
  }, [])

  const complete = useCallback(() => {
    hapticMedium()
    try {
      sessionStorage.removeItem(CHAPLET_PROGRESS_KEY)
    } catch {
      // Completion must still work when browser storage is unavailable.
    }
    setScreen('complete')
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    if (screen !== 'prayer') return

    try {
      sessionStorage.setItem(CHAPLET_PROGRESS_KEY, JSON.stringify({ currentStep }))
    } catch {
      // Prayer navigation remains usable when browser storage is unavailable.
    }
  }, [screen, currentStep])

  // Arrow keys during prayer
  useEffect(() => {
    if (screen !== 'prayer') return

    const handleKey = (e: KeyboardEvent) => {
      if (isPageShortcutBlocked(e)) return
      setShowKeyboardHint(true)
      if (e.key === 'ArrowRight') goNext()
      if (e.key === 'ArrowLeft') goPrev()
      if (e.key === 'Escape') reset()
    }

    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [screen, goNext, goPrev, reset])

  // Intro screen
  if (screen === 'intro') {
    return (
      <div className="page chaplet-start">
        <h1>Koronka do Miłosierdzia Bożego</h1>
        <p className="rosary-lead">
          Modlitwa, której Pan Jezus nauczył św. Faustynę. Odmawia się ją na zwykłym różańcu,
          najczęściej o godzinie 15:00. Trwa około 10 minut.
        </p>
        <section className="rosary-today chaplet-start-card" aria-labelledby="chaplet-start-title">
          <blockquote className="chaplet-start-quote">
            „Przez odmawianie tej koronki podoba mi się dać wszystko, o co mnie prosić będą.”
            <cite>Dzienniczek św. Faustyny, 1541</cite>
          </blockquote>
          <h2 id="chaplet-start-title" className="sr-only">Rozpocznij</h2>
          <button type="button" className="button-primary rosary-today-start" onClick={start}>
            Zacznij koronkę
            <LuArrowRight aria-hidden="true" />
          </button>
        </section>
      </div>
    )
  }

  if (screen === 'complete') {
    return (
      <PrayerCompletion
        message="Koronka do Bożego Miłosierdzia dobiegła końca."
        exitLabel="Wróć do początku"
        onRepeat={start}
        onExit={reset}
      />
    )
  }

  // Prayer screen
  let subtitle = currentStep < 4 ? 'Wprowadzenie' : 'Zakończenie'
  if (step.context) subtitle = step.context

  return (
    <GuidedPrayerView
      title="Koronka do Miłosierdzia Bożego"
      subtitle={subtitle}
      progress={(currentStep + 1) / steps.length}
      heading={step.label}
      counter={step.bead === 'large' ? undefined : step.counter}
      prayer={step.prayer}
      footnote={step.source ? <SourceAttributionLink url={step.source} /> : undefined}
      beads={getBeadStrip(steps, currentStep)}
      stepKey={currentStep}
      isFirst={isFirst}
      isLast={isLast}
      onNext={goNext}
      onPrev={goPrev}
      onExit={reset}
      onFinish={complete}
      exitLabel="Przerwij i wróć do początku"
      showKeyboardHint={showKeyboardHint}
    />
  )
}
