import { useCallback, useEffect, useId, useRef } from 'react'
import { NavLink } from 'react-router-dom'
import {
  LuBookOpen,
  LuCalendarDays,
  LuFlower2,
  LuHandHeart,
  LuHeart,
  LuInfo,
  LuLink,
  LuMegaphone,
  LuMusic,
  LuSearch,
  LuSlidersHorizontal,
  LuX,
} from 'react-icons/lu'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { useSwipeToClose } from '../hooks/useSwipeToClose'

const CLOSE_DURATION_MS = 220

interface Props {
  open: boolean
  unreadAnnouncements: number
  onClose: () => void
  onOpenSettings: () => void
  onOpenAbout: () => void
}

const LINKS = [
  { to: '/liturgia-godzin', label: 'Brewiarz', icon: LuBookOpen },
  { to: '/spiewnik', label: 'Śpiewnik', icon: LuMusic },
  { to: '/koronka', label: 'Koronka', icon: LuHandHeart },
  { to: '/kalendarz', label: 'Kalendarz', icon: LuCalendarDays },
  { to: '/ogloszenia', label: 'Ogłoszenia', icon: LuMegaphone },
  // Shown only in May (see visibleLinks); the page itself stays reachable all year
  { to: '/nabozenstwo-majowe', label: 'Majówka', icon: LuFlower2, onlyInMay: true },
  { to: '/szukaj', label: 'Szukaj', icon: LuSearch },
  { to: '/zrodla', label: 'Źródła', icon: LuLink },
  { to: '/wesprzyj', label: 'Wesprzyj projekt', icon: LuHeart },
]

// May devotions belong to May; the rest of the year the entry would only add noise.
const visibleLinks = () => LINKS.filter((link) => !('onlyInMay' in link) || new Date().getMonth() === 4)

/** Bottom sheet behind the "Więcej" tab: the sections that do not fit in the tab bar, and settings. */
export default function MoreSheet({ open, unreadAnnouncements, onClose, onOpenSettings, onOpenAbout }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const titleId = useId()

  useFocusTrap(dialogRef, open)

  // The closing animation is a class set directly on the dialog, not React state, so a
  // re-open during the animation can cancel it without a second render.
  const handleClose = useCallback(() => {
    const dialog = dialogRef.current
    if (!dialog || closeTimerRef.current) return
    dialog.classList.add('more-sheet--closing')
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null
      dialog.classList.remove('more-sheet--closing')
      dialog.close()
      onClose()
    }, CLOSE_DURATION_MS)
  }, [onClose])

  useSwipeToClose(dialogRef, open, handleClose)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open) {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current)
        closeTimerRef.current = null
        dialog.classList.remove('more-sheet--closing')
      }
      dialog.style.transform = ''
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open])

  // Escape runs the animated close instead of the native one.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const handle = (event: Event) => {
      event.preventDefault()
      handleClose()
    }
    dialog.addEventListener('cancel', handle)
    return () => dialog.removeEventListener('cancel', handle)
  }, [handleClose])

  // A link closes the sheet at once: the next page should not slide in under a leaving sheet.
  const closeNow = () => {
    dialogRef.current?.close()
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      className="more-sheet"
      aria-labelledby={titleId}
      onClick={(event) => { if (event.target === dialogRef.current) handleClose() }}
    >
      <div className="more-sheet-inner">
        <span className="more-sheet-handle" aria-hidden="true" />
        <div className="more-sheet-header">
          <h2 id={titleId} className="more-sheet-title">Więcej</h2>
          <button type="button" className="icon-button" onClick={handleClose} aria-label="Zamknij">
            <LuX aria-hidden="true" />
          </button>
        </div>

        <ul className="more-sheet-grid">
          {visibleLinks().map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink to={to} className="more-sheet-link" onClick={closeNow}>
                <span className="more-sheet-link-icon"><Icon aria-hidden="true" /></span>
                <span>{label}</span>
                {to === '/ogloszenia' && unreadAnnouncements > 0 && (
                  <span className="nav-badge"><span className="sr-only">(nieprzeczytane)</span></span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="more-sheet-actions">
          <button type="button" className="more-sheet-action" onClick={() => { closeNow(); onOpenSettings() }}>
            <LuSlidersHorizontal aria-hidden="true" />
            <span>Ustawienia</span>
          </button>
          <button type="button" className="more-sheet-action" onClick={() => { closeNow(); onOpenAbout() }}>
            <LuInfo aria-hidden="true" />
            <span>O aplikacji</span>
          </button>
        </div>
      </div>
    </dialog>
  )
}
