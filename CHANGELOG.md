# Changelog

All notable changes to this remote are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html) as [VERSIONING.md](VERSIONING.md) applies it to the runtime contract.

- Each Git tag `vX.Y.Z` has a dated `## [X.Y.Z] - YYYY-MM-DD` section; `release.yml` refuses a tag without one.
- `package.json` `version` matches the latest section.
- A pull request that changes `src/`, dependencies, the `Dockerfile`, `nginx/`, `rsbuild.config.ts` or `index.html` adds a line under `[Unreleased]`.

## [Unreleased]

### Fixed (2026-12-18 — danger button contrast)

- **The harness has the Aura tokens again.** The shell's master CSS provides them in production, but `npm run dev:harness` (and so the browser suite) has no shell: primary buttons had no fill and failed contrast. `dev/harness-tokens.css` (dev only, not in the remote build) restores them. *(Previously: tokens were in the removed `src/app/styles/aura.css`.)*
- **The danger buttons meet WCAG AA contrast.** The fallback for `--shell-danger-bg` in `btnDangerSm` and `btnDanger` (`src/presentation/components/styles.ts`) is `#cf2468` (5.1:1 with white text); it was `#f03773` (3.8:1), which failed axe in the browser suite in both themes. The shell's own value still wins when the shell provides one. *(Previously: `#f03773`.)*

### Added (2026-12-21 — logs and traces for every load and write, through the SDK)

- **Every load and write now runs in a trace span and logs its outcome, all through `@bcbp-solutions-fzc-llc/frontend-sdk`.** New `infrastructure/telemetry/signals.ts`: `traced` runs the work in a `me.load` / `me.action` span (SDK `withSpan`; attributes `me.resource` or `me.action` and `me.outcome`), so the `ApiClient` request span is its child and one trace joins the screen's operation to the call; `logOutcome` logs a write that succeeded (`info`), was rejected (`warn`) or failed (`error`), and a failed load (`error`), with only the action or resource, the outcome and the problem's status, error code and trace ID (never a message, stack, URL or identity). The `MeTelemetry` port gains `traced` and `Measurement.finish` takes the error; `presentation/features/tracked.ts` wraps every query, paged query and mutation. *(Previously: only metrics, and logs in four places; no spans.)* Tests: `test/unit/metrics/signals.test.tsx` (log levels and fields, no leaked message or URL, span attributes, the request span is a child, aborted calls). `test/integration/remote-entry.test.tsx` now lists `frontend-sdk/tracing` among the modules the shell shares (the preset already shares it). Policy: `docs/observability/telemetry.md`.

### Fixed (2026-12-21 — review of the notification screens)

- **The notification mappers fail loudly.** A list under none of the expected keys (`items` / `channels` / `types` / `integrations`) or an unread count under none of `count` / `unread_count` / `unread` is a `MappingError`, not an empty inbox. *(Previously: a renamed key read as "nothing there".)* `infrastructure/api/{readers,mappers}.ts` (`listOf`).
- **The Slack/Teams consent URL is never kept.** The redirect now happens inside the mutation (`features/notifications/providerLink.ts`), so the TanStack cache holds nothing to read back; a refused link is a typed `ProviderLinkRefused` shown as a catalogue message. `isProviderUrl` also refuses the page's own origin. *(Previously: the URL was the mutation's result, and same-origin URLs passed.)*
- **A stale error no longer hides a newer one** on the inbox, chat links and integrations: starting an action resets the others' mutations.
- **Default channel has a rule** (`planDefaultChannel`: required, at most 200 characters, no control characters, no change) with both-path tests in `rule-paths.test.ts`. *(Previously: only trimmed.)*
- **Accessibility of the new screens and the list editor.** Results are announced in an always-mounted `role="status"` line; focus moves to the unread count, the provider's row or card, or the next list row instead of falling to the page body; row buttons name their notification or provider (the visible text leads the name, WCAG 2.5.3); loading lines are `role="status"`; the nav wraps; Inbox and Slack/Teams have a heading of their own; the list editor's counter is outside the legend, Add focuses the new row, Remove focuses the next, and Add at the limit is `aria-disabled` with a note. New axe states (inbox, chat links, integrations, disconnect dialog) in `test/unit/a11y/screens.test.tsx` and two screens in `test/browser/harness.spec.ts` (Chromium, contrast, 360 px).
- Housekeeping: `oneOf`'s doc comment restored, `keys.inboxAll()` replaces key slicing.

