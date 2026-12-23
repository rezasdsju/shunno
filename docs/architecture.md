# SHUNNO — Architecture

**Status:** The API and web app implement public API-backed Question Bank and server-scored Instant Examinations, the complete home page with shared footer, Better Auth, and role-protected Admin/Student dashboards. Dashboard workspace snapshots persist per user through the same-origin web BFF to Express/MongoDB; their domain content remains sample workspace data. Server-side internal auth/RBAC protects dashboard APIs only; remaining product-domain workflows and public Practice/Study Materials features are pending.

## Technology stack

| Area | Technology | Current state |
| --- | --- | --- |
| Web application | Next.js 16 (App Router), TypeScript, React Compiler, `cacheComponents` | Implemented in `web/` |
| UI | Tailwind CSS, shadcn/ui | Configured and used across public pages, auth, admin, and student dashboards |
| API | Express.js, TypeScript | Implemented in `api/`; runs with `tsx` in development, compiles to `dist/` |
| Database | MongoDB | Better Auth uses MongoDB via `web/src/lib/mongo.ts`; API modules use `api/src/config/database.ts` |
| Authentication | Better Auth (email/password and optional Google OAuth) + shared internal BFF token | Better Auth sessions in `web/`; dashboard API auth via `API_INTERNAL_TOKEN` + forwarded user headers |
| Package management | npm, standalone packages | `api/` and `web/` are separate npm packages; pnpm workspaces are not initialized |
| Validation | Zod | Web auth forms and API query/path/body/workspace validation |

## API architecture (`api/`)

```text
api/src/
├── app.ts                  Express app: security/CORS/body limits, health, v1 routers
├── server.ts               startup, env validation, graceful shutdown
├── config/
│   ├── env.ts              Zod-validated environment config
│   ├── database.ts         cached MongoDB connection, 503 when unconfigured
│   └── indexes.ts          academic index definitions + ensureIndexes()
├── middlewares/
│   ├── request-context.ts  X-Request-Id propagation
│   ├── request-logger.ts   structured JSON request logging
│   ├── error-handler.ts    error envelope + 404 handler
│   └── internal-auth.ts    shared bearer token + X-User-* context + role guard
├── shared/
│   ├── errors.ts           AppError + error helpers
│   ├── validation.ts       Zod parsing, ObjectId/query helpers, regex escaping
│   ├── pagination.ts       pagination schemas and meta builder
│   └── logger.ts           level-filtered JSON logger
├── scripts/ensure-indexes.ts
├── modules/
│   ├── academic/
│   │   ├── classes/        controller, routes, model, service, types
│   │   ├── subjects/       controller, routes, model, service, types
│   │   ├── chapters/       controller, routes, model, service, types
│   │   └── questions/      controller, routes, model, service, mapper, types
│   ├── dashboard/          controller, routes, service/schemas
│   └── examinations/       instant-exam model, service, controller, exam.routes
```

- `createApp()` in `api/src/app.ts` applies request context, Helmet, allowlisted CORS, structured request logging, disabled `X-Powered-By`, and conditional JSON body parsing: 100kb default, 512kb only for the exact `/api/v1/admin/dashboard` and `/api/v1/student/dashboard` paths.
- Compatibility/health routes: `GET /` (status message), `GET /health` (liveness), `GET /health/ready` (MongoDB ping with 2.5s timeout; 503 when unavailable).
- Public v1 routes: `/api/v1/classes`, `/api/v1/subjects`, `/api/v1/chapters`, `/api/v1/questions`, `/api/v1/questions/:id`, and `/api/v1/exams/instant*`.
- Protected dashboard routes: `/api/v1/admin/dashboard` (GET/PUT) and `/api/v1/student/dashboard` (GET/PUT). `internal-auth.ts` validates `Authorization: Bearer <API_INTERNAL_TOKEN>` with `timingSafeEqual`, requires `X-User-Id` (max 128 chars) and `X-User-Role` (`admin` or `student`), reads optional `X-User-Email`, then `requireRole` enforces the route role. Missing server token config returns `503 AUTH_NOT_CONFIGURED`; wrong/missing credentials return `401`; role mismatch returns `403`.
- Dashboard service persists `{ state }` per user (`_id` = `X-User-Id`) in `admin_dashboards` or `student_dashboards` with strict role-specific Zod schemas and `updatedAt`/`createdAt`; GET returns `{ state: object|null, updatedAt: string|null }`. Client stores seed defaults and save when no state exists.
- Instant exam service lists published answerable questions (those with at least one resolvable correct option), creates shuffled server-timed sessions in `exam_sessions`, snapshots public DTO questions, stores a separate internal `answerKey`, scores exact-set answers on submit, supports idempotent repeated submissions, enforces a 30-second grace window after `expiresAt` (`410 EXAM_EXPIRED`), and returns review details only after submission. Active session views never include `answerKey`, `correctAnswer`, or `explanation`; submitted review answers include `correctIndexes`, `correct`, `marksAwarded`, and optional `explanation`.
- Services own validation-driven filtering, MongoDB queries, pagination, scoring, and workspace persistence. Controllers are thin HTTP adapters. Public DTO mappers (`toPublicClass`, `toPublicSubject`, `toPublicChapter`, `toPublicQuestion`) shape responses and strip internal or sensitive fields.
- Question listing/retrieval applies both a MongoDB projection and DTO allowlist to exclude `correctAnswer` and `explanation`; only `active`/`published` questions are exposed.
- All errors use `{ error: { code, message, requestId, details? } }`; all responses carry `X-Request-Id`.
- `api/src/server.ts` loads `.env`, validates config, starts the listener, and closes the HTTP server and MongoDB client on `SIGINT`/`SIGTERM` with a forced-exit timeout.
- API tests (32 passing on 2026-12-23) cover routing/security/health/payload limits, question redaction/filtering, dashboard workspace persistence and validation, and instant exam creation/options/scoring/idempotency/expiry with fake collections.

