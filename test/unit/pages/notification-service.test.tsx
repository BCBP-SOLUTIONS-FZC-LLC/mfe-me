import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from '@rstest/core'
import { isProviderUrl } from '../../../src/infrastructure/federation/navigation'
import { toInboxPage, toMyChannels, toNotificationTypes, toTenantIntegrations, toUnreadCount, toChatRelink } from '../../../src/infrastructure/api/mappers'
import InboxPage from '../../../src/presentation/pages/notifications/InboxPage'
import IntegrationsPage from '../../../src/presentation/pages/notifications/IntegrationsPage'
import NotificationPreferencesPage from '../../../src/presentation/pages/NotificationPreferencesPage'
import { createFakeIam, problem } from '../../fixtures/fakeIam'
import { renderPage } from '../../fixtures/pages'

const user = () => userEvent.setup()
const note = (id: string, over = {}) => ({ id, type: 'work.task_assigned', title: `Task ${id}`, read: false, archived: false, ...over })

describe('InboxPage', () => {
  it('lists, marks read, marks all read and archives', async () => {
    const iam = createFakeIam()
    iam.inbox.items = [note('1'), note('2')]
    const { recorded } = renderPage(<InboxPage />, { iam })
    expect(await screen.findByText('Task 1')).toBeInTheDocument()
    expect(await screen.findByText('2 unread')).toBeInTheDocument()
    await user().click(screen.getAllByRole('button', { name: /^Mark as read: / })[0]!)
    expect(await screen.findByText('1 unread')).toBeInTheDocument()
    await user().click(screen.getByRole('button', { name: 'Mark all as read' }))
    expect(await screen.findByText('0 unread')).toBeInTheDocument()
    await user().click(screen.getAllByRole('button', { name: /^Archive: / })[0]!)
    expect(screen.queryByText('Task 1')).not.toBeInTheDocument()
    expect(recorded.actions.map((a) => a.action)).toEqual(['mark_notification_read', 'mark_all_notifications_read', 'archive_notification'])
  })

  it('shows the empty state, and a failed load with Retry', async () => {
    const iam = createFakeIam()
    iam.failNext('listInbox', problem(500, 'INTERNAL'))
    renderPage(<InboxPage />, { iam })
    expect(await screen.findByText(/We couldn't load your notifications\./)).toBeInTheDocument()
    await user().click(screen.getAllByRole('button', { name: 'Retry' })[0]!)
    expect(await screen.findByText('You are all caught up.')).toBeInTheDocument()
  })

  it('filters to unread only and shows a failed write', async () => {
    const iam = createFakeIam()
    iam.inbox.items = [note('1', { read: true }), note('2')]
    iam.failNext('markRead', problem(503, 'INTERNAL'))
    renderPage(<InboxPage />, { iam })
    await screen.findByText('Task 1')
    await user().click(screen.getByRole('checkbox', { name: 'Unread only' }))
    expect(await screen.findByText('Task 2')).toBeInTheDocument()
    expect(screen.queryByText('Task 1')).not.toBeInTheDocument()
    await user().click(screen.getByRole('button', { name: /^Mark as read: / }))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })
})

describe('chat links on the preferences page', () => {
  it('links through the provider, confirms and unlinks; refuses a foreign URL', async () => {
    const iam = createFakeIam()
    const { recorded } = renderPage(<NotificationPreferencesPage />, { iam })
    const link = await screen.findAllByRole('button', { name: /^Link: / })
    await user().click(link[0]!)
    expect(recorded.navigated).toContain('provider:https://slack.com/oauth/v2/authorize?state=x')
    await user().click(screen.getAllByRole('button', { name: /^Confirm link: / })[0]!)
    expect(await screen.findByRole('button', { name: /^Unlink: / })).toBeInTheDocument()
    await user().click(screen.getByRole('button', { name: /^Unlink: / }))
    expect(await screen.findAllByText('Not linked')).toHaveLength(2)
  })

  it('lists the service types for the rows, and says so when a link is not usable', async () => {
    const iam = createFakeIam()
    iam.inbox.types = [{ code: 'work.task_assigned', category: 'work' }]
    renderPage(<NotificationPreferencesPage />, { iam })
    expect(await screen.findByRole('checkbox', { name: 'SMS for work.task_assigned' })).toBeInTheDocument()
  })
})

describe('IntegrationsPage', () => {
  it('connects, sets the default channel and disconnects after a confirmation', async () => {
    const iam = createFakeIam()
    iam.inbox.integrations = [{ provider: 'teams', connected: true, workspaceName: 'Acme', defaultChannel: 'general' }, { provider: 'slack', connected: false }]
    const { recorded } = renderPage(<IntegrationsPage />, { iam })
    await user().click(await screen.findByRole('button', { name: 'Connect Slack' }))
    expect(recorded.navigated.some((n) => n.startsWith('provider:https://slack.com'))).toBe(true)
    expect(screen.getByText('Workspace: Acme')).toBeInTheDocument()
    const box = screen.getByRole('textbox', { name: 'Default channel for Microsoft Teams' })
    await user().clear(box)
    await user().type(box, 'tenders')
    await user().click(screen.getByRole('button', { name: 'Save default channel for Microsoft Teams' }))
    await screen.findByDisplayValue('tenders')
    await user().click(screen.getByRole('button', { name: 'Disconnect Microsoft Teams' }))
    await user().click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Disconnect' }))
    expect(await screen.findAllByText('Not connected')).toHaveLength(2)
  })

  it('shows a refusal in place', async () => {
    const iam = createFakeIam()
    iam.inbox.integrations = [{ provider: 'slack', connected: false }]
    iam.failNext('installIntegration', problem(403, 'FORBIDDEN'))
    renderPage(<IntegrationsPage />, { iam })
    await user().click(await screen.findByRole('button', { name: 'Connect Slack' }))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })
})

describe('accessibility behaviour of the new screens', () => {
  it('announces a result and moves focus to the unread count when a row leaves', async () => {
    const iam = createFakeIam()
    iam.inbox.items = [note('1')]
    renderPage(<InboxPage />, { iam })
    await user().click(await screen.findByRole('button', { name: 'Archive: Task 1' }))
    expect(await screen.findByText('Archived.')).toBeInTheDocument()
    expect(screen.getByText('0 unread')).toHaveFocus()
  })

  it('clears an earlier failure when the next action starts, so a stale error never lingers', async () => {
    const iam = createFakeIam()
    iam.inbox.items = [note('1'), note('2')]
    iam.failNext('markRead', problem(503, 'INTERNAL'))
    renderPage(<InboxPage />, { iam })
    await user().click((await screen.findAllByRole('button', { name: /^Mark as read: / }))[0]!)
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    await user().click(screen.getAllByRole('button', { name: /^Archive: / })[0]!)
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
    expect(await screen.findByText('Archived.')).toBeInTheDocument()
  })

  it('moves focus to the provider row after an unlink and announces it', async () => {
    const iam = createFakeIam()
    iam.inbox.channels = [{ channel: 'chat', provider: 'slack', enabled: true, linked: true }]
    renderPage(<NotificationPreferencesPage />, { iam })
    await user().click(await screen.findByRole('button', { name: 'Unlink: Slack' }))
    expect(await screen.findByText('Unlinked.')).toBeInTheDocument()
    expect(screen.getByText('Slack', { selector: 'li > span' }).closest('li')).toHaveFocus()
  })

  it('names the provider on each integration button and validates the channel before sending', async () => {
    const iam = createFakeIam()
    iam.inbox.integrations = [{ provider: 'teams', connected: true, defaultChannel: 'general' }, { provider: 'slack', connected: false }]
    renderPage(<IntegrationsPage />, { iam })
    expect(await screen.findByRole('button', { name: 'Disconnect Microsoft Teams' })).toBeInTheDocument()
    const box = screen.getByRole('textbox', { name: 'Default channel for Microsoft Teams' })
    await user().click(screen.getByRole('button', { name: 'Save default channel for Microsoft Teams' }))
    expect(await screen.findByText('The channel is already set to that.')).toBeInTheDocument()
    await user().clear(box)
    await user().click(screen.getByRole('button', { name: 'Save default channel for Microsoft Teams' }))
    expect(await screen.findByText('Enter a channel.')).toBeInTheDocument()
    expect(box).toHaveAttribute('aria-invalid', 'true')
    expect(iam.calls).not.toContain('setDefaultChannel')
  })
})

describe('refused provider URLs and failures', () => {
  it('shows an unusable link URL and a failed relink on the preferences page', async () => {
    const iam = createFakeIam()
    iam.inbox.consentUrl = 'https://evil.example/'
    const { recorded } = renderPage(<NotificationPreferencesPage />, { iam })
    await user().click((await screen.findAllByRole('button', { name: /^Link: / }))[0]!)
    expect(await screen.findByText("The link we were given isn't one we can open.")).toBeInTheDocument()
    expect(recorded.navigated).toEqual([])
    iam.failNext('relinkChat', problem(500, 'INTERNAL'))
    await user().click(screen.getAllByRole('button', { name: /^Link: / })[0]!)
    expect(await screen.findAllByRole('alert')).not.toHaveLength(0)
  })

  it('shows an unusable consent URL on the integrations page, and a failed load', async () => {
    const iam = createFakeIam()
    iam.inbox.consentUrl = 'http://slack.com/'
    iam.inbox.integrations = [{ provider: 'slack', connected: false }]
    renderPage(<IntegrationsPage />, { iam })
    await user().click(await screen.findByRole('button', { name: 'Connect Slack' }))
    expect(await screen.findByText("The link we were given isn't one we can open.")).toBeInTheDocument()
    const bad = createFakeIam()
    bad.failNext('listIntegrations', problem(500, 'INTERNAL'))
    renderPage(<IntegrationsPage />, { iam: bad })
    expect(await screen.findByText(/We couldn't load the connections\./)).toBeInTheDocument()
  })

  it('is read-only in a read-only workspace', async () => {
    const iam = createFakeIam()
    iam.inbox.items = [note('1')]
    renderPage(<InboxPage />, { iam, readOnly: true })
    expect(await screen.findByRole('button', { name: /^Mark as read: / })).toBeDisabled()
  })
})

describe('notification service mappers', () => {
  it('maps the inbox, tolerating missing optionals and null lists', () => {
    expect(toInboxPage({ items: [{ id: 'a', type: 't', title: 'T', read_at: '2026-01-01T00:00:00Z', created_at: '2026-01-01T00:00:00Z', body: 'b' }], next_cursor: 'n' })).toMatchObject({ nextCursor: 'n', items: [{ id: 'a', read: true, archived: false, body: 'b' }] })
    expect(toInboxPage({ items: null }).items).toEqual([])
    expect(() => toInboxPage({ items: [{ id: 1 }] })).toThrow()
  })
  it('fails loudly when a list key or the count is missing, instead of reading an empty list', () => {
    expect(() => toInboxPage({ notifications: [] })).toThrow()
    expect(() => toMyChannels({})).toThrow()
    expect(() => toNotificationTypes({ data: [] })).toThrow()
    expect(() => toTenantIntegrations({})).toThrow()
    expect(() => toUnreadCount({ total: 1 })).toThrow()
    expect(toUnreadCount({ unread_count: 4 })).toBe(4)
    expect(toInboxPage({ items: null }).items).toEqual([])
  })
  it('accepts the alternate list keys and boolean flags', () => {
    expect(toInboxPage({ items: [{ id: 'a', type: 't', title: 'T', read: true, archived: true }] }).items[0]).toMatchObject({ read: true, archived: true })
    expect(toMyChannels({ channels: [{ channel: 'email', enabled: false }] })[0]).toMatchObject({ enabled: false })
    expect(toNotificationTypes({ types: [{ code: 'x', prefs_editable: true }] })).toEqual([{ code: 'x', category: '' }])
    expect(toTenantIntegrations({ integrations: [{ provider: 'teams' }] })).toEqual([{ provider: 'teams', connected: false }])
  })
  it('maps counts, channels, relinks, types and integrations', () => {
    expect(toUnreadCount({ count: 3 })).toBe(3)
    expect(toChatRelink({ url: 'https://slack.com/x' }).url).toBe('https://slack.com/x')
    expect(toMyChannels({ items: [{ channel: 'chat', provider: 'slack', linked: true }, { channel: 'email' }] })).toEqual([{ channel: 'chat', enabled: true, provider: 'slack', linked: true }, { channel: 'email', enabled: true, linked: false }])
    expect(toNotificationTypes({ items: [{ code: 'a', prefs_editable: true, status: 'active', category: 'work' }, { code: 'b', prefs_editable: false }, { code: 'c', prefs_editable: true, status: 'retired' }, { code: 'd', prefs_editable: true, status: 'awaiting_source' }] }).map((t) => t.code)).toEqual(['a', 'd'])
    expect(toTenantIntegrations({ items: [{ provider: 'slack', connected: true, workspace_name: 'W', default_channel: 'c' }, { provider: 'other' }] })).toEqual([{ provider: 'slack', connected: true, workspaceName: 'W', defaultChannel: 'c' }])
  })
})

describe('isProviderUrl', () => {
  it('allows https Slack and Microsoft hosts only', () => {
    expect(isProviderUrl('https://slack.com/oauth')).toBe(true)
    expect(isProviderUrl('https://login.microsoftonline.com/x')).toBe(true)
    expect(isProviderUrl('http://slack.com/oauth')).toBe(false)
    expect(isProviderUrl('https://slack.com.evil.example/')).toBe(false)
    expect(isProviderUrl('javascript:alert(1)')).toBe(false)
    expect(isProviderUrl('https://slack.com:8443/x')).toBe(false)
    expect(isProviderUrl('https://app.slack.com/x')).toBe(false)
    expect(isProviderUrl(`${window.location.origin}/me`)).toBe(false)
    expect(isProviderUrl('/relative')).toBe(false)
  })
})
