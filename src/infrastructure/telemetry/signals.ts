// Logs and traces for this remote's loads and writes, through the SDK only (getLogger, withSpan). The metrics
// are in metrics.ts. Nothing here knows a transport: web-shell starts the exporters, and before that (or in a
// standalone page) logs go to the console through the SDK logger and spans are no-ops.
//
// What is logged is a fixed, safe set of fields: the action or resource, the outcome, and for a service problem
// its status, error code and trace ID. Never an error's message or stack (a service's `detail` can echo input),
// a URL (the signature upload and chat-link URLs are bearer-like), identity, or a body.
import { getLogger } from '@bcbp-solutions-fzc-llc/frontend-sdk/logging'
import { isProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import { withSpan } from '@bcbp-solutions-fzc-llc/frontend-sdk/tracing'
import { APP_ID } from '../../shared/constants/app'
import { outcomeOf } from '../api/problem'

export type SignalKind = 'load' | 'action'

const log = () => getLogger({ mfe: APP_ID })

/** The fields of a failure that are safe to log. */
export function safeFields(error: unknown): Record<string, string | number> {
  if (isProblemError(error)) {
    return { status: error.status, ...(error.errorCode ? { error_code: error.errorCode } : {}), ...(error.traceId ? { problem_trace_id: error.traceId } : {}) }
  }
  return { error_type: error instanceof Error ? error.name : typeof error }
}

/**
 * One finished load or write. A write that succeeded is an `info` (a user action, low volume); a rejection
 * (`failure`: a rule or a 4xx) is a `warn`; a fault (`error`) is an `error`. A successful load is not logged.
 */
export function logOutcome(kind: SignalKind, name: string, outcome: 'success' | 'failure' | 'error', error?: unknown): void {
  const attrs = { [kind === 'load' ? 'resource' : 'action']: name, outcome }
  if (outcome === 'success') {
    if (kind === 'action') log().info('me action succeeded', attrs)
    return
  }
  const fields = { ...attrs, ...safeFields(error) }
  if (outcome === 'failure') log().warn(`me ${kind} rejected`, fields)
  else log().error(`me ${kind} failed`, fields)
}

/**
 * Runs `work` in a span: `me.load` or `me.action`, with the resource or action and the outcome as attributes.
 * The span is active while `work` starts, so the ApiClient's request span is its child and one trace joins the
 * screen's operation to the call. A thrown error is recorded on the span by the SDK and rethrown.
 */
export function traced<T>(kind: SignalKind, name: string, work: () => Promise<T>): Promise<T> {
  return withSpan(`me.${kind}`, async (span) => {
    span.setAttribute(kind === 'load' ? 'me.resource' : 'me.action', name)
    try {
      const result = await work()
      span.setAttribute('me.outcome', 'success')
      return result
    } catch (error) {
      span.setAttribute('me.outcome', outcomeOf(error) ?? 'aborted')
      throw error
    }
  })
}