## Web architecture (`web/`)

### Public experience

- `web/src/app/layout.tsx` sets metadata, fonts (Geist for UI/Latin, Noto Serif Bengali for Bangla), and providers (theme, language/i18n, toaster, skip link).
- `web/src/app/(site)/layout.tsx` wraps `SiteHeader` in `Suspense` (for `cacheComponents`) and renders `SiteFooter`, keeping a full-height flex column.
- `web/src/app/(site)/page.tsx` renders the home hero (`HeroSection` + `HeroVisual`) followed by `HomeSections` (features, how-it-works steps, CTA panel) with metadata and JSON-LD. `web/src/config/hero.ts` points the primary CTA to `/examinations` and the secondary CTA to `/register`.
- `web/src/components/layout/site-footer.tsx` is the shared footer with Explore/Account link columns, EN/BN copy, and a year-free rights line (avoiding `new Date()` prerender blocking under `cacheComponents`).
- `web/src/app/(site)/question-bank/page.tsx` renders `QuestionBankExperience` inside `Suspense` with SEO metadata.
- `web/src/lib/api/client.ts` is the typed API client for public questions and instant exams: timeout/abort handling, `no-store`, and error mapping to `ApiError` (`REQUEST_TIMEOUT`, `NETWORK_ERROR`, or the API envelope code/message/status/requestId/details). `web/src/lib/api/types.ts` defines public DTOs, pagination, exam option/session/result types, and error envelopes.
- `QuestionBankExperience` syncs `q`, `difficulty`, `type`, and `page` with URL search params, shows a filter form with localized labels, renders sanitized question cards, loading skeletons, empty/error/retry states, result counts, and pagination. It never displays answer keys or explanations.
- `/examinations` (`web/src/components/examinations/examination-builder.tsx`) loads `/api/v1/exams/instant/options`, lets the learner choose a subject tab or chapter tab (searchable multi-select), choose question count and duration (defaults to 1 minute per question; resets when count changes unless manually touched), shows loading/error/retry and available counts, and calls `POST /api/v1/exams/instant` before navigating to `/examinations/[sessionId]`.
- `/examinations/[sessionId]` (`web/src/components/examinations/exam-runner.tsx`) loads the session, synchronizes the countdown from server `serverTime`/`expiresAt`, auto-submits at zero, locks options at zero/submitting, renders radio/checkbox option cards in `grid-cols-1 md:grid-cols-2`, shows a confirmation dialog warning about unanswered questions, keeps a sticky submit bar, and after submission renders score/percent/correct/time-spent stats plus two-column review cards with correct/selected markers and explanations. The page is `noindex` and wraps `params` access in `Suspense`.
- `web/src/app/robots.ts` allows public pages and disallows `/admin`, `/dashboard`, `/api/`, `/login`, `/register`; `web/src/app/sitemap.ts` lists home, `/question-bank`, and `/examinations`. Admin, student-dashboard, auth, and exam-session pages use `noindex` metadata.
- Theme uses `next-themes` with class-based Light/Dark themes and dark as the default. Language preference is stored under `shunno-language` (with one-time migration from the legacy `neerav-language` key), synchronized across tabs, and drives English/Bangla message catalogs for the base pages (home, question bank, examinations, footer, navigation) and dashboard copy. Auth forms remain English-only; full site localization is not complete.

