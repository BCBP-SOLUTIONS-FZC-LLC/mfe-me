// Notification service over the SDK ApiClient. No identity is sent: the gateway derives the user and tenant
// from the token. Templates start at /v1 (the client adds /api). Nothing here retries a write.
import type { NotificationPort } from '../../domain/repositories/NotificationPort'
import { toChatRelink, toInboxPage, toMyChannels, toNotificationTypes, toTenantIntegrations, toUnreadCount } from './mappers'
import { withSignal, type ApiScope } from './scope'

export function createNotificationAdapter(scope: ApiScope): NotificationPort {
  const { client } = scope
  const sig = withSignal
  const provider = (p: string) => ({ params: { provider: p } })
  return {
    async listInbox(query, signal) {
      const res = await client.get('/v1/notifications', {
        query: { ...(query.limit !== undefined ? { limit: query.limit } : {}), ...(query.cursor ? { cursor: query.cursor } : {}), ...(query.unreadOnly ? { unread: true } : {}) },
        ...sig(signal),
      })
      return toInboxPage(res.data)
    },
    async unreadCount(signal) {
      const res = await client.get('/v1/notifications/unread-count', { ...sig(signal) })
      return toUnreadCount(res.data)
    },
    async markRead(id, signal) {
      await client.post('/v1/notifications/:id/read', { params: { id }, body: {}, ...sig(signal) })
    },
    async markAllRead(signal) {
      await client.post('/v1/notifications/read-all', { body: {}, ...sig(signal) })
    },
    async archive(id, signal) {
      await client.post('/v1/notifications/:id/archive', { params: { id }, body: {}, ...sig(signal) })
    },
    async listChannels(signal) {
      const res = await client.get('/v1/me/channels', { ...sig(signal) })
      return toMyChannels(res.data)
    },
    async relinkChat(p, signal) {
      const res = await client.post('/v1/me/chat-links/:provider/relink', { ...provider(p), body: {}, ...sig(signal) })
      return toChatRelink(res.data)
    },
    async confirmChat(p, signal) {
      await client.post('/v1/me/chat-links/:provider/confirm', { ...provider(p), body: {}, ...sig(signal) })
    },
    async unlinkChat(p, signal) {
      await client.delete('/v1/me/chat-links/:provider', { ...provider(p), ...sig(signal) })
    },
    async listTypes(signal) {
      const res = await client.get('/v1/notification-types', { ...sig(signal) })
      return toNotificationTypes(res.data)
    },
    async listIntegrations(signal) {
      const res = await client.get('/v1/tenant/integrations', { ...sig(signal) })
      return toTenantIntegrations(res.data)
    },
    async installIntegration(p, signal) {
      const res = await client.post('/v1/tenant/integrations/:provider/install', { ...provider(p), body: {}, ...sig(signal) })
      return toChatRelink(res.data)
    },
    async setDefaultChannel(p, channel, signal) {
      await client.put('/v1/tenant/integrations/:provider/default-channel', { ...provider(p), body: { channel }, ...sig(signal) })
    },
    async disconnectIntegration(p, signal) {
      await client.delete('/v1/tenant/integrations/:provider', { ...provider(p), ...sig(signal) })
    },
  }
}
