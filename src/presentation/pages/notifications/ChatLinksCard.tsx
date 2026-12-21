// My delivery channels and my Slack / Teams links: link or re-link (the browser goes to the provider; the
// link is followed inside the hook and never shown or kept), confirm, and unlink. Each button names its
// provider, a result is announced in an always-mounted status line, and after a change focus stays on the
// provider's row instead of falling to the page body.
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { useId, useState } from 'react'
import { CHAT_PROVIDERS, type ChatProvider } from '../../../domain/vocabulary'
import { APP_ID } from '../../../shared/constants/app'
import LoadFailed from '../../components/LoadFailed'
import ProblemDetails from '../../components/ProblemDetails'
import { btnOutline, card, cardHeader, cardTitle } from '../../components/styles'
import { useMeAccess } from '../../features/access/useMeAccess'
import { ProviderLinkRefused } from '../../features/notifications/providerLink'
import { useConfirmChat, useMyChannels, useRelinkChat, useUnlinkChat } from '../../features/notifications/useNotificationInbox'
import { useProblemText } from '../../features/useProblemText'

const NAMES = { slack: 'notifications.provider.slack', teams: 'notifications.provider.teams' } as const satisfies Record<ChatProvider, string>

export default function ChatLinksCard() {
  const t = useT(APP_ID)
  const id = useId()
  const { canWrite } = useMeAccess()
  const problemText = useProblemText()
  const channels = useMyChannels()
  const relink = useRelinkChat()
  const confirm = useConfirmChat()
  const unlink = useUnlinkChat()
  const [said, setSaid] = useState('')
  // One action at a time: starting one clears the others' errors.
  const failure = relink.error ?? confirm.error ?? unlink.error
  const linked = (p: ChatProvider) => channels.data?.some((c) => c.provider === p && c.linked) ?? false
  const row = (p: ChatProvider) => document.getElementById(`${id}-${p}`)
  const act = (p: ChatProvider, run: (done: () => void) => void, message: string) => {
    relink.reset()
    confirm.reset()
    unlink.reset()
    setSaid('')
    run(() => {
      setSaid(message)
      row(p)?.focus()
    })
  }
  return (
    <div className={card}>
      <div className={cardHeader}>
        <h2 className={cardTitle}>{t('notifications.chat.title')}</h2>
      </div>
      <div className="flex flex-col gap-3 p-5">
        <p role="status" className="sr-only">
          {said}
        </p>
        {channels.isError && <LoadFailed message={t('notifications.chat.failed')} error={channels.error} onRetry={() => void channels.refetch()} />}
        {channels.isPending && <p role="status">{t('common.loading')}</p>}
        {channels.data && (
          <ul className="flex flex-col gap-3">
            {CHAT_PROVIDERS.map((p) => {
              const name = t(NAMES[p])
              return (
                <li key={p} id={`${id}-${p}`} tabIndex={-1} className="flex flex-wrap items-center justify-between gap-3 outline-none focus-visible:ring-2">
                  <span>
                    {name} <span className="badge badge-ghost">{linked(p) ? t('notifications.chat.linked') : t('notifications.chat.notLinked')}</span>
                  </span>
                  <span className="flex gap-2">
                    <button type="button" className={btnOutline} aria-label={t(linked(p) ? 'notifications.chat.relinkFor' : 'notifications.chat.linkFor', { provider: name })} disabled={!canWrite || relink.isPending} onClick={() => act(p, () => relink.mutate(p), t('notifications.live.redirecting'))}>
                      {linked(p) ? t('notifications.chat.relink') : t('notifications.chat.link')}
                    </button>
                    {linked(p) && (
                      <button type="button" className={btnOutline} aria-label={t('notifications.chat.unlinkFor', { provider: name })} disabled={!canWrite || unlink.isPending} onClick={() => act(p, (done) => unlink.mutate(p, { onSuccess: done }), t('notifications.live.unlinked'))}>
                        {t('notifications.chat.unlink')}
                      </button>
                    )}
                    {!linked(p) && (
                      <button type="button" className={btnOutline} aria-label={t('notifications.chat.confirmFor', { provider: name })} disabled={!canWrite || confirm.isPending} onClick={() => act(p, (done) => confirm.mutate(p, { onSuccess: done }), t('notifications.live.confirmed'))}>
                        {t('notifications.chat.confirm')}
                      </button>
                    )}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
        {failure && (
          <div role="alert" className="flex flex-wrap items-center gap-2 text-status-error">
            <span>{failure instanceof ProviderLinkRefused ? t('notifications.chat.badUrl') : problemText(failure)}</span>
            {!(failure instanceof ProviderLinkRefused) && <ProblemDetails error={failure} />}
          </div>
        )}
      </div>
    </div>
  )
}