### Authentication and dashboard boundary

- `web/src/lib/auth.ts` lazily creates Better Auth with `BETTER_AUTH_SECRET`, MongoDB adapter, email/password (8–128 chars, auto sign-in, no email verification), optional Google OAuth when both credentials exist, a server-controlled `role` field defaulting to `student`, 7-day sessions, database-backed rate limiting, and `trustedOrigins` from the site URL.
- `web/src/app/api/auth/[...all]/route.ts` mounts Better Auth; `web/src/lib/auth-client.ts` is the browser client.
- `/login` and `/register` have validated forms, Google sign-in when configured, loading/error states, localized header/navigation, and role-aware redirect through `web/src/lib/roles.ts` (`admin` → `/admin`, otherwise `/dashboard/student`). Email verification, password reset, and profile/account management are pending.
- `web/src/components/layout/site-header.tsx` and `mobile-nav.tsx` render responsive navigation (Home, Question Bank, Examinations, role-aware Dashboard), theme/language controls, auth links, and a user menu with sign out. Signed-in students see `/dashboard/student`; admins see `/admin`.
- `web/src/lib/auth-guard.ts` reads the server session via Better Auth. `web/src/app/admin/layout.tsx` and `web/src/app/dashboard/layout.tsx` run role guards inside `Suspense`: unauthenticated users redirect to `/login`; wrong-role users redirect to the counterpart dashboard. Because the guard streams under `cacheComponents`, Next emits a client redirect (`NEXT_REDIRECT`) after the response starts; UI guards are UX only and the BFF/API is the enforcement boundary.
- `web/src/app/api/backend/[...path]/route.ts` is the same-origin BFF. It accepts only two-segment `(admin|student)/[a-z0-9-]+` paths mapped to `/api/v1/...`, verifies the Better Auth session and role (`401` unauthenticated, `403` role mismatch, `500 AUTH_UNAVAILABLE` on auth lookup errors), requires server-only `API_INTERNAL_TOKEN` (`500 AUTH_NOT_CONFIGURED` when missing), enforces a 600,000-byte body limit (`413`), forwards `Authorization: Bearer <token>` plus `X-User-Id`, `X-User-Role`, optional `X-User-Email` and `X-Request-Id`, proxies with `no-store`, and returns `502 UPSTREAM_UNAVAILABLE` on fetch failure. API base comes from `API_URL` or `NEXT_PUBLIC_API_URL` or `http://localhost:5000`.
- Dashboard stores (`web/src/lib/admin/store.tsx`, `web/src/lib/student/store.tsx`) hydrate from the BFF, seed/save initial state when absent, debounce PUT saves (350ms), and expose load state/retry. `web/src/components/shared/workspace-gate.tsx` renders loading or error/retry screens while workspace status is not ready.
- Dashboard domain content remains sample/seed workspace data (questions, exams, students, materials, announcements, analytics, audit logs, settings, etc.); it does not represent production-managed domain services.

## Data flow and boundaries

```text
Browser ── /question-bank ──► typed web API client ──► Express /api/v1/questions ──► MongoDB questions (public DTO)
Browser ── /examinations ──► typed web API client ──► Express /api/v1/exams/instant* ──► MongoDB questions + exam_sessions
Browser ── /login,/register ──► Better Auth route handlers ──► MongoDB auth collections
Browser ── /admin,/dashboard/student ──► BFF /api/backend/* (Better Auth session + role check)
        ──► Bearer API_INTERNAL_TOKEN + X-User-* ──► Express dashboard APIs ──► MongoDB admin_dashboards / student_dashboards
```

## Architecture decisions and pending work

- The Express API is a modular monolith organized by domain modules; keep adding domain logic in services with validation and tests rather than growing controllers.
- The web BFF + shared internal token is the current API authentication boundary for dashboard calls; public academic/exam endpoints stay unauthenticated. Do not expose `API_INTERNAL_TOKEN` to browsers or widen the BFF allowlist without review.
- Replace sample workspace domain data with production domain APIs incrementally (academic authoring, question review, exams, materials, audit) while preserving the existing role boundary.
- Add product-domain schemas for the remaining workflows, automated index management for new collections (including exam-session cleanup/TTL decisions), audit logging for sensitive actions, and deployment hardening.
- Public Practice Tests and Study Materials pages/APIs remain pending; admin-authored/scheduled exams and rankings also remain pending.
- Next `cacheComponents` requires dynamic hooks (`usePathname`, `params`, `new Date()`) to stay inside `Suspense` or be avoided in prerender paths; keep new client pages compatible with `npm run build`.
