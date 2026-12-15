# Tests

Four suites. None needs Docker except the image smoke test.

| Suite | Command | What it proves |
|---|---|---|
| Rstest (happy-dom): `test/unit`, `test/e2e`, `test/contract`, `test/integration` | `npm test`, `npm run test:ci` (coverage gate); one folder: `test:unit`, `test:e2e`, `test:contract`, `test:integration` | Domain rules, adapters and mappers against the pinned Swagger, architecture rules, i18n, metrics against [docs/observability/metrics.md](../docs/observability/metrics.md), per-screen accessibility, and the G1–G6 journeys against a fake IAM |
| Playwright: `test/browser` | `npm run test:browser` | The real build in Chromium under the image's CSP: the standalone page, the dev harness screens with data, colour contrast in both themes, 360 px, and axe-core on each screen |
| Built remote: `test/integration` | `npm run test:integration` | A real Rsbuild build of the `remote` environment: `remoteEntry.js` defines `__platform_mfe_me`, takes React and the SDK from a share scope the way the shell hands them over, and `./App` renders |
| Image smoke: `test/smoke` | `SMOKE_BASE_URL=http://127.0.0.1:18080 npm run test:smoke` (CI: `.github/scripts/smoke-tests.sh`) | The served remote: document, SPA rule, container, cache and CORS per location, runtime config, security headers. Needs a running image or deployment; not part of `npm test`. See [smoke/README.md](smoke/README.md) |

## Layout

| Path | Holds |
|---|---|
| `test/fixtures/fakeIam.ts`, `fakeIamServer.ts` | A fake IAM (handler with flags); the browser harness and `dev:mock-iam` answer with the same handler |
| `test/fixtures/platform.ts` | A signed-in test platform and tenant for screens |
| `test/contract/` | Adapter and error contract tests; `swagger/` is the pinned spec (`npm run contracts:pin`, `contracts:check`) |
| `test/e2e/me-flows.test.tsx` | Screen journeys G1–G6 |
| `test/integration/remote-entry.test.tsx`, `test/fixtures/remote-build.ts` | The module-federation contract, against a temporary build |
| `test/smoke/` | `deployment.test.ts`, `env.ts` and a README; run by `rstest.smoke.config.ts` |
| `test/unit/` | a11y, app, application, architecture, components, domain, infrastructure, metrics and the rest |
| `test/browser/` | `me.spec.ts`, `harness.spec.ts`, the axe helper (runs through `page.evaluate`, since the CSP blocks script injection) and `support.ts` (applies the image's CSP from `nginx/document-headers.conf` and records CSP violations, page errors and failed requests) |

## Gates

CI runs coverage with a 95% overall floor and 90% per `src/domain` file, the bundle budget and the browser suite.

Real-service behaviour (the live IAM, the signature bucket, the path through web-shell) is not covered by either suite.
