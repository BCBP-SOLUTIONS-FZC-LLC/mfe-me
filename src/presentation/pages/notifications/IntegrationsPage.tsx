// Tenant Slack and Teams connections (GAP 8): status, Connect (the browser goes to the provider's consent page;
// the link is followed inside the hook and never shown or kept), default channel, Disconnect. A hint only: the
// service and gateway decide who may change them, and a refusal shows. Buttons name their provider, a result is
// announced in an always-mounted status line, and focus goes to the provider's card after a change.
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { useId, useState } from 'react'
import type { TenantIntegration } from '../../../domain/entities/notifications'
import { planDefaultChannel, type DefaultChannelFailure } from '../../../domain/rules/me-rules'
import { CHAT_PROVIDERS, type ChatProvider } from '../../../domain/vocabulary'
import { APP_ID } from '../../../shared/constants/app'
import ConfirmDialog from '../../components/ConfirmDialog'
import LoadFailed from '../../components/LoadFailed'
import ProblemDetails from '../../components/ProblemDetails'
import ReadOnlyNotice from '../../components/ReadOnlyNotice'
import { btnOutline, btnPrimary, card, cardHeader, cardTitle, input } from '../../components/styles'
import { useMeAccess } from '../../features/access/useMeAccess'
import { ProviderLinkRefused } from '../../features/notifications/providerLink'
import { useDisconnectIntegration, useInstallIntegration, useIntegrations, useSetDefaultChannel } from '../../features/notifications/useIntegrations'
import { useProblemText } from '../../features/useProblemText'
import NotificationsNav from './NotificationsNav'

const NAMES = { slack: 'notifications.provider.slack', teams: 'notifications.provider.teams' } as const satisfies Record<ChatProvider, string>
const CHANNEL_KEYS = {
  'channel-required': 'notifications.integrations.channelRequired',
  'channel-too-long': 'notifications.integrations.channelTooLong',
  'channel-invalid': 'notifications.integrations.channelInvalid',
  'no-change': 'notifications.integrations.channelNoChange',
} as const satisfies Record<DefaultChannelFailure, string>

export default function IntegrationsPage() {
  const t = useT(APP_ID)
  const id = useId()
  const query = useIntegrations()
  const [confirm, setConfirm] = useState<ChatProvider>()
  const [said, setSaid] = useState('')
  const disconnect = useDisconnectIntegration()
  const install = useInstallIntegration()
  const setChannel = useSetDefaultChannel()
  const problemText = useProblemText()
  // One action at a time: starting one clears the others' errors.
  const failure = install.error ?? setChannel.error ?? disconnect.error
  const by = (p: ChatProvider): TenantIntegration | undefined => query.data?.find((i) => i.provider === p)
  const card_ = (p: ChatProvider) => document.getElementById(`${id}-${p}`)
  const begin = () => {
    install.reset()
    setChannel.reset()
    disconnect.reset()
    setSaid('')
  }
  const done = (p: ChatProvider, message: string) => () => {
    setSaid(message)
    card_(p)?.focus()
  }
  return (
    <section className="flex flex-col gap-4" aria-busy={query.isPending || undefined}>
      <h1 className="text-xl font-semibold">{t('nav.notifications')}</h1>
      <NotificationsNav />
      <h2 className="text-lg font-semibold">{t('notifications.integrations.title')}</h2>
      <ReadOnlyNotice />
      <p role="status" className="sr-only">
        {said}
      </p>
      <p className="text-sm text-aura-muted">{t('notifications.integrations.intro')}</p>
      {query.isError && <LoadFailed message={t('notifications.integrations.failed')} error={query.error} onRetry={() => void query.refetch()} />}
      {query.isPending && <p role="status">{t('common.loading')}</p>}
      {query.data &&
        CHAT_PROVIDERS.map((p) => (
          <ProviderCard
            key={p}
            elementId={`${id}-${p}`}
            name={t(NAMES[p])}
            integration={by(p)}
            busy={install.isPending || setChannel.isPending || disconnect.isPending}
            onConnect={() => {
              begin()
              install.mutate(p, { onSuccess: () => setSaid(t('notifications.live.redirecting')) })
            }}
            onDisconnect={() => setConfirm(p)}
            onChannel={(channel) => {
              begin()
              setChannel.mutate({ provider: p, channel }, { onSuccess: done(p, t('notifications.live.channelSaved')) })
            }}
          />
        ))}
      {failure && (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-status-error">
          <span>{failure instanceof ProviderLinkRefused ? t('notifications.chat.badUrl') : problemText(failure)}</span>
          {!(failure instanceof ProviderLinkRefused) && <ProblemDetails error={failure} />}
        </div>
      )}
      {confirm && (
        <ConfirmDialog
          title={t('notifications.integrations.disconnectTitle', { provider: t(NAMES[confirm]) })}
          confirmLabel={t('notifications.integrations.disconnect')}
          danger
          busy={disconnect.isPending}
          onConfirm={() => {
            begin()
            disconnect.mutate(confirm, {
              onSuccess: () => {
                const p = confirm
                setConfirm(undefined)
                // After the dialog has closed and returned focus to a button that is gone, land on the card.
                setTimeout(done(p, t('notifications.live.disconnected')), 0)
              },
            })
          }}
          onCancel={() => setConfirm(undefined)}
        >
          <p>{t('notifications.integrations.disconnectBody')}</p>
        </ConfirmDialog>
      )}
    </section>
  )
}

