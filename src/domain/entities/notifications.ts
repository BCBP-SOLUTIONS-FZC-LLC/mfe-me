import type { Instant } from '../value-objects/Instant'
import type { ChatProvider } from '../vocabulary'

/** One in-app notification (`GET /notifications`). Wire shapes are inferred from the gaps note, not yet pinned to a Swagger. */
export interface InboxNotification {
  readonly id: string
  readonly type: string
  readonly title: string
  readonly body?: string
  readonly read: boolean
  readonly archived: boolean
  readonly createdAt?: Instant
}

export interface InboxPage {
  readonly items: readonly InboxNotification[]
  readonly nextCursor?: string
}

export interface InboxQuery {
  readonly cursor?: string
  readonly limit?: number
  readonly unreadOnly?: boolean
}

/** A delivery channel and, for chat providers, whether my account is linked. */
export interface MyChannel {
  readonly channel: string
  readonly enabled: boolean
  readonly provider?: ChatProvider
  readonly linked: boolean
}

/** What a chat relink hands back: where to continue. It is a bearer-like URL, never logged or shown. */
export interface ChatRelink {
  readonly url: string
}

/** A notification type I may set preferences for (`GET /notification-types`, public). */
export interface NotificationTypeInfo {
  readonly code: string
  readonly category: string
}

/** A tenant's Slack or Teams connection (`GET /tenant/integrations`). */
export interface TenantIntegration {
  readonly provider: ChatProvider
  readonly connected: boolean
  readonly workspaceName?: string
  readonly defaultChannel?: string
}
