# Logs, metrics and traces: the SDK only

Everything this remote emits goes through `@bcbp-solutions-fzc-llc/frontend-sdk` (platform-reactcommon). It has no telemetry transport, exporter or header of its own. web-shell starts and exports (`initializeLogging`, `initializeMetrics`, `initializeTracing`, Core Web Vitals, global error handlers); this remote only records.

| Signal | How it is emitted | Where | Enforced by |
|---|---|---|---|
| Metrics | `getServiceMeter` (`iam_me_*`, Tier 3), through the `MeTelemetry` port | `src/infrastructure/telemetry/metrics.ts` only | `dependency-rules.test.ts`, `metrics.test.tsx`, dependency-cruiser (no OpenTelemetry, prom-client, web-vitals) |
| Logs | `getLogger({ mfe })`, structured fixed fields, no `console`. Every finished write is logged (`info` succeeded, `warn` rejected, `error` fault) and every failed load (`error`), by `logOutcome` in `infrastructure/telemetry/signals.ts`; plus a refused provider link, a stale model list, unavailable metrics and runtime config | `signals.ts`, `metrics.ts`, `navigation.ts`, `useAiPreferences.ts`, `standalone.ts` | `dependency-rules.test.ts` (no `console`; none in `domain/` or `application/`), `signals.test.tsx` |
| Traces and correlation | Every load and write runs in a `me.load` or `me.action` span (`traced` in `signals.ts`, SDK `withSpan`) with the resource or action and the outcome, so the `ApiClient`'s request span is its child: one trace joins the screen's operation to the call. The `ApiClient` adds the trace headers and request ID; `useRouteTemplate` names the page. This remote sets no `traceparent`, `x-request-id` or other span of its own | `tracked.ts` calls the `MeTelemetry.traced` port; every adapter goes through `useApiClient()` | `dependency-rules.test.ts` (no trace header literals; `withSpan` only in `signals.ts`), `signals.test.tsx` (span attributes, the parent link, aborted calls), `remote-entry.test.tsx` (`/tracing` is a shell-shared module) |
| Errors | `MFEErrorBoundary` per routed page; the shell installs the global handlers | `app/layouts/MeLayout.tsx` | `layers.test.ts` |
| Page and web vitals | web-shell's `startWebVitals()` | not here | `dependency-rules.test.ts` |

Log fields are fixed and safe: the action or resource, the outcome, and for a service problem its status, error code and trace ID (`safeFields`). The SDK drops `info` and non-essential `warn` records without telemetry consent; `error` always goes. The span name has no variable part (the resource or action is an attribute), so span cardinality is bounded by the closed sets in `me-events.ts`.

What is not logged, on purpose: the signature upload URL and the Slack/Teams consent URLs (bearer-like), tokens, an error's message or stack and a server's problem `detail` (both can echo input), identity in a field. A refused provider link logs that it was refused, never which URL.

The one request that does not go through `ApiClient` is the presigned storage PUT (ADR 0006); it is cross-origin and carries no trace header by design. Its failures are counted by stage (`iam_me_signature_upload_failures_total`) through the SDK meter; they are not logged.

To add a span for a multi-step flow, put it in `infrastructure/telemetry/signals.ts` with the SDK's `withSpan`, behind the `MeTelemetry` port, and update this page in the same change.
