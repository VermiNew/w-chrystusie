import { LuArrowLeft, LuChevronDown, LuChevronUp, LuPin } from 'react-icons/lu'
import { Fragment, useState, useEffect } from 'react'
import { useParams, Link, Navigate } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import { announcements, isPastAnnouncement, unreadCandidateIds, type Announcement } from '../data/announcements'
import { markAsRead, markAsUnread, useIsRead, useUnreadCount } from '../data/useReadAnnouncements'
import { announcementPath, findByRouteKey } from '../data/entryPaths'
import { toSlug } from '../data/slug'

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString('pl-PL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function AnnouncementDetail({ routeKey }: { routeKey: string }) {
  const announcement = findByRouteKey(announcements, routeKey)

  useEffect(() => {
    if (announcement) markAsRead(announcement.id)
  }, [announcement])

  if (!announcement) return <Navigate to="/ogloszenia" replace />
  // An old address (the file name) moves to the readable one
  if (routeKey !== toSlug(announcement.id)) return <Navigate to={announcementPath(announcement.id)} replace />

  return (
    <div className="page">
      <Link to="/ogloszenia" className="back-button"><LuArrowLeft /> Ogłoszenia</Link>
      <h1>{announcement.title}</h1>
      <p className="announcement-date">
        {formatDate(announcement.date)}
        <span className="announcement-category">{announcement.category}</span>
      </p>
      <div className="announcement-body">
        <ReactMarkdown>{announcement.body}</ReactMarkdown>
      </div>
    </div>
  )
}

function AnnouncementCard({ announcement }: { announcement: Announcement }) {
  const [expanded, setExpanded] = useState(false)
  const isRead = useIsRead(announcement.id)

  const handleToggle = () => {
    if (!expanded) markAsRead(announcement.id)
    setExpanded(!expanded)
  }

  return (
    <article
      className={
        'announcement-card'
        + (announcement.pinned ? ' announcement-card--pinned' : '')
        + (!isRead ? ' announcement-card--unread' : '')
      }
    >
      <button
        className="announcement-card-header"
        onClick={handleToggle}
        aria-expanded={expanded}
      >
        <div className="announcement-card-meta">
          {announcement.pinned && (
            <span className="announcement-pin">
              <LuPin size={12} /> Przypięte
            </span>
          )}
          {!isRead && unreadCandidateIds.includes(announcement.id) && <span className="announcement-unread-dot"><span className="sr-only">Nieprzeczytane</span></span>}
          <span className="announcement-category">{announcement.category}</span>
          <span className="announcement-card-date">{formatDate(announcement.date)}</span>
        </div>
        <h2 className="announcement-card-title">{announcement.title}</h2>
        <span className="announcement-card-toggle">
          {expanded ? <LuChevronUp size={12} /> : <LuChevronDown size={12} />}
        </span>
      </button>
      {expanded && (
        <div className="announcement-card-body">
          <ReactMarkdown>{announcement.body}</ReactMarkdown>
          {isRead && (
            <button
              className="announcement-mark-unread"
              onClick={() => { markAsUnread(announcement.id); setExpanded(false) }}
            >
              Oznacz jako nieprzeczytane
            </button>
          )}
        </div>
      )}
    </article>
  )
}

// The list grows every month (announcements are scheduled far ahead), so it is shown in pages
const PAGE_SIZE = 20

function AnnouncementList() {
  const [selectedCategory, setSelectedCategory] = useState('Wszystkie')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const unreadCount = useUnreadCount(unreadCandidateIds)
  const categories = [...new Set(announcements.map((announcement) => announcement.category))]
    .sort((a, b) => a.localeCompare(b, 'pl'))
  // Current first (pinned on top), then past ones under "Minione"; newest first within each
  const sorted = [...announcements].sort((a, b) => {
    const pastA = isPastAnnouncement(a)
    const pastB = isPastAnnouncement(b)
    if (pastA !== pastB) return pastA ? 1 : -1
    if (a.pinned && !b.pinned) return -1
    if (!a.pinned && b.pinned) return 1
    return b.date.localeCompare(a.date)
  })
  const filtered = sorted
    .filter((announcement) => selectedCategory === 'Wszystkie' || announcement.category === selectedCategory)
  const hiddenCount = filtered.length - visibleCount

  return (
    <div className="page">
      <div className="announcement-heading">
        <h1>Ogłoszenia</h1>
        {unreadCount > 0 && <span>Nowe: {unreadCount}</span>}
      </div>
      <div className="announcement-filters">
        <label htmlFor="announcement-category">Filtruj ogłoszenia</label>
        <select
          id="announcement-category"
          value={selectedCategory}
          onChange={(event) => { setSelectedCategory(event.target.value); setVisibleCount(PAGE_SIZE) }}
        >
          <option>Wszystkie</option>
          {categories.map((category) => <option key={category}>{category}</option>)}
        </select>
      </div>
      <div className="announcement-list">
        {filtered.slice(0, visibleCount).map((a, index, shown) => (
          <Fragment key={a.id}>
            {isPastAnnouncement(a) && (index === 0 || !isPastAnnouncement(shown[index - 1])) && (
              <h2 className="announcement-past-heading">Minione</h2>
            )}
            <AnnouncementCard announcement={a} />
          </Fragment>
        ))}
      </div>
      {hiddenCount > 0 && (
        <button
          type="button"
          className="announcement-more"
          onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
        >
          Pokaż starsze ({hiddenCount})
        </button>
      )}
    </div>
  )
}

export default function AnnouncementsPage() {
  const { id } = useParams()
  if (id) return <AnnouncementDetail routeKey={id} />
  return <AnnouncementList />
}
