import { describe, expect, it } from '@rstest/core'
import { createNotificationAdapter } from '../../../src/infrastructure/api/notification'
import { createNavigation } from '../../../src/infrastructure/federation/navigation'

type Call = { method: string; path: string; options: Record<string, unknown> }

function setup(answer: unknown) {
  const calls: Call[] = []
  const on = (method: string) => async (path: string, options: Record<string, unknown> = {}) => {
    calls.push({ method, path, options })
    return { data: answer }
  }
  const client = { get: on('GET'), post: on('POST'), put: on('PUT'), delete: on('DELETE') }
  return { calls, port: createNotificationAdapter({ client: client as never, tenantId: () => 't' }) }
}

describe('notification adapter', () => {
  it('reads with /v1 templates and sends no identity', async () => {
    const { calls, port } = setup({ items: [], count: 2, url: 'https://slack.com/x', next_cursor: 'c' })
    await port.listInbox({ limit: 5, cursor: 'abc', unreadOnly: true })
    await port.listInbox({})
    expect(await port.unreadCount()).toBe(2)
    await port.listChannels()
    await port.listTypes()
    await port.listIntegrations()
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/notifications', options: { query: { limit: 5, cursor: 'abc', unread: true } } })
    expect(calls[1]!.options['query']).toEqual({})
    expect(calls.map((c) => c.path)).toEqual(['/v1/notifications', '/v1/notifications', '/v1/notifications/unread-count', '/v1/me/channels', '/v1/notification-types', '/v1/tenant/integrations'])
    expect(JSON.stringify(calls)).not.toMatch(/tenant-id|user-id|x-tenant/i)
  })

  it('writes to the documented routes', async () => {
    const { calls, port } = setup({ url: 'https://slack.com/x' })
    await port.markRead('n1')
    await port.markAllRead()
    await port.archive('n1')
    expect((await port.relinkChat('slack')).url).toBe('https://slack.com/x')
    await port.confirmChat('teams')
    await port.unlinkChat('slack')
    expect((await port.installIntegration('teams')).url).toBe('https://slack.com/x')
    await port.setDefaultChannel('slack', 'general')
    await port.disconnectIntegration('slack')
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'POST /v1/notifications/:id/read',
      'POST /v1/notifications/read-all',
      'POST /v1/notifications/:id/archive',
      'POST /v1/me/chat-links/:provider/relink',
      'POST /v1/me/chat-links/:provider/confirm',
      'DELETE /v1/me/chat-links/:provider',
      'POST /v1/tenant/integrations/:provider/install',
      'PUT /v1/tenant/integrations/:provider/default-channel',
      'DELETE /v1/tenant/integrations/:provider',
    ])
    expect(calls[7]!.options['body']).toEqual({ channel: 'general' })
  })
})

describe('navigation.redirectToProvider', () => {
  it('refuses a URL that is not a provider URL without moving', () => {
    expect(createNavigation('/t/acme').redirectToProvider('https://evil.example/')).toBe(false)
  })
})
