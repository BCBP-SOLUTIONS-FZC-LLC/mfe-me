// The tenant's Slack and Teams connections (GAP 8). The service and gateway decide who may change them;
// a refusal comes back as a problem the page shows.
import type { ChatProvider } from '../../../domain/vocabulary'
import { useMeUseCases } from '../services'
import { useFollowProviderLink } from './providerLink'
import { useTrackedMutation, useTrackedQuery } from '../tracked'
import { useMeKeys } from '../workspace'

export function useIntegrations() {
  const useCases = useMeUseCases()
  const { keys } = useMeKeys()
  return useTrackedQuery({ resource: 'integrations', queryKey: keys.integrations(), queryFn: (signal) => useCases.listTenantIntegrations.execute(signal) })
}

export function useInstallIntegration() {
  const useCases = useMeUseCases()
  const follow = useFollowProviderLink()
  return useTrackedMutation<ChatProvider, void>({
    action: 'connect_integration',
    mutationFn: async (p) => {
      follow((await useCases.installIntegration.execute(p)).url)
    },
  })
}

export function useSetDefaultChannel() {
  const useCases = useMeUseCases()
  return useTrackedMutation<{ provider: ChatProvider; channel: string }, void>({
    action: 'set_integration_channel',
    mutationFn: ({ provider, channel }) => useCases.setDefaultChannel.execute(provider, channel),
    invalidate: (keys) => [keys.integrations()],
  })
}

export function useDisconnectIntegration() {
  const useCases = useMeUseCases()
  return useTrackedMutation<ChatProvider, void>({ action: 'disconnect_integration', mutationFn: (p) => useCases.disconnectIntegration.execute(p), invalidate: (keys) => [keys.integrations()] })
}
