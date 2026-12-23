# SHUNNO — Development Progress

## Completed

### Foundation and stabilization

- API and web frontend foundations set up as standalone npm packages in `api/` and `web/`.
- API typecheck issue in `subject.routes.ts` fixed; question route renamed to plural `question.routes.ts`; API/web typecheck, lint, tests, and production builds pass.
- Environment examples cleaned to placeholders only; removed the exposed `JWT_SECRET` value from `web/.env.example` (rotate the affected credential externally; see `docs/security.md`). API env validation added with Zod.
- Documented and standardized database naming to `DB_NAME=shunno` in examples.
- Renamed language storage key to `shunno-language` with one-time migration from the legacy `neerav-language` key.
- Public navigation and hero CTAs now point only to implemented routes; stale duplicate shared header removed.
- `robots.ts` disallows `/admin`, `/dashboard`, `/api/`, `/login`, `/register`; sitemap lists home, `/question-bank`, and `/examinations`; private layouts/session page set `noindex`.
- Sign-out toast copy localized through `Navigation.toast.*` message catalogs.

### API foundation (`api/`)

- Implemented structured request logging, request IDs (`X-Request-Id`), Helmet security headers, allowlisted CORS, JSON limit (100kb default, 512kb on dashboard paths), consistent `{ error: { code, message, requestId, details? } }` envelopes, and 404 handling.
- Added liveness (`GET /health`) and readiness (`GET /health/ready`, MongoDB ping with timeout) endpoints.
- Versioned public read endpoints under `/api/v1/classes`, `/api/v1/subjects`, `/api/v1/chapters`, `/api/v1/questions`, and `/api/v1/questions/:id`.
- Added Zod input validation (strict query params and bodies, ObjectId checks, search length limits, regex escaping), pagination envelopes, and public DTO mappers.
- Question listing/detail returns only `active`/`published` questions and excludes `correctAnswer`/`explanation` via MongoDB projection and DTO allowlist.
- Added cached MongoDB connection with safe `503 DATABASE_NOT_CONFIGURED` behavior, graceful shutdown in `server.ts`, and academic index definitions + `npm run indexes`.

### Dashboard RBAC and persistence

- Added `api/src/middlewares/internal-auth.ts`: `requireInternalAuth` validates `Authorization: Bearer <API_INTERNAL_TOKEN>` in constant time, requires `X-User-Id` and role (`admin`/`student`), and exposes `getRequestAuth`; `requireRole` enforces per-route roles. Missing API token config returns `503 AUTH_NOT_CONFIGURED`; missing/invalid auth returns `401`; role mismatch returns `403`.
- Added `GET/PUT /api/v1/admin/dashboard` and `GET/PUT /api/v1/student/dashboard` in `api/src/modules/dashboard/` storing per-user workspace snapshots (`{ state }`) in `admin_dashboards` / `student_dashboards` with strict role-specific Zod schemas and `updatedAt`/`createdAt`.
- Added `web/src/app/api/backend/[...path]/route.ts`: same-origin BFF that verifies Better Auth session and role, allowlists only two-segment `(admin|student)/[a-z0-9-]+` paths, enforces a 600,000-byte body cap, forwards the shared internal token plus `X-User-*` headers, proxies with `no-store`, and returns structured errors (`401`, `403`, `404`, `413`, `502`, etc.).
- Added `web/src/lib/auth-guard.ts`, `web/src/lib/roles.ts`, and `web/src/lib/dashboard-api.ts`; login/register redirect based on role using `getDashboardRoute`.
- Added role guards in `web/src/app/admin/layout.tsx` and `web/src/app/dashboard/layout.tsx` inside `Suspense` (redirect unauthenticated users to `/login`, wrong-role users to the counterpart dashboard).
- Replaced localStorage persistence in `web/src/lib/admin/store.tsx` and `web/src/lib/student/store.tsx` with API-backed hydration, seed/save on missing state, debounced PUTs (350ms), and loading/error/retry through `web/src/components/shared/workspace-gate.tsx`.
- Updated EN/BN admin and student message catalogs from browser-preview wording to account-backed workspace wording.
- Added `API_INTERNAL_TOKEN` placeholders/docs to `api/.env.example` and `web/.env.example`; local `.env` files were configured with matching random tokens out-of-band (never tracked/printed).

### Instant examinations (API + web)

