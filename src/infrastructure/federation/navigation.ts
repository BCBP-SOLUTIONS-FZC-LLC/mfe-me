// Where these screens send the user next, outside this remote. Cross-remote moves go through the
// SDK's navigate() with the full path, workspace prefix included (shared-components handoff §3.2): the
// shell's router does the move (no page load) and a standalone page falls back to a full load. The
// prefix is built from the session context's slug, never hardcoded; nothing is offered until the
// context has loaded. The account-console URLs (G6) join this file with that screen.
import { tryGetConfig } from '@bcbp-solutions-fzc-llc/frontend-sdk/config'
import { getLogger } from '@bcbp-solutions-fzc-llc/frontend-sdk/logging'
import { isAllowedOrigin } from '@bcbp-solutions-fzc-llc/frontend-sdk/security'
import { navigate } from '@bcbp-solutions-fzc-llc/frontend-sdk/nav'
import { useSessionContext } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import type { AccountSection, MeNavigation } from '../../application/ports/navigation'
import { APP_ID } from '../../shared/constants/app'

/** The workspace's route prefix (for example `/t/acme`) from the session context's slug, or '' until it has loaded (standalone). */
export function useWorkspacePrefix(): string {
  const slug = useSessionContext()?.slug
  const prefix = tryGetConfig()?.auth.workspacePathPrefix
  return slug && prefix ? `${prefix}${slug}` : ''
}

export const ADMIN_REMOTE = 'admin'
export const ADMIN_SETTINGS_PATH = '/admin/settings'

/** Console paths by section: every one is the root until the Keycloak version's deep links are confirmed (LLD §15 #13). */
const ACCOUNT_PATHS: Record<AccountSection, string> = { root: '', signin: '', devices: '' }

/** The account console URL for a realm, or undefined without an IdP origin or realm (standalone with no config). */
export function accountConsoleUrl(realm: string | undefined, section: AccountSection): string | undefined {
  const origin = tryGetConfig()?.auth.idpOrigin?.replace(/\/+$/, '')
  if (!origin || !realm) return undefined
  return `${origin}/realms/${encodeURIComponent(realm)}/account/${ACCOUNT_PATHS[section]}`
}

/**
 * The exact origins a chat-provider consent or link URL may point at. The check itself is the SDK's
 * `isAllowedOrigin` (http(s), the page's own origin or one of these exact origins), not a local parser.
 */
export const PROVIDER_ORIGINS = ['https://slack.com', 'https://login.microsoftonline.com', 'https://login.microsoft.com'] as const

export function isProviderUrl(value: string): boolean {
  // isAllowedOrigin also lets the page's own origin through; a provider link must be one of the exact origins.
  try {
    return isAllowedOrigin(value, PROVIDER_ORIGINS) && (PROVIDER_ORIGINS as readonly string[]).includes(new URL(value).origin)
  } catch {
    return false
  }
}

export function createNavigation(workspacePrefix: string, realm?: string): MeNavigation {
  return {
    toAdminSettings: () => navigate(ADMIN_REMOTE, `${workspacePrefix}${ADMIN_SETTINGS_PATH}`),
    redirectToProvider: (url) => {
      if (!isProviderUrl(url)) {
        // The URL is a bearer-like credential: the log says a link was refused, never which.
        getLogger({ mfe: APP_ID }).warn('chat provider link refused: origin not allowed')
        return false
      }
      window.location.assign(url)
      return true
    },
    accountConsoleUrl: (section) => accountConsoleUrl(realm, section),
    isSharedConsole: () => realm !== undefined && realm === tryGetConfig()?.auth.trialRealm,
  }
}
