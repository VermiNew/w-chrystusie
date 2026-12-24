import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { LuBookOpenText, LuCross, LuEllipsis, LuHouse, LuInfo, LuSearch, LuSlidersHorizontal } from 'react-icons/lu'
import { unreadCandidateIds } from '../data/announcements'
import { useUnreadCount } from '../data/useReadAnnouncements'
import { useHasAnyReminder } from '../data/useReminders'
import RemindersModal from './RemindersModal'
import AboutModal from './AboutModal'
import MoreSheet from './MoreSheet'
import { CrossMark, RosaryIcon } from './AppIcons'

// Sections in the desktop header, in the order people reach for them.
const DESKTOP_LINKS = [
  { to: '/modlitwy', label: 'Modlitwy' },
  { to: '/pismo-swiete', label: 'Pismo Święte' },
  { to: '/liturgia-godzin', label: 'Brewiarz' },
  { to: '/spiewnik', label: 'Śpiewnik' },
  { to: '/rozaniec', label: 'Różaniec' },
  { to: '/koronka', label: 'Koronka' },
  { to: '/kalendarz', label: 'Kalendarz' },
  { to: '/ogloszenia', label: 'Ogłoszenia' },
]

// Tabs at the bottom of the screen on phones and tablets; the rest is behind "Więcej".
const TABS = [
  { to: '/', label: 'Dziś', icon: LuHouse, end: true },
  { to: '/modlitwy', label: 'Modlitwy', icon: LuCross, end: false },
  { to: '/rozaniec', label: 'Różaniec', icon: RosaryIcon, end: false },
  { to: '/pismo-swiete', label: 'Pismo', icon: LuBookOpenText, end: false },
]

// Paths that the "Więcej" tab stands for, so it shows as the current tab there.
const MORE_PATHS = ['/liturgia-godzin', '/spiewnik', '/koronka', '/kalendarz', '/ogloszenia', '/nabozenstwo-majowe', '/szukaj', '/zrodla', '/wesprzyj']

export default function Header() {
  const [moreOpen, setMoreOpen] = useState(false)
  const [remindersOpen, setRemindersOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const unread = useUnreadCount(unreadCandidateIds)
  const hasReminders = useHasAnyReminder()
  const { pathname } = useLocation()
  const inMore = MORE_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))

  return (
    <>
      <header className="header">
        <div className="header-bar">
          <NavLink to="/" className="nav-brand">
            <CrossMark className="nav-brand-icon" />
            <span>W Chrystusie</span>
          </NavLink>

          <nav className="nav-desktop" aria-label="Główna nawigacja">
            <ul>
              {DESKTOP_LINKS.map(({ to, label }) => (
                <li key={to}>
                  <NavLink to={to} className="nav-desktop-link">
                    <span className="bold-safe" data-text={label}>{label}</span>
                    {to === '/ogloszenia' && unread > 0 && (
                      <span className="nav-badge"><span className="sr-only">(nieprzeczytane)</span></span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="header-actions">
            <NavLink to="/szukaj" className="icon-button" aria-label="Szukaj" title="Szukaj (/)">
              <LuSearch aria-hidden="true" />
            </NavLink>
            <button
              type="button"
              className="icon-button header-settings"
              onClick={() => setRemindersOpen(true)}
              aria-label="Ustawienia"
              title="Ustawienia"
            >
              <LuSlidersHorizontal aria-hidden="true" />
              {hasReminders && <span className="header-settings-dot" aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="icon-button header-about"
              onClick={() => setAboutOpen(true)}
              aria-label="O aplikacji"
              title="O aplikacji"
            >
              <LuInfo aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <nav className="tabbar" aria-label="Zakładki">
        {TABS.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className="tabbar-item">
            <span className="tabbar-icon"><Icon aria-hidden="true" /></span>
            <span className="tabbar-label bold-safe" data-text={label}>{label}</span>
          </NavLink>
        ))}
        <button
          type="button"
          className={`tabbar-item${inMore ? ' active' : ''}`}
          aria-haspopup="dialog"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen(true)}
        >
          <span className="tabbar-icon">
            <LuEllipsis aria-hidden="true" />
            {unread > 0 && <span className="nav-badge"><span className="sr-only">(nowe ogłoszenia)</span></span>}
          </span>
          <span className="tabbar-label bold-safe" data-text="Więcej">Więcej</span>
        </button>
      </nav>

      <MoreSheet
        open={moreOpen}
        unreadAnnouncements={unread}
        onClose={() => setMoreOpen(false)}
        onOpenSettings={() => setRemindersOpen(true)}
        onOpenAbout={() => setAboutOpen(true)}
      />
      <RemindersModal open={remindersOpen} onClose={() => setRemindersOpen(false)} />
      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </>
  )
}
