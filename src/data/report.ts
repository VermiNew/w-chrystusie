import { CONTACT_EMAIL } from './contact'

export type ReportReason = 'text-error' | 'missing-source' | 'copyright' | 'other'

export const REPORT_REASONS: { id: ReportReason; label: string; hint: string }[] = [
  { id: 'text-error', label: 'Błąd w tekście', hint: 'Literówka, brakujący fragment, inne brzmienie niż w oryginale.' },
  { id: 'missing-source', label: 'Brak autora lub źródła', hint: 'Wiesz, kto jest autorem albo skąd pochodzi tekst.' },
  {
    id: 'copyright',
    label: 'Naruszenie praw autorskich',
    hint: 'Jesteś autorem albo masz prawa do tekstu. Na czas wyjaśniania tekst zostanie ukryty.',
  },
  { id: 'other', label: 'Inny powód', hint: 'Coś innego, co warto poprawić.' },
]

/** Longer descriptions are cut, so the mailto: link stays within what mail apps accept. */
export const REPORT_DESCRIPTION_LIMIT = 1500

interface ReportInput {
  title: string
  url: string
  reason: ReportReason
  description: string
}

export function buildReport({ title, url, reason, description }: ReportInput) {
  const reasonLabel = REPORT_REASONS.find((item) => item.id === reason)?.label ?? 'Inny powód'
  const subject = `Zgłoszenie: ${title} (${reasonLabel})`
  const lines = [
    `Tekst: ${title}`,
    `Adres: ${url}`,
    `Powód: ${reasonLabel}`,
    '',
    'Opis:',
    description.trim().slice(0, REPORT_DESCRIPTION_LIMIT) || '(opisz, co jest nie tak)',
  ]
  if (reason === 'copyright') lines.push('', 'Kim jestem i jakie mam prawa do tekstu:', '')
  lines.push('', '—', 'Wysłane z aplikacji W Chrystusie')
  const body = lines.join('\n')
  const mailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  return { subject, body, mailto }
}
