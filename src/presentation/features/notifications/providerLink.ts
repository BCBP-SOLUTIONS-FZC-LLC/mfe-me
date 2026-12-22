// Following a Slack or Microsoft link the service returned (a chat re-link, a workspace install). The URL is a
// bearer-like credential, so it never leaves this function: the mutation's result is nothing, the TanStack cache
// holds nothing to read back, and a refused link is a typed error the page shows as a catalogue message.
import { useMeServices } from '../services'

export class ProviderLinkRefused extends Error {
  override readonly name = 'ProviderLinkRefused'
  constructor() {
    super('the provider link is not on an allowed origin')
  }
}

/** Follows `url` through the navigation port; throws ProviderLinkRefused for any URL it does not allow. */
export function useFollowProviderLink(): (url: string) => void {
  const { navigation } = useMeServices()
  return (url) => {
    if (!navigation.redirectToProvider(url)) throw new ProviderLinkRefused()
  }
}