function ProviderCard({ elementId, name, integration, busy, onConnect, onDisconnect, onChannel }: { elementId: string; name: string; integration: TenantIntegration | undefined; busy: boolean; onConnect: () => void; onDisconnect: () => void; onChannel: (channel: string) => void }) {
  const t = useT(APP_ID)
  const { canWrite } = useMeAccess()
  const [channel, setChannel] = useState(integration?.defaultChannel ?? '')
  const [error, setError] = useState<string>()
  const connected = integration?.connected === true
  return (
    <div id={elementId} tabIndex={-1} className={`${card} outline-none focus-visible:ring-2`}>
      <div className={cardHeader}>
        <h3 className={cardTitle}>{name}</h3>
        <span className="badge badge-ghost">{connected ? t('notifications.integrations.connected') : t('notifications.integrations.notConnected')}</span>
      </div>
      <div className="flex flex-col gap-3 p-5">
        {connected && integration?.workspaceName && <p className="text-sm text-aura-muted">{t('notifications.integrations.workspace', { name: integration.workspaceName })}</p>}
        {connected && (
          <form
            className="flex flex-wrap items-end gap-3"
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              const plan = planDefaultChannel(channel, integration?.defaultChannel)
              if (!plan.ok) return setError(t(CHANNEL_KEYS[plan.failure]))
              setError(undefined)
              onChannel(plan.value)
            }}
          >
            <label className="flex flex-col gap-1 text-sm">
              {t('notifications.integrations.defaultChannel', { provider: name })}
              <input className={input} value={channel} disabled={!canWrite} aria-invalid={error ? true : undefined} aria-describedby={error ? `${elementId}-err` : undefined} onChange={(e) => { setChannel(e.target.value); setError(undefined) }} />
            </label>
            <button type="submit" className={btnOutline} aria-label={t('notifications.integrations.saveFor', { provider: name })} disabled={!canWrite || busy}>
              {t('common.save')}
            </button>
            {error && <p id={`${elementId}-err`} role="alert" className="w-full text-sm text-status-error">{error}</p>}
          </form>
        )}
        <div className="flex gap-2">
          {!connected && (
            <button type="button" className={btnPrimary} disabled={!canWrite || busy} onClick={onConnect}>
              {t('notifications.integrations.connect', { provider: name })}
            </button>
          )}
          {connected && (
            <button type="button" className={btnOutline} aria-label={t('notifications.integrations.disconnectFor', { provider: name })} disabled={!canWrite || busy} onClick={onDisconnect}>
              {t('notifications.integrations.disconnect')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
