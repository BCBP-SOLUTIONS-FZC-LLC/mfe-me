// The notification inbox: newest first, unread filter, mark read, mark all read, archive. Reading and
// archiving act on my own notifications only; the service decides. A result is announced in an always-mounted
// status line, and when a row leaves the list focus moves to the unread count, not to the page body.
import { formatDate } from '@bcbp-solutions-fzc-llc/frontend-sdk/i18n'
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { useRef, useState } from 'react'
import { APP_ID } from '../../../shared/constants/app'
import LoadFailed from '../../components/LoadFailed'
import ProblemDetails from '../../components/ProblemDetails'
import ReadOnlyNotice from '../../components/ReadOnlyNotice'
import { btnOutline, card } from '../../components/styles'
import { useMeAccess } from '../../features/access/useMeAccess'
import { useArchive, useInbox, useMarkAllRead, useMarkRead, useUnreadCount } from '../../features/notifications/useNotificationInbox'
import { useProblemText } from '../../features/useProblemText'
import NotificationsNav from './NotificationsNav'

export default function InboxPage() {
  const t = useT(APP_ID)
  const problemText = useProblemText()
  const { canWrite } = useMeAccess()
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [said, setSaid] = useState('')
  const summary = useRef<HTMLParagraphElement>(null)
  const query = useInbox(unreadOnly)
  const unread = useUnreadCount()
  const markRead = useMarkRead()
  const markAll = useMarkAllRead()
  const archive = useArchive()
  const items = query.data?.pages.flatMap((p) => p.items).filter((n) => !n.archived) ?? []
  // One action at a time: starting one clears the others' errors, so a stale failure never hides a newer one.
  const failure = markRead.error ?? markAll.error ?? archive.error
  const act = (run: (done: () => void) => void, message: string) => {
    markRead.reset()
    markAll.reset()
    archive.reset()
    setSaid('')
    run(() => {
      setSaid(message)
      summary.current?.focus()
    })
  }
  return (
    <section className="flex flex-col gap-4" aria-busy={query.isPending || undefined}>
      <h1 className="text-xl font-semibold">{t('nav.notifications')}</h1>
      <NotificationsNav />
      <h2 className="text-lg font-semibold">{t('notifications.inbox.title')}</h2>
      <ReadOnlyNotice />
      <p role="status" className="sr-only">
        {said}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} />
          {t('notifications.inbox.unreadOnly')}
        </label>
        <p ref={summary} tabIndex={-1} aria-live="polite" className="text-sm text-aura-muted outline-none focus-visible:ring-2">
          {unread.data !== undefined ? t('notifications.inbox.unread', { count: unread.data }) : ''}
        </p>
        <button type="button" className={btnOutline} disabled={!canWrite || markAll.isPending || unread.data === 0} onClick={() => act((done) => markAll.mutate(undefined, { onSuccess: done }), t('notifications.live.readAll'))}>
          {t('notifications.inbox.markAll')}
        </button>
      </div>
      {query.isError && <LoadFailed message={t('notifications.inbox.failed')} error={query.error} onRetry={() => void query.refetch()} />}
      {query.isPending && <p role="status">{t('common.loading')}</p>}
      {query.data && items.length === 0 && <p role="status" className={`${card} p-6 text-center text-aura-muted`}>{t('notifications.inbox.empty')}</p>}
      {failure && (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-status-error">
          <span>{problemText(failure)}</span>
          <ProblemDetails error={failure} />
        </div>
      )}
      {items.length > 0 && (
        <ul aria-label={t('notifications.inbox.list')} className={`${card} divide-y divide-aura-border`}>
          {items.map((n) => (
            <li key={n.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
              <div>
                <p className={n.read ? '' : 'font-semibold'}>
                  {!n.read && <span className="sr-only">{t('notifications.inbox.unreadMark')} </span>}
                  {n.title}
                </p>
                {n.body && <p className="text-sm text-aura-muted">{n.body}</p>}
                {n.createdAt && <p className="text-xs text-aura-muted">{formatDate(n.createdAt, { dateStyle: 'medium', timeStyle: 'short' })}</p>}
              </div>
              <div className="flex gap-2">
                {!n.read && (
                  <button type="button" className={btnOutline} aria-label={t('notifications.inbox.markReadFor', { title: n.title })} disabled={!canWrite || markRead.isPending} onClick={() => act((done) => markRead.mutate(n.id, { onSuccess: done }), t('notifications.live.read'))}>
                    {t('notifications.inbox.markRead')}
                  </button>
                )}
                <button type="button" className={btnOutline} aria-label={t('notifications.inbox.archiveFor', { title: n.title })} disabled={!canWrite || archive.isPending} onClick={() => act((done) => archive.mutate(n.id, { onSuccess: done }), t('notifications.live.archived'))}>
                  {t('notifications.inbox.archive')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {query.hasNextPage && (
        <button
          type="button"
          className={`${btnOutline} self-start`}
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage().then(() => setSaid(t('notifications.live.more')))}
        >
          {query.isFetchingNextPage ? t('common.working') : t('notifications.inbox.more')}
        </button>
      )}
    </section>
  )
}