### Changed (2026-12-21 — telemetry goes through the SDK only)

- **Logs, metrics and traces are emitted through `@bcbp-solutions-fzc-llc/frontend-sdk` only, and a test now enforces it.** `test/unit/sdk/dependency-rules.test.ts` fails on a hand-made beacon, `PerformanceObserver`, `performance.mark`, WebSocket or EventSource, a `traceparent` / `x-request-id` style header literal, a tracer call, or SDK logging, tracing or metrics imported in `domain/` or `application/`. A refused Slack/Teams link is now logged through `getLogger` (never the URL). New `docs/observability/telemetry.md` states the policy and where each signal lives. *(Previously: only metrics, `console` and OpenTelemetry imports were checked.)* File: `src/infrastructure/federation/navigation.ts`.

### Changed (2026-12-21 — Constitution assessment brought up to date)

- **ADR 0007 and `structure.test.ts` now record `app/configuration` as absent on purpose.** The Constitution requires it; it was missing from both, so the folder test could not notice. Runtime configuration lives in `infrastructure/configuration` and is composed in `app/providers`. Test: `test/unit/architecture/structure.test.ts`.

- **`docs/architecture/constitution-assessment.md` and `ARCHITECTURE.md` now say five ports** (the Notification port was added) and that the look comes from web-shell's master CSS. Compliance re-checked for the notification work: no React or browser API in `domain/` or `application/`, no `fetch` outside the signature PUT, every string a catalogue key, no identity sent, `arch-lint` clean. Docs only; no code change.

### Changed (2026-12-21 — use the SDK's origin check)

- **The chat-provider URL check is the SDK's `isAllowedOrigin`, not a local parser.** `infrastructure/federation/navigation.ts` now passes an exact-origin list (`https://slack.com`, `https://login.microsoftonline.com`, `https://login.microsoft.com`) to `isAllowedOrigin`. *(Previously: a host-suffix pattern match, so any `*.slack.com` or `*.microsoft.com` host passed; now only those exact origins, or the page's own, do.)* The one remaining `location.assign` stays, because the SDK's `navigate()` and `isSafeRedirect()` are same-origin only. Test: `test/unit/pages/notification-service.test.tsx`.

### Changed (2026-12-21 — G4 AI preferences per LLM spec v0.6.1)

