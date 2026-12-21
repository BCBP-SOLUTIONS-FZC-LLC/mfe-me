# Logs, metrics and traces: the SDK only

Everything this remote emits goes through `@bcbp-solutions-fzc-llc/frontend-sdk` (platform-reactcommon). It has no telemetry transport, exporter or header of its own. web-shell starts and exports (`initializeLogging`, `initializeMetrics`, `initializeTracing`, Core Web Vitals, global error handlers); this remote only records.

| Signal | How it is emitted | Where | Enforced by |
|---|---|---|---|
| Metrics | `getServiceMeter` (`iam_me_*`, Tier 3), through the `MeTelemetry` port | `src/infrastructure/telemetry/metrics.ts` only | `dependency-rules.test.ts`, `metrics.test.tsx`, dependency-cruiser (no OpenTelemetry, prom-client, web-vitals) |
| Logs | `getLogger({ mfe })`, structured fields, no `console` | infrastructure and feature hooks (`metrics.ts`, `navigation.ts`, `useAiPreferences.ts`, `standalone.ts`) | `dependency-rules.test.ts` (no `console`; none in `domain/` or `application/`) |
| Traces and correlation | The SDK's `ApiClient` adds the trace headers and request ID to every `/api` call, and `useRouteTemplate` names the page. This remote sets no `traceparent`, `x-request-id` or span of its own | every adapter goes through `useApiClient()` | `dependency-rules.test.ts` (no trace header literals, no `getTracer` / `withSpan`) |
| Errors | `MFEErrorBoundary` per routed page; the shell installs the global handlers | `app/layouts/MeLayout.tsx` | `layers.test.ts` |
| Page and web vitals | web-shell's `startWebVitals()` | not here | `dependency-rules.test.ts` |

What is not logged, on purpose: the signature upload URL and the Slack/Teams consent URLs (bearer-like), tokens, a server's problem `detail`, identity in a field. A refused provider link logs that it was refused, never which URL.

The one request that does not go through `ApiClient` is the presigned storage PUT (ADR 0006); it is cross-origin and carries no trace header by design. Its failures are counted by stage (`iam_me_signature_upload_failures_total`) through the SDK meter; they are not logged.

To add a span for a multi-step flow, put it in `infrastructure/` with the SDK's `withSpan`, behind a port, and update the "no `withSpan`" test and this page in the same change.