- Added public server-authoritative instant exam API in `api/src/modules/examinations/`:
  - `GET /api/v1/exams/instant/options` — published, answerable subjects/chapters with question counts.
  - `POST /api/v1/exams/instant` — validates strict scope (`subject` or `chapters`), `questionCount` 1–50, optional `durationMinutes` 1–300 defaulting to `questionCount` (1 minute per question); shuffles selected public questions; stores a separate server-side answer key; returns `201` or `400 INSUFFICIENT_QUESTIONS` with available/requested details.
  - `GET /api/v1/exams/instant/:id` — returns active session without answer keys, or submitted session with result.
  - `POST /api/v1/exams/instant/:id/submit` — validates answers, scores exact-set per question, returns review with `correctIndexes`, `correct`, `marksAwarded`, and optional `explanation`; idempotent repeated submission; rejects beyond `expiresAt + 30s` with `410 EXAM_EXPIRED`.
- Added `web/src/components/examinations/examination-builder.tsx` at `/examinations` with subject/chapter tabs, chapter search, available counts, quick question counts, default duration reset, summary, and loading/error/retry states.
- Added `web/src/components/examinations/exam-runner.tsx` at `/examinations/[sessionId]` with server-synced timer, auto-submit at zero, locked options, radio/checkbox cards in two columns from `md`, confirmation dialog with unanswered warning, sticky submit bar, result stats, and two-column review cards with correct/selected markers and explanations.
- Extended `web/src/lib/api/client.ts` and `types.ts` for instant exam options/create/fetch/submit.

### Home, footer, navigation and copy

- Added `web/src/components/home/home-sections.tsx`: feature cards, three-step "How it works", and CTA panel.
- Added `web/src/components/layout/site-footer.tsx` and wired it into `web/src/app/(site)/layout.tsx`; site header wrapped in `Suspense` for `cacheComponents`.
- Updated `web/src/config/hero.ts` primary CTA to `/examinations`; updated navigation (`web/src/config/navigation.ts`, mobile nav) to include Examinations and role-aware dashboard links.
- Updated base `web/src/messages/en.json` and `bn.json` with Home, Examinations, Footer, and navigation copy; added new `/examinations` route metadata/sitemap entry.
- Fixed Next `cacheComponents` prerender blockers (client `new Date()` in footer, `usePathname`/params outside `Suspense`) and React lint rule violations (`setState` synchronously in effects) before final build.

### Verification (2026-12-23)

- **API:** `npm run typecheck`, `npm test` (32 passed across app/question/dashboard/instant-exam suites), and `npm run build` all pass.
- **Web:** `npm run typecheck`, `npm run lint`, and `npm run build` all pass (`next build` with Cache Components/Partial Prefetching).
- **Runtime smoke against local MongoDB + running dev servers:** 28/28 checks passed, covering `/health/ready`, root status, public question redaction, instant exam options/create/fetch/submit/idempotency/invalid id, active-session redaction, default 1 minute/question duration, dashboard API auth failures (`401`), role mismatches (`403`), admin/student success (`200`), BFF unauthenticated `401` and unknown-path `404`, `/admin` and `/dashboard/student` unauthenticated redirect signals to `/login`, home rendering all new sections/footer, `/examinations` builder render, `/question-bank`, sitemap (home/question-bank/examinations), and robots rules.
- Signed-in browser flows for admin/student dashboards were not manually exercised in this cycle; their session/BFF role boundary is covered by unit tests plus the direct API/BFF smoke with synthetic user headers, and unauthenticated route guards were smoke-verified. Better Auth email/password/Google login flows were not re-verified end to end in this cycle.
- CI automation, staging environment verification, and CI security scans remain pending.

## Pending / in progress

- End-to-end browser verification of signed-in admin/student dashboard workspace load/save/error/retry flows and role redirects.
- Expanding workspace schema validation beyond top-level keys/arrays (array items are currently opaque) and adding optional indexes/cleanup for workspace/exam collections.
- Production admin/student domain APIs and workflows to replace sample workspace data.
- Exam-session TTL/cleanup policy, optional account ownership/result history, and signed-in exam attempts.
- Full public-site localization review (auth forms remain English-only).

## Not started

- API write endpoints for admin-managed academics, questions, admin-authored exams, materials, students, announcements, team, and settings; audit logging for sensitive actions.
- Question authoring/review/publishing/versioning workflow and question reporting.
- Public Practice Tests, Study Materials, and their production APIs; persisted practice sessions, bookmarks/history, rankings, and study-material storage.
- Password reset, email verification, profile/account management, and account lifecycle controls.
- Rate limiting for anonymous instant exams/BFF, monitoring/backup/restore runbooks, CI pipeline, and pnpm workspace evaluation.
