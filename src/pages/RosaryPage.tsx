import { useState, useMemo, useEffect, useCallback } from 'react'
import { FaArrowLeft, FaArrowRight, FaArrowUpRightFromSquare, FaCheck, FaChevronDown } from 'react-icons/fa6'
import { LuArrowRight, LuChevronRight } from 'react-icons/lu'
import Markdown from 'react-markdown'
import {
  mysterySets,
  prayers,
  buildRosarySteps,
  getBeadStrip,
  rosaryPrayerGuide,
  rosaryPromises,
  rosaryPromisesIntroduction,
  type MysterySet,
} from '../data/rosary'
import { parseMarkdown, type MarkdownEntry } from '../data/markdown'
// Only these prayers are needed here — importing the whole prayer collection would add ~1 MB to the page.
import loretoLitanyRaw from '../data/prayers/Litania Loretańska do Najświętszej Maryi Panny.md?raw'
import josephLitanyRaw from '../data/prayers/Litania do Świętego Józefa.md?raw'
import michaelLitanyRaw from '../data/prayers/Litania do św. Michała Archanioła.md?raw'
import { hapticLight, hapticMedium } from '../data/haptics'
import { isPageShortcutBlocked } from '../data/keyboard'
import { useScreenWakeLock } from '../hooks/useScreenWakeLock'
import PrayerCompletion from '../components/PrayerCompletion'
import ContentFontSizeControl from '../components/ContentFontSizeControl'
import GuidedPrayerView from '../components/GuidedPrayerView'

const DAY_NAMES = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota']
const ROSARY_PROGRESS_KEY = 'rosary-progress'

interface RosaryEnding {
  id: string
  label: string
  description: string
  prayer: MarkdownEntry
}

// Optional prayers after the rosary, said in this order when several are chosen.
const ROSARY_ENDINGS: RosaryEnding[] = [
  {
    id: 'loreto',
    label: 'Litania Loretańska',
    description: 'Tradycyjne zakończenie, zwłaszcza w maju i październiku',
    prayer: parseMarkdown('Litania Loretańska do Najświętszej Maryi Panny', loretoLitanyRaw),
  },
  {
    id: 'joseph',
    label: 'Litania do św. Józefa',
    description: 'Opiekun Świętej Rodziny i patron Kościoła',
    prayer: parseMarkdown('Litania do Świętego Józefa', josephLitanyRaw),
  },
  {
    id: 'michael',
    label: 'Litania do św. Michała Archanioła',
    description: 'O obronę w walce duchowej',
    prayer: parseMarkdown('Litania do św. Michała Archanioła', michaelLitanyRaw),
  },
  {
    id: 'eternal-rest',
    label: 'Wieczny odpoczynek',
    description: 'Za zmarłych',
    prayer: { id: 'Wieczny odpoczynek', title: 'Wieczny odpoczynek', body: prayers.eternalRest },
  },
]

interface RosaryProgress {
  selectedSet: MysterySet | null
  currentStep: number
}

function readRosaryProgress(): RosaryProgress {
  const emptyProgress = { selectedSet: null, currentStep: 0 }

  try {
    const storedProgress = sessionStorage.getItem(ROSARY_PROGRESS_KEY)
    if (!storedProgress) return emptyProgress

    const parsedProgress: unknown = JSON.parse(storedProgress)
    if (
      typeof parsedProgress !== 'object'
      || parsedProgress === null
      || !('mysterySetName' in parsedProgress)
      || !('currentStep' in parsedProgress)
      || typeof parsedProgress.mysterySetName !== 'string'
      || typeof parsedProgress.currentStep !== 'number'
      || !Number.isInteger(parsedProgress.currentStep)
    ) {
      return emptyProgress
    }

    const selectedSet = mysterySets.find((set) => set.name === parsedProgress.mysterySetName)
    if (
      !selectedSet
      || parsedProgress.currentStep < 0
      || parsedProgress.currentStep >= buildRosarySteps(selectedSet).length
    ) {
      return emptyProgress
    }

    return { selectedSet, currentStep: parsedProgress.currentStep }
  } catch {
    // Storage may be unavailable or contain malformed JSON; neither should block prayer.
    return emptyProgress
  }
}

function formatDays(days: number[]): string {
  return days.map((d) => DAY_NAMES[d]).join(', ')
}

