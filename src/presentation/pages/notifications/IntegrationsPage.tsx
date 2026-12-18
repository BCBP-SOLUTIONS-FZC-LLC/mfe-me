// Tenant Slack and Teams connections (GAP 8): status, Connect (to the provider's consent page), default
// channel, Disconnect. A hint only: the service and gateway decide who may change them, and a refusal shows.
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { useState } from 'react'
import type { TenantIntegration } from '../../../domain/entities/notifications'
import { CHAT_PROVIDERS, type ChatProvider } from '../../../domain/vocabulary'
import { APP_ID } from '../../../shared/constants/app'
import ConfirmDialog from '../../components/ConfirmDialog'
import LoadFailed from '../../components/LoadFailed'
import ProblemDetails from '../../components/ProblemDetails'
import ReadOnlyNotice from '../../components/ReadOnlyNotice'
import { btnOutline, btnPrimary, card, cardHeader, cardTitle, input } from '../../components/styles'
import { useMeAccess } from '../../features/access/useMeAccess'
import { useDisconnectIntegration, useInstallIntegration, useIntegrations, useSetDefaultChannel } from '../../features/notifications/useIntegrations'
import { useMeServices } from '../../features/services'
import { useProblemText } from '../../features/useProblemText'
import NotificationsNav from './NotificationsNav'

const NAMES = { slack: 'notifications.provider.slack', teams: 'notifications.provider.teams' } as const satisfies Record<ChatProvider, string>

export default function IntegrationsPage() {
  const t = useT(APP_ID)
  const query = useIntegrations()
  const [confirm, setConfirm] = useState<ChatProvider>()
  const disconnect = useDisconnectIntegration()
  const install = useInstallIntegration()
  const setChannel = useSetDefaultChannel()
  const { navigation } = useMeServices()
  const problemText = useProblemText()
  const [blocked, setBlocked] = useState(false)
  const failure = install.error ?? setChannel.error ?? disconnect.error
  const by = (p: ChatProvider): TenantIntegration | undefined => query.data?.find((i) => i.provider === p)
  const connect = async (p: ChatProvider) => {
    setBlocked(false)
    try {
      const { url } = await install.mutateAsync(p)
      if (!navigation.redirectToProvider(url)) setBlocked(true)
    } catch {
      // shown through install.error
    }
  }
  return (
    <section className="flex flex-col gap-4" aria-busy={query.isPending || undefined}>
      <h1 className="text-xl font-semibold">{t('nav.notifications')}</h1>
      <NotificationsNav />
      <ReadOnlyNotice />
      <p className="text-sm text-aura-muted">{t('notifications.integrations.intro')}</p>
      {query.isError && <LoadFailed message={t('notifications.integrations.failed')} error={query.error} onRetry={() => void query.refetch()} />}
      {query.isPending && <p>{t('common.loading')}</p>}
      {query.data &&
        CHAT_PROVIDERS.map((p) => (
          <ProviderCard key={p} name={t(NAMES[p])} integration={by(p)} busy={install.isPending || setChannel.isPending || disconnect.isPending} onConnect={() => void connect(p)} onDisconnect={() => setConfirm(p)} onChannel={(channel) => setChannel.mutate({ provider: p, channel })} />
        ))}
      {blocked && <p role="alert" className="text-sm text-status-error">{t('notifications.chat.badUrl')}</p>}
      {failure && (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-status-error">
          <span>{problemText(failure)}</span>
          <ProblemDetails error={failure} />
        </div>
      )}
      {confirm && (
        <ConfirmDialog
          title={t('notifications.integrations.disconnectTitle', { provider: t(NAMES[confirm]) })}
          confirmLabel={t('notifications.integrations.disconnect')}
          danger
          busy={disconnect.isPending}
          onConfirm={() => disconnect.mutate(confirm, { onSuccess: () => setConfirm(undefined) })}
          onCancel={() => setConfirm(undefined)}
        >
          <p>{t('notifications.integrations.disconnectBody')}</p>
        </ConfirmDialog>
      )}
    </section>
  )
}

function ProviderCard({ name, integration, busy, onConnect, onDisconnect, onChannel }: { name: string; integration: TenantIntegration | undefined; busy: boolean; onConnect: () => void; onDisconnect: () => void; onChannel: (channel: string) => void }) {
  const t = useT(APP_ID)
  const { canWrite } = useMeAccess()
  const [channel, setChannel] = useState(integration?.defaultChannel ?? '')
  const connected = integration?.connected === true
  return (
    <div className={card}>
      <div className={cardHeader}>
        <h2 className={cardTitle}>{name}</h2>
        <span className="badge badge-ghost">{connected ? t('notifications.integrations.connected') : t('notifications.integrations.notConnected')}</span>
      </div>
      <div className="flex flex-col gap-3 p-5">
        {connected && integration?.workspaceName && <p className="text-sm text-aura-muted">{t('notifications.integrations.workspace', { name: integration.workspaceName })}</p>}
        {connected && (
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              onChannel(channel.trim())
            }}
          >
            <label className="flex flex-col gap-1 text-sm">
              {t('notifications.integrations.defaultChannel', { provider: name })}
              <input className={input} value={channel} disabled={!canWrite} onChange={(e) => setChannel(e.target.value)} />
            </label>
            <button type="submit" className={btnOutline} disabled={!canWrite || busy || channel.trim() === '' || channel.trim() === (integration?.defaultChannel ?? '')}>
              {t('common.save')}
            </button>
          </form>
        )}
        <div className="flex gap-2">
          {!connected && (
            <button type="button" className={btnPrimary} disabled={!canWrite || busy} onClick={onConnect}>
              {t('notifications.integrations.connect', { provider: name })}
            </button>
          )}
          {connected && (
            <button type="button" className={btnOutline} disabled={!canWrite || busy} onClick={onDisconnect}>
              {t('notifications.integrations.disconnect')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
