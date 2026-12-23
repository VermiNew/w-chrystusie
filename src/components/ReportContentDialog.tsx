import { LuCheck, LuCopy, LuMail, LuX } from 'react-icons/lu'
import { useEffect, useId, useRef, useState } from 'react'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { CONTACT_EMAIL } from '../data/contact'
import { buildReport, REPORT_DESCRIPTION_LIMIT, REPORT_REASONS, type ReportReason } from '../data/report'

interface Props {
  open: boolean
  title: string
  onClose: () => void
}

/**
 * "Zgłoś" for a single entry: the reader picks a reason, may describe it, and the app opens
 * their mail app with a ready message. Nothing is sent by the app itself.
 */
export default function ReportContentDialog({ open, title, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const firstReasonRef = useRef<HTMLInputElement>(null)
  const titleId = useId()
  const descriptionId = useId()
  const [reason, setReason] = useState<ReportReason>('text-error')
  const [description, setDescription] = useState('')
  const [copied, setCopied] = useState(false)

  useFocusTrap(dialogRef, open)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    let focusFrame: number | undefined
    if (open && !dialog.open) {
      dialog.showModal()
      focusFrame = requestAnimationFrame(() => firstReasonRef.current?.focus())
    }
    if (!open && dialog.open) dialog.close()
    return () => {
      if (focusFrame !== undefined) cancelAnimationFrame(focusFrame)
    }
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const handleCancel = (event: Event) => {
      if (event.target !== dialog) return
      event.preventDefault()
      onClose()
    }
    dialog.addEventListener('cancel', handleCancel)
    return () => dialog.removeEventListener('cancel', handleCancel)
  }, [onClose])

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2500)
    return () => window.clearTimeout(timer)
  }, [copied])

  const report = buildReport({ title, url: window.location.href, reason, description })
  const hint = REPORT_REASONS.find((item) => item.id === reason)?.hint

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(`Do: ${CONTACT_EMAIL}\nTemat: ${report.subject}\n\n${report.body}`)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="report-dialog"
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose()
      }}
    >
      <form className="report-dialog-inner" method="dialog" onSubmit={(event) => event.preventDefault()}>
        <header className="report-dialog-header">
          <h2 id={titleId}>Zgłoś problem</h2>
          <button type="button" className="report-dialog-close" onClick={onClose} aria-label="Zamknij">
            <LuX aria-hidden="true" />
          </button>
        </header>
        <p className="report-dialog-subject">{title}</p>

        <fieldset className="report-reasons">
          <legend>Powód</legend>
          {REPORT_REASONS.map((item, index) => (
            <label key={item.id} className="report-reason">
              <input
                ref={index === 0 ? firstReasonRef : undefined}
                type="radio"
                name="report-reason"
                value={item.id}
                checked={reason === item.id}
                onChange={() => setReason(item.id)}
              />
              <span>{item.label}</span>
            </label>
          ))}
        </fieldset>
        {hint && <p className="report-hint">{hint}</p>}

        <label className="report-description" htmlFor={descriptionId}>
          Opis <span>(nieobowiązkowy)</span>
        </label>
        <textarea
          id={descriptionId}
          rows={4}
          maxLength={REPORT_DESCRIPTION_LIMIT}
          value={description}
          placeholder="Np. w trzeciej zwrotce jest „Panie”, a powinno być „Panu”."
          onChange={(event) => setDescription(event.target.value)}
        />

        <div className="report-actions">
          <a className="button-primary report-send" href={report.mailto} onClick={() => window.setTimeout(onClose, 300)}>
            <LuMail aria-hidden="true" /> Napisz e-mail
          </a>
          <button type="button" className="report-copy" onClick={() => void copyReport()}>
            {copied ? <LuCheck aria-hidden="true" /> : <LuCopy aria-hidden="true" />}
            {copied ? 'Skopiowano' : 'Skopiuj treść'}
          </button>
        </div>
        <p className="report-note">
          Otworzy się Twoja poczta z gotową wiadomością do {CONTACT_EMAIL}. Jeśli nie masz aplikacji
          pocztowej, skopiuj treść i wyślij ją z dowolnej skrzynki.
        </p>
      </form>
    </dialog>
  )
}