- **G4 no longer enforces per-item lengths on templates and context snippets.** The User Profile Swagger (sha `5cede23…`, unchanged) sets only the counts (20 and 10), so the v0.2 limits of 500 and 1,000 characters are dropped: no `template-too-long` / `snippet-too-long` rule or messages, and `ListEditor` takes `maxLength` as optional (no per-row counter when absent). A `422` on `preferred_model` (`UNKNOWN_MODEL`) or `writing_tone` now shows as a message on that field. *(Previously: a template over 500 or a snippet over 1,000 characters was refused client-side.)* Files: `domain/rules/me-rules.ts`, `presentation/pages/AiPreferencesPage.tsx`, `presentation/components/ListEditor.tsx`, `locales/en/ai.json`, `docs/lld/mfe-me-lld.md` (§6.3, §7.6, #24). Tests: `rule-paths.test.ts`, `ai-notifications.test.tsx`, the Swagger tripwire in `test/contract/pin.test.ts`. Unchanged and already matching the spec: the "Used when available" hint, the model list from config (`MeOptions.allowedModels`, the seam for IAM-FE-Q11), the 409 conflict dialog with `expected_version`.

### Changed (2026-12-18 — shell master CSS)

- **Tokens and component classes come from web-shell's master CSS, and the look is shared across the remote.** `src/app/styles/aura.css`, `daisyAuraBridge.css` and the daisyUI plugin are removed, and the Tailwind config matches the other apps. Cards share the All tenders shadow, and button colours come from shell variables. Files: `src/app/styles/index.css`, `tailwind.config.js`, `src/presentation/components/{styles.ts,ListEditor.tsx,identity/AvailabilityDot.tsx}`, `src/presentation/pages/profile/SignatureCard.tsx`. *(Previously: this remote carried its own Aura token and daisyUI bridge files.)* Covered by the existing browser and unit tests; no new test.

### Added (2026-12-17 — notification service integration)

- **Notifications inbox, chat links and Slack/Teams connections** (gaps GAP 3 and GAP 8 of the web-shell integration note). New `NotificationPort` and adapter over `/v1/notifications`, `/v1/me/channels`, `/v1/me/chat-links/:provider/*`, `/v1/notification-types` and `/v1/tenant/integrations/*`; pages under `/me/notifications/inbox` and `/me/notifications/integrations`; a chat-apps card on the preferences page. G5 now lists the service's preference-editable types, with `me.notifications.eventTypes` as the fallback. Provider URLs are followed only if https on Slack or Microsoft hosts. **Wire shapes are inferred and not yet pinned to the notification service's Swagger**; tenant notification settings (`/tenant/notification-settings`) are not built.
- **Gateway routes for notification-api callbacks** in `dev/envoy/envoy.yaml` (Envoy image, as `docker-compose.yml`): `/integrations/*`, `/hooks/slack/events` and `/hooks/teams/messages` go to a `notification_api` cluster with no JWT requirement (identity is proven by the handler); `/internal/*` is a 404 at the edge. The platform gateway's own config must carry the same exemptions.
- **Mock data for the notification service** in `npm run dev:harness` and `dev:mock-iam`: `dev/mock-iam/core.ts` answers the new routes (inbox, unread count, read/read-all/archive, channels, chat links, notification types, tenant integrations); `dev/harness.tsx` seeds five notifications, a linked Teams chat, six editable types and Teams connected for the workspace. The seed is harness-only, so tests are unaffected. The harness event-type flag now uses real catalogue codes.
- **`meBase` moved to `src/shared/routing.ts`** (re-exported from `MeLayout.tsx`) so the notifications nav in `presentation/` can use it without importing `app/`. *(Previously: defined in `MeLayout.tsx`.)* Files: `pages/notifications/{InboxPage,IntegrationsPage,ChatLinksCard,NotificationsNav}.tsx`, `infrastructure/api/notification.ts`. Tests: `test/unit/pages/notification-service.test.tsx`, `test/unit/infrastructure/notification-adapter.test.ts`; the SDK-rule test exempts only `navigation.ts` for the provider redirect.

### Changed (2026-12-18 — documentation)

- LLD (revision 0.3; §7.6, §7.7, §15 #6 and new #22–#24), implementation notes, `ARCHITECTURE.md`, README, `VERSIONING.md`, the refactoring plan and `.claude/` (`CLAUDE.md`, `operations.md`) follow the alpha.12 move, the tolerant readers, kept notification channels, the G4 hint and the accessibility fixes.

### Fixed (2026-12-18 — review findings)

- **Reads no longer fail on a value the Swagger leaves free.** A user `source` or `status`, a member `status` (such as `left`), and a delegation `scope` or `status` (such as `cancelled`) outside the known lists read as local, active or disabled, not active, other and ended, instead of blanking the page.
- **Saving notification preferences keeps channels the remote does not know** (they are not shown, but are sent back), and refuses more than 50 rows, as the Swagger does.
- **Accessibility:** a solid focus ring on fields; the Extend, Reassign, Cancel and Remove buttons name their row; the member picker is labelled by its visible text, links its error and announces the filtered count; loading text is announced; "Copy details" announces "Copied"; an over-limit row says so; Escape closes only the top dialog.
- Dependency audit fixes (`cross-spawn`, `minimatch`).
- Open with IAM: the codes `INVALID_OOO_WINDOW`, `OOO_WINDOW_CONFLICT` and `UNKNOWN_MODEL` are not in the Swagger; confirm them.

### Changed (2026-12-18 — dependencies)

- Platform packages (`frontend-sdk`, `webpack-preset`, `eslint-plugin`) move to `1.0.0-alpha.12`, the web-shell's version; the SDK peer range follows. All other dependencies move to their latest releases, including `@testing-library/jest-dom` 8 and TypeScript native 7.1.

### Changed (2026-12-18 — G4 model hint)

- G4 AI preferences: a hint under the model picker says the preferred model is used when available and the workspace's plan and region decide the final one (`ai.modelHint`). The per-item template and snippet limits stay stricter than the Swagger, with the reason noted next to `LIMITS`.

### Added (2026-12-15 — OWASP Dependency-Check)

- **OWASP Dependency-Check.** New `Validate / Dependencies` workflow (`validate-dependencies.yml`, `.github/scripts/dependency-check.sh`), as in mfe-workflow-designer: Dependency-Check 12.1.3 (pinned, SHA-256 checked) scans `package-lock.json` production dependencies and blocks at CVSS 7 or higher. Runs in CI and release, gates the push and the release build, and shows in the PR summary. Needs the `NVD_API_KEY` secret. Suppressions only in `config/dependency-check-suppressions.xml` with reason, owner and expiry.
- **Trivy dependency scan.** CI and release scan `package-lock.json` (production dependencies) with Trivy, since the nginx image scan cannot see the bundled npm packages. Same gate and `.trivyignore` as the image scan; results go to the Security tab under `trivy-deps` (CI) and `release-trivy-deps` (release). The CI image results now upload under `trivy-image`.

### Changed (2026-11-28 — input fields)

- Input, select and textarea fields have no background fill, and their placeholder text is lighter.

### Changed (2026-11-27 — cards as in the product reference)

- **Card headers as in mfe-admin's audit log:** `cardHeader` and `cardTitle` in `src/presentation/components/styles.ts` (a transparent header with a faint rule under it, `px-5 py-4`, the title bold at `text-base`); My account's cards (Profile, My access, Availability, Signature, AI preferences, the two Security cards, and the Notifications tables, whose old `<caption>` is kept for screen readers) use them, with the card's body in its own `p-5` block under the header. *(Previously: a `text-lg` title inside the card's padding, no rule.)*
- **Inter only:** `font-sans` in `tailwind.config.js` is `Inter Variable` then the system fonts, and `@fontsource-variable/geist` is removed (`package.json`, `package-lock.json`, the import in `main.tsx`), as in web-shell, so the remote draws in the same typeface standalone and inside the shell.
- **Cards have no border and the reference's soft shadow:** `card` in `src/presentation/components/styles.ts` is `rounded-[18px] border border-white/70 bg-aura-surface shadow-dash` (the reference's faint white edge) (it was `rounded-xl` with a `border-aura-border` border), and `shadow-dash` in `tailwind.config.js` is `0 10px 30px rgba(30,27,75,.06), 0 2px 6px rgba(30,27,75,.04)`. The same change as mfe-admin's, so the two remotes' cards match. The notices (`.notice`, e.g. "We couldn't load your availability") are cards too: the reference's shadow, 18px corners and white edge in place of the grey border, and they keep their coloured edge.

