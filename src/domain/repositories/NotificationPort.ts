import type { ChatRelink, InboxPage, InboxQuery, MyChannel, NotificationTypeInfo, TenantIntegration } from '../entities/notifications'
import type { ChatProvider } from '../vocabulary'

/**
 * Notification service routes this remote calls (templates start at /v1; identity is the gateway's, never
 * sent). Shapes are inferred from the integration note until the service's Swagger is vendored.
 */
export interface NotificationPort {
  /** `GET /notifications` */
  listInbox(query: InboxQuery, signal?: AbortSignal): Promise<InboxPage>
  /** `GET /notifications/unread-count` */
  unreadCount(signal?: AbortSignal): Promise<number>
  /** `POST /notifications/:id/read` */
  markRead(id: string, signal?: AbortSignal): Promise<void>
  /** `POST /notifications/read-all` */
  markAllRead(signal?: AbortSignal): Promise<void>
  /** `POST /notifications/:id/archive` */
  archive(id: string, signal?: AbortSignal): Promise<void>
  /** `GET /me/channels` */
  listChannels(signal?: AbortSignal): Promise<readonly MyChannel[]>
  /** `POST /me/chat-links/:provider/relink` */
  relinkChat(provider: ChatProvider, signal?: AbortSignal): Promise<ChatRelink>
  /** `POST /me/chat-links/:provider/confirm` */
  confirmChat(provider: ChatProvider, signal?: AbortSignal): Promise<void>
  /** `DELETE /me/chat-links/:provider` */
  unlinkChat(provider: ChatProvider, signal?: AbortSignal): Promise<void>
  /** `GET /notification-types`: only preference-editable, active (or awaiting-source) types. */
  listTypes(signal?: AbortSignal): Promise<readonly NotificationTypeInfo[]>
  /** `GET /tenant/integrations` */
  listIntegrations(signal?: AbortSignal): Promise<readonly TenantIntegration[]>
  /** `POST /tenant/integrations/:provider/install`: the provider's consent URL. */
  installIntegration(provider: ChatProvider, signal?: AbortSignal): Promise<ChatRelink>
  /** `PUT /tenant/integrations/:provider/default-channel` */
  setDefaultChannel(provider: ChatProvider, channel: string, signal?: AbortSignal): Promise<void>
  /** `DELETE /tenant/integrations/:provider` */
  disconnectIntegration(provider: ChatProvider, signal?: AbortSignal): Promise<void>
}