export default function RosaryPage() {
  const [restoredProgress] = useState(readRosaryProgress)
  const [selectedSet, setSelectedSet] = useState<MysterySet | null>(restoredProgress.selectedSet)
  const [currentStep, setCurrentStep] = useState(restoredProgress.currentStep)
  const [isComplete, setIsComplete] = useState(false)
  const [selectedEndingIds, setSelectedEndingIds] = useState<string[]>([])
  // Index into the chosen endings while they are being prayed, null during the rosary itself.
  const [endingIndex, setEndingIndex] = useState<number | null>(null)
  const chosenEndings = ROSARY_ENDINGS.filter((ending) => selectedEndingIds.includes(ending.id))
  const showEnding = endingIndex !== null
  const [showKeyboardHint, setShowKeyboardHint] = useState(
    () => window.matchMedia('(hover: hover) and (pointer: fine)').matches,
  )
  useScreenWakeLock(selectedSet !== null && !isComplete)

  const steps = useMemo(
    () => (selectedSet ? buildRosarySteps(selectedSet) : []),
    [selectedSet],
  )

  const step = steps[currentStep]
  const beadStrip = selectedSet ? getBeadStrip(steps, currentStep) : null
  const isFirst = currentStep === 0
  const isLast = currentStep === steps.length - 1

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
      sessionStorage.removeItem(ROSARY_PROGRESS_KEY)
    } catch {
      // Reset must still work when browser storage is unavailable.
    }
    setSelectedSet(null)
    setCurrentStep(0)
    setIsComplete(false)
    setSelectedEndingIds([])
    setEndingIndex(null)
    window.scrollTo(0, 0)
  }, [])

  const repeat = useCallback(() => {
    hapticMedium()
    setCurrentStep(0)
    setIsComplete(false)
    setSelectedEndingIds([])
    setEndingIndex(null)
    window.scrollTo(0, 0)
  }, [])

  const complete = useCallback(() => {
    hapticMedium()
    try {
      sessionStorage.removeItem(ROSARY_PROGRESS_KEY)
    } catch {
      // Completion must still work when browser storage is unavailable.
    }
    setIsComplete(true)
    setEndingIndex(null)
    window.scrollTo(0, 0)
  }, [])

  const finishRosary = useCallback(() => {
    if (selectedEndingIds.length > 0) {
      hapticLight()
      setEndingIndex(0)
      window.scrollTo(0, 0)
      return
    }
    complete()
  }, [complete, selectedEndingIds.length])

  const toggleEnding = (id: string, checked: boolean) => {
    setSelectedEndingIds((ids) => (checked ? [...ids, id] : ids.filter((selectedId) => selectedId !== id)))
  }

  useEffect(() => {
    if (!selectedSet || isComplete || showEnding) return

    try {
      sessionStorage.setItem(ROSARY_PROGRESS_KEY, JSON.stringify({
        mysterySetName: selectedSet.name,
        currentStep,
      }))
    } catch {
      // Prayer navigation remains usable when browser storage is unavailable.
    }
  }, [selectedSet, currentStep, isComplete, showEnding])

  // Arrow keys to navigate between rosary steps
  useEffect(() => {
    if (!selectedSet || isComplete || showEnding) return

    const handleKey = (e: KeyboardEvent) => {
      if (isPageShortcutBlocked(e)) return
      setShowKeyboardHint(true)
      if (e.key === 'ArrowRight') goNext()
      if (e.key === 'ArrowLeft') goPrev()
      if (e.key === 'Escape') reset()
    }

    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [selectedSet, isComplete, showEnding, goNext, goPrev, reset])

  const today = new Date().getDay()

  if (isComplete && selectedSet) {
    return (
      <PrayerCompletion
        message={`Ukończono: ${selectedSet.name}.`}
        exitLabel="Wybierz inne tajemnice"
        onRepeat={repeat}
        onExit={reset}
      />
    )
  }

  const startSet = (set: MysterySet) => {
    hapticMedium()
    setCurrentStep(0)
    setIsComplete(false)
    setSelectedEndingIds([])
    setEndingIndex(null)
    setSelectedSet(set)
    window.scrollTo(0, 0)
  }

  if (!selectedSet) {
    const todaySet = mysterySets.find((set) => set.days.includes(today)) ?? mysterySets[0]
    const otherSets = mysterySets.filter((set) => set !== todaySet)
    return (
      <div className="page rosary-choice">
        <h1>Różaniec</h1>
        <p className="rosary-lead">
          Rozważanie życia Jezusa razem z Maryją. Aplikacja prowadzi przez każdą modlitwę, paciorek po paciorku.
        </p>

        <section className="rosary-today" aria-labelledby="rosary-today-title">
          <p className="rosary-today-label">Na dziś, {DAY_NAMES[today]}</p>
          <h2 id="rosary-today-title" className="rosary-today-title">{todaySet.name}</h2>
          <ol className="rosary-today-mysteries">
            {todaySet.mysteries.map((mystery) => <li key={mystery}>{mystery}</li>)}
          </ol>
          <button type="button" className="button-primary rosary-today-start" onClick={() => startSet(todaySet)}>
            Zacznij różaniec
            <LuArrowRight aria-hidden="true" />
          </button>
        </section>

        <h2 className="rosary-other-title">Inne tajemnice</h2>
        <ul className="rosary-other">
          {otherSets.map((set) => (
            <li key={set.name}>
              <button type="button" className="rosary-other-button" onClick={() => startSet(set)}>
                <span className="rosary-other-text">
                  <strong>{set.name}</strong>
                  <small>{formatDays(set.days)}</small>
                </span>
                <LuChevronRight aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>

        <section className="rosary-reference-section" aria-labelledby="rosary-reference-title">
          <h2 id="rosary-reference-title">Modlitwy i tradycja różańcowa</h2>
          <details className="rosary-reference">
            <summary>
              <span>
                <strong>Modlitwy różańcowe</strong>
                <small>Pełne teksty modlitw odmawianych przy Różańcu</small>
              </span>
              <FaChevronDown aria-hidden="true" />
            </summary>
            <div className="rosary-reference-content">
              <dl className="rosary-prayer-guide">
                {rosaryPrayerGuide.map((prayer) => (
                  <div key={prayer.name}>
                    <dt>{prayer.name}</dt>
                    <dd>{prayer.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </details>
          <details className="rosary-reference">
            <summary>
              <span>
                <strong>Piętnaście obietnic za odmawianie Różańca Świętego</strong>
                <small>Tradycyjny przekaz przypisywany bł. Alanowi de la Roche</small>
              </span>
              <FaChevronDown aria-hidden="true" />
            </summary>
            <div className="rosary-reference-content rosary-promises">
              {rosaryPromisesIntroduction.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              <ol>
                {rosaryPromises.map((promise) => <li key={promise}>{promise}</li>)}
              </ol>
              <a
                className="source-link"
                href="https://modlitwa7.pl/rozaniec/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Źródło: Modlitwa7 <FaArrowUpRightFromSquare aria-hidden="true" />
              </a>
            </div>
          </details>
        </section>
      </div>
    )
  }

  const ending = endingIndex !== null ? chosenEndings[endingIndex] : undefined
  if (ending && endingIndex !== null) {
    const nextEnding = chosenEndings[endingIndex + 1]
    return (
      <div className="page content-detail-page optional-rosary-ending" key={ending.id}>
        <button
          className="back-button"
          onClick={() => {
            setEndingIndex(endingIndex > 0 ? endingIndex - 1 : null)
            window.scrollTo(0, 0)
          }}
        >
          <FaArrowLeft aria-hidden="true" /> {endingIndex > 0 ? 'Wróć do poprzedniej modlitwy' : 'Wróć do ostatniego kroku'}
        </button>
        <div className="prayer-sequence-text-size">
          <ContentFontSizeControl />
        </div>
        <p className="optional-rosary-ending-label">
          Zakończenie różańca{chosenEndings.length > 1 && ` · ${endingIndex + 1} z ${chosenEndings.length}`}
        </p>
        <h1>{ending.prayer.title}</h1>
        <div className="prayer-text" lang="pl">
          <Markdown>{ending.prayer.body}</Markdown>
        </div>
        {ending.prayer.source && (
          <a className="source-link" href={ending.prayer.source} target="_blank" rel="noopener noreferrer">
            Źródło <FaArrowUpRightFromSquare aria-hidden="true" />
          </a>
        )}
        {nextEnding ? (
          <button
            className="optional-rosary-ending-complete"
            onClick={() => {
              hapticLight()
              setEndingIndex(endingIndex + 1)
              window.scrollTo(0, 0)
            }}
          >
            Dalej: {nextEnding.label} <FaArrowRight aria-hidden="true" />
          </button>
        ) : (
          <button className="optional-rosary-ending-complete" onClick={complete}>
            <FaCheck aria-hidden="true" /> Zakończ różaniec
          </button>
        )}
      </div>
    )
  }

  const decadeNumber = step.beadGroup?.startsWith('decade-') ? Number(step.beadGroup.slice(7)) : null
  const isMysteryAnnouncement = step.mystery !== undefined && step.prayer === step.mystery
  let subtitle = 'Zakończenie'
  if (decadeNumber) subtitle = `Dziesiątek ${decadeNumber} z 5`
  else if (step.beadGroup === 'intro') subtitle = 'Wprowadzenie'

  return (
    <GuidedPrayerView
      title={selectedSet.name}
      subtitle={subtitle}
      progress={(currentStep + 1) / steps.length}
      mystery={decadeNumber && step.mystery && !isMysteryAnnouncement ? { number: decadeNumber, title: step.mystery } : undefined}
      heading={step.label}
      counter={step.counter}
      prayer={step.prayer}
      beads={beadStrip}
      stepKey={currentStep}
      isFirst={isFirst}
      isLast={isLast}
      onNext={goNext}
      onPrev={goPrev}
      onExit={reset}
      onFinish={finishRosary}
      exitLabel="Przerwij i wróć do wyboru tajemnic"
      showKeyboardHint={showKeyboardHint}
    >
      {isLast && (
        <fieldset className="rosary-optional-endings">
          <legend>Opcjonalne zakończenie</legend>
          {ROSARY_ENDINGS.map((ending) => (
            <label key={ending.id} className="rosary-optional-ending">
              <input
                type="checkbox"
                checked={selectedEndingIds.includes(ending.id)}
                onChange={(event) => toggleEnding(ending.id, event.target.checked)}
              />
              <span>
                <strong>{ending.label}</strong>
                <small>{ending.description}</small>
              </span>
            </label>
          ))}
        </fieldset>
      )}
    </GuidedPrayerView>
  )
}
