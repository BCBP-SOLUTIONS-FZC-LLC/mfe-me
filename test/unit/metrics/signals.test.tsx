// Logs and traces of loads and writes, through the SDK's test platform (it records what the collector would get).
import { createApiClient } from '@bcbp-solutions-fzc-llc/frontend-sdk/http'
import { loadManifest } from '@bcbp-solutions-fzc-llc/frontend-sdk/mfe'
import { describe, expect, it, rs } from '@rstest/core'
import { metricsTelemetry, resetMetricsWarning } from '../../../src/infrastructure/telemetry/metrics'
import { logOutcome, safeFields, traced } from '../../../src/infrastructure/telemetry/signals'
import { APP_ID } from '../../../src/shared/constants/app'
import { problem } from '../../fixtures/fakeIam'
import { startPlatform } from '../../fixtures/platform'
import { createUserProfileAdapter } from '../../../src/infrastructure/api/userProfile'
import { mockApi } from '@bcbp-solutions-fzc-llc/frontend-sdk/testing'

/** The SDK exports logs and spans asynchronously; wait for them to land in the platform's arrays. */
const settle = () => new Promise((r) => setTimeout(r, 50))

async function inShell() {
  const platform = startPlatform()
  resetMetricsWarning()
  rs.stubGlobal('fetch', async () => Response.json({ [APP_ID]: { entry: '/remotes/me/0.1.0/remoteEntry.js', version: '0.1.0', ownerDomain: 'iam' } }))
  await loadManifest()
  rs.unstubAllGlobals()
  return platform
}

describe('safeFields', () => {
  it('keeps a problem to its status, code and trace, never its message', () => {
    const fields = safeFields(problem(422, 'UNKNOWN_MODEL', { detail: 'secret input echoed back' }))
    expect(fields).toEqual({ status: 422, error_code: 'UNKNOWN_MODEL', problem_trace_id: 'trace-1' })
    expect(JSON.stringify(fields)).not.toContain('secret')
  })
  it('keeps any other error to its type only', () => {
    expect(safeFields(new TypeError('https://bucket.example/upload?sig=abc'))).toEqual({ error_type: 'TypeError' })
    expect(safeFields('boom')).toEqual({ error_type: 'string' })
  })
})

describe('logs', () => {
  it('logs a write that succeeded at info, a rejection at warn and a fault at error, with fixed fields', async () => {
    const { logs } = await inShell()
    metricsTelemetry.actionStarted('set_availability').finish('success')
    metricsTelemetry.actionStarted('create_delegation').finish('failure', problem(422, 'SELF_DELEGATION'))
    metricsTelemetry.actionStarted('update_profile').finish('error', new Error('https://secret.example/x'))
    await settle()
    const mine = logs.filter((l) => l.body.startsWith('me '))
    expect(mine.map((l) => [l.level, l.body])).toEqual([
      ['info', 'me action succeeded'],
      ['warn', 'me action rejected'],
      ['error', 'me action failed'],
    ])
    expect(mine[1]!.attributes).toMatchObject({ action: 'create_delegation', outcome: 'failure', status: 422, error_code: 'SELF_DELEGATION' })
    expect(JSON.stringify(mine)).not.toContain('secret.example')
  })

  it('does not log a load that succeeded, and logs one that failed', async () => {
    const { logs } = await inShell()
    metricsTelemetry.loadStarted('profile').finish('success')
    metricsTelemetry.loadStarted('delegations').finish('error', problem(503, 'UPSTREAM'))
    await settle()
    expect(logs.filter((l) => l.body.startsWith('me load')).map((l) => l.body)).toEqual(['me load failed'])
  })

  it('logOutcome never throws without a logger identity (standalone)', () => {
    startPlatform()
    expect(() => logOutcome('action', 'update_profile', 'error', new Error('x'))).not.toThrow()
  })
})

describe('traces', () => {
  it('runs the work in a me.load span with the resource and outcome, and returns its result', async () => {
    const { spans } = await inShell()
    await expect(traced('load', 'profile', async () => 42)).resolves.toBe(42)
    await settle()
    expect(spans.find((s) => s.name === 'me.load')).toMatchObject({ attributes: { 'me.resource': 'profile', 'me.outcome': 'success' } })
  })

  it('records a failed write on its span and rethrows the same error', async () => {
    const { spans } = await inShell()
    const error = problem(409, 'VERSION_CONFLICT')
    await expect(traced('action', 'update_profile', async () => Promise.reject(error))).rejects.toBe(error)
    await settle()
    expect(spans.find((s) => s.name === 'me.action')).toMatchObject({ status: 'error', attributes: { 'me.action': 'update_profile', 'me.outcome': 'failure' } })
  })

  it('marks an aborted call as aborted, not failed', async () => {
    const { spans } = await inShell()
    await expect(traced('load', 'members', async () => Promise.reject(new DOMException('x', 'AbortError')))).rejects.toThrow()
    await settle()
    expect(spans.find((s) => s.name === 'me.load')?.attributes['me.outcome']).toBe('aborted')
  })

  it('makes the API call a child of the operation span, so one trace joins the screen to the request', async () => {
    const { spans } = await inShell()
    mockApi({ 'GET /v1/users/:id/availability': Response.json({ user_id: 'u1', status: 'available', record_version: 1 }) })
    const adapter = createUserProfileAdapter({ client: createApiClient({ scope: APP_ID } as never), tenantId: () => 't' })
    await traced('load', 'availability', () => adapter.getAvailability('u1'))
    await settle()
    const op = spans.find((x) => x.name === 'me.load')
    const request = spans.find((x) => x.parentSpanId === op?.spanId)
    expect(op).toBeDefined()
    expect(request, JSON.stringify(spans.map((x) => [x.name, x.parentSpanId]))).toBeDefined()
    expect(request?.traceId).toBe(op?.traceId)
  })

  it('is exposed on the telemetry port', async () => {
    await inShell()
    await expect(metricsTelemetry.traced('action', 'save_ai_preferences', async () => 'ok')).resolves.toBe('ok')
  })
})