### Added (2026-11-26)

- Scaffold from `mfe-admin` (LLD §1.1 step 1): container `me` exposing `./App`, dev port 5007, the six routes (`/me`, `availability`, `delegations`, `ai`, `notifications`, `security`) as placeholders, standalone page, layer rules, image, CI.
- Plumbing (LLD §1.1 step 2): query keys, problem map, `iam_me_*` metrics, tracked queries and mutations, shared dialogs and editors, the message catalogue.
- Domain (step 3): entities, value objects (`Instant`, `IanaTimeZone`, `LocaleTag`, `E164Phone`), `me-rules.ts`, the four repository ports, the application ports and one use case per operation plus `UploadSignatureUseCase`. See `docs/lld/implementation-notes.md` for where the Swagger changed the design.
- Adapters (step 4): User Profile, Delegation and Org & Membership (read only) on the SDK client, the presigned-PUT storage adapter (the one `fetch`), `MeOptions` from runtime flags, the browser tools (canvas PNG re-encode, SHA-256, idempotency keys), the three Swagger files vendored and pinned (`contracts:check`, `contracts:pin`), and contract tests with tripwires for the known gaps.
- Screens (step 5): G1 profile (federated override and revert, credentials, My access, signature upload with a cropper and removal), G2 availability, G3 delegations (create, extend, reassign, cancel), G4 AI preferences, G5 notification preferences, G6 security links, and the section tabs in `MeLayout`.
- Hardening (step 6): a fake IAM and storage at the network held to the Swagger, the LLD §14 end-to-end flows, the built-remote integration test, the browser suite (Chromium: CSP, contrast in both themes, routes, 360 px), the image smoke suite, `ARCHITECTURE.md`, ADRs 0001–0006, the constitution assessment and the load-failure runbook. Fixes found on the way: the section tabs from a nested page, an untouched end date in a reassignment, and message and tab colours that failed WCAG AA.
- Dev tooling: `dev/harness.tsx` and the mock IAM (`dev:harness`, `dev:mock-iam`), the harness browser spec, `.claude/` guidance and hooks. Primary buttons darken on hover instead of fading (AA contrast).
