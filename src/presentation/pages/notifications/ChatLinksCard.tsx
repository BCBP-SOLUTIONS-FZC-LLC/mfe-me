// My delivery channels and my Slack / Teams links: re-link (goes to the provider, then back here to
// confirm) and unlink. The provider URL is followed, never shown.
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { useState } from 'react'
import { CHAT_PROVIDERS, type ChatProvider } from '../../../domain/vocabulary'
import { APP_ID } from '../../../shared/constants/app'
import LoadFailed from '../../components/LoadFailed'
import ProblemDetails from '../../components/ProblemDetails'
import { btnOutline, card, cardHeader, cardTitle } from '../../components/styles'
import { useMeAccess } from '../../features/access/useMeAccess'
import { useConfirmChat, useMyChannels, useRelinkChat, useUnlinkChat } from '../../features/notifications/useNotificationInbox'
import { useMeServices } from '../../features/services'
import { useProblemText } from '../../features/useProblemText'

const NAMES = { slack: 'notifications.provider.slack', teams: 'notifications.provider.teams' } as const satisfies Record<ChatProvider, string>

export default function ChatLinksCard() {
  const t = useT(APP_ID)
  const { navigation } = useMeServices()
  const { canWrite } = useMeAccess()
  const problemText = useProblemText()
  const channels = useMyChannels()
  const relink = useRelinkChat()
  const confirm = useConfirmChat()
  const unlink = useUnlinkChat()
  const [blocked, setBlocked] = useState(false)
  const failure = relink.error ?? confirm.error ?? unlink.error
  const linked = (p: ChatProvider) => channels.data?.some((c) => c.provider === p && c.linked) ?? false
  const start = async (p: ChatProvider) => {
    setBlocked(false)
    try {
      const { url } = await relink.mutateAsync(p)
      if (!navigation.redirectToProvider(url)) setBlocked(true)
    } catch {
      // shown through relink.error
    }
  }
  return (
    <div className={card}>
      <div className={cardHeader}>
        <h2 className={cardTitle}>{t('notifications.chat.title')}</h2>
      </div>
      <div className="flex flex-col gap-3 p-5">
        {channels.isError && <LoadFailed message={t('notifications.chat.failed')} error={channels.error} onRetry={() => void channels.refetch()} />}
        {channels.isPending && <p>{t('common.loading')}</p>}
        {channels.data && (
          <ul className="flex flex-col gap-3">
            {CHAT_PROVIDERS.map((p) => (
              <li key={p} className="flex flex-wrap items-center justify-between gap-3">
                <span>
                  {t(NAMES[p])} <span className="badge badge-ghost">{linked(p) ? t('notifications.chat.linked') : t('notifications.chat.notLinked')}</span>
                </span>
                <span className="flex gap-2">
                  <button type="button" className={btnOutline} disabled={!canWrite || relink.isPending} onClick={() => void start(p)}>
                    {linked(p) ? t('notifications.chat.relink') : t('notifications.chat.link')}
                  </button>
                  {linked(p) && (
                    <button type="button" className={btnOutline} disabled={!canWrite || unlink.isPending} onClick={() => unlink.mutate(p)}>
                      {t('notifications.chat.unlink')}
                    </button>
                  )}
                  {!linked(p) && (
                    <button type="button" className={btnOutline} disabled={!canWrite || confirm.isPending} onClick={() => confirm.mutate(p)}>
                      {t('notifications.chat.confirm')}
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
        {blocked && <p role="alert" className="text-sm text-status-error">{t('notifications.chat.badUrl')}</p>}
        {failure && (
          <div role="alert" className="flex flex-wrap items-center gap-2 text-status-error">
            <span>{problemText(failure)}</span>
            <ProblemDetails error={failure} />
          </div>
        )}
      </div>
    </div>
  )
}
