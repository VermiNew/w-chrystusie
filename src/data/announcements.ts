import { loadMarkdownFiles, type MarkdownEntry } from './markdown'

export interface Announcement extends MarkdownEntry {
  /** Day it appears (YYYY-MM-DD); earlier it is hidden */
  date: string
  /** Optional last day it is current (YYYY-MM-DD); after it, it moves to "Minione" */
  until?: string
  pinned: boolean
  category: string
}

const modules = import.meta.glob('./announcements/*.md', { query: '?raw', eager: true, import: 'default' }) as Record<string, string>

const raw = loadMarkdownFiles(modules, './announcements/')
const now = new Date()
const today = [
  now.getFullYear(),
  String(now.getMonth() + 1).padStart(2, '0'),
  String(now.getDate()).padStart(2, '0'),
].join('-')

const isDay = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)

/** All published announcements, current and past (past ones keep their pages). */
export const announcements: Announcement[] = raw
  .map((entry) => ({
    ...entry,
    date: isDay(entry['date']) ? entry['date'] : '1970-01-01',
    until: isDay(entry['until']) ? entry['until'] : undefined,
    pinned: entry['pinned'] === true,
    category: entry.category ?? 'Pozostałe',
  }))
  .filter((announcement) => announcement.date <= today)

export const isPastAnnouncement = (announcement: Announcement) =>
  announcement.until !== undefined && announcement.until < today

// Only fresh, still current announcements count as "unread", so a July notice
// does not keep the red dot lit in December.
const FRESH_DAYS = 30
const freshSince = (() => {
  const day = new Date(now)
  day.setDate(day.getDate() - FRESH_DAYS)
  return [day.getFullYear(), String(day.getMonth() + 1).padStart(2, '0'), String(day.getDate()).padStart(2, '0')].join('-')
})()

export const unreadCandidateIds = announcements
  .filter((announcement) => !isPastAnnouncement(announcement) && announcement.date >= freshSince)
  .map((announcement) => announcement.id)
