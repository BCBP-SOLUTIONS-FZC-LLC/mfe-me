// The three views under "Notifications": the inbox, my preferences (with my chat links) and the workspace's
// Slack and Teams connections. Plain links, like the section tabs; the current one is marked by NavLink's
// aria-current. They wrap on a narrow screen.
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { NavLink, useLocation } from 'react-router-dom'
import { APP_ID } from '../../../shared/constants/app'
import { meBase } from '../../../shared/routing'

const LINKS = [
  { path: '/notifications/inbox', key: 'notifications.nav.inbox' },
  { path: '/notifications', key: 'notifications.nav.preferences', end: true },
  { path: '/notifications/integrations', key: 'notifications.nav.integrations' },
] as const

export default function NotificationsNav() {
  const t = useT(APP_ID)
  const base = meBase(useLocation().pathname)
  return (
    <nav aria-label={t('notifications.nav.label')} className="flex flex-wrap gap-2 text-sm">
      {LINKS.map((l) => (
        <NavLink key={l.path} to={`${base}${l.path}`} end={'end' in l} className={({ isActive }) => `rounded-lg px-3 py-1.5 ${isActive ? 'bg-aura-primary font-semibold text-white' : 'border border-aura-border hover:bg-aura-hover'}`}>
          {t(l.key)}
        </NavLink>
      ))}
    </nav>
  )
}
