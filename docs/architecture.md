# SHUNNO — Architecture

**Status:** The Express API and Next.js web app implement public API-backed Question Bank, Practice and server-scored Instant Examinations; the SHUNNO AI assistant; Better Auth with profiles; `next-intl` Bangla/English UI; Notes & PDF Library (Supabase Storage + MongoDB); PWA support (manifest, conservative service worker, offline fallback, install/update UX); and role-protected Admin Console and Student Dashboard surfaces backed by real MongoDB APIs (overview, questions, custom academics, materials/notes, profiles, notifications, search, student statistics/ranking and owned exam attempts). `mobile-app/` is a React Native + Expo + TypeScript client sharing the same APIs, Better Auth server, roles, theme and localization; release config exists but store artifacts are not built/published. Auxiliary dashboard workspace pages still render persisted seeded/sample workspace snapshots. Admin-authored/scheduled exams are pending.

## Technology stack

| Area | Technology | Current state |
| --- | --- | --- |
| Web application | Next.js 16 (App Router), TypeScript, React Compiler, `cacheComponents` | Implemented in `web/` |
| UI | Tailwind CSS, shadcn/ui, `next-themes` (Light/Dark), Sonner toasts | Used across public pages, auth, admin and student dashboards |
| Internationalization | `next-intl` message catalogs | Base, admin and student EN/BN catalogs synchronized |
| API | Express.js, TypeScript, Zod | Implemented in `api/`; `tsx` in development, compiled to `dist/` |
| Database | MongoDB | Better Auth via `web/src/lib/mongo.ts`; API modules via `api/src/config/database.ts` |
| Authentication | Better Auth (email/password, optional Google OAuth) + shared internal BFF token | Better Auth sessions in `web/`; protected APIs require `API_INTERNAL_TOKEN` + forwarded user headers |
| AI | Google Gemini API (primary + fallback model) | Server-only key in `api/`, called through `/api/v1/ai/chat` and the `/api/ai/chat` web proxy |
| Image upload | ImgBB API | Server-only key in `web/src/app/api/profile/image/route.ts`; live upload blocked in the current environment (see Known limitations) |
| Notes storage | Supabase Storage + MongoDB `notes` | Server-only secret key in `api/`, PDF validation, streamed downloads |
| PWA | Next.js manifest + `web/public/sw.js` | Manifest route, production-only service worker, offline fallback, install/update manager |
| Mobile app | React Native 0.88, Expo SDK 58, Expo Router, TypeScript 6, `@better-auth/expo` | Implemented in `mobile-app/`; release config prepared, no store artifacts yet |
| Package management | npm, standalone packages | `api/`, `web/` and `mobile-app/` are separate npm packages; pnpm workspaces are not initialized |

## API architecture (`api/`)

```text
api/src/
├── app.ts                       Express app: security/CORS/body limits, health, /api/v1 routers
├── server.ts                    startup, env validation, graceful shutdown
├── config/
│   ├── env.ts                   Zod-validated environment config
│   ├── database.ts              cached MongoDB connection, 503 when unconfigured
│   └── indexes.ts               index definitions (academic, profiles, exam_sessions, notifications)
├── middlewares/
│   ├── request-context.ts       X-Request-Id propagation
│   ├── request-logger.ts        structured JSON request logging
│   ├── error-handler.ts         error envelope + 404 handler
│   └── internal-auth.ts         internal bearer token, optional auth, X-User-* context, role guard
├── shared/
│   ├── errors.ts                AppError + validation/not-found helpers
│   ├── validation.ts            Zod parsing, ObjectId/query/regex helpers
│   ├── pagination.ts            pagination schemas and meta builder
│   └── logger.ts                level-filtered JSON logger
├── scripts/ensure-indexes.ts    npm run indexes
└── modules/
    ├── academic/
    │   ├── admin-academics.routes.ts   GET all + POST custom/class/subject/chapter creation
    │   ├── classes/                    controller, routes, model, service, types
    │   ├── subjects/                   controller, routes, model, service, types
    │   ├── chapters/                   controller, routes, model, service, types
    │   └── questions/                  public controller/routes/service + admin controller/routes/service + mapper/types
    ├── admin-overview/          DB counts, difficulty mix, recent questions/submissions, top subjects
    ├── ai/                      Gemini chat service + rate-limited route
    ├── dashboard/               controller, routes, service/schemas (admin_dashboards, student_dashboards)
    ├── examinations/            instant-exam model/service/controller/routes + student-exam.routes
    ├── notifications/           model/service/controller/routes/events
    ├── practice/                options/questions/answer-review service + routes
    ├── profiles/                profile service + role-specific routes
    ├── search/                  admin/student search service/controller/routes
    └── student-stats/           student exam statistics/ranking service + route
```

### Routing and middleware

- `createApp()` applies request context, Helmet, allowlisted CORS, structured request logging, disabled `X-Powered-By`, and conditional JSON body parsing: 100kb default, 512kb only on the exact `/api/v1/admin/dashboard` and `/api/v1/student/dashboard` paths.
- Compatibility/health routes: `GET /` (status message), `GET /health` (liveness), `GET /health/ready` (MongoDB ping, 2.5s timeout, `503` when unavailable).
- **Public v1 routes** (unauthenticated): `/api/v1/classes`, `/api/v1/subjects`, `/api/v1/chapters`, `/api/v1/questions`, `/api/v1/questions/:id`, `/api/v1/practice/*`, `/api/v1/exams/instant*` and `/api/v1/ai/chat`.
- **Protected v1 routes**: all `/api/v1/admin/*` and `/api/v1/student/*` routes use `requireInternalAuth` plus `requireRole('admin'|'student')`.
- `optionalInternalAuth` is applied to public instant-exam create/fetch/submit so signed-in students can attribute ownership while anonymous callers still work. Owned sessions enforce matching `ownerId` (`403 FORBIDDEN` otherwise).
- Internal auth validates `Authorization: Bearer <API_INTERNAL_TOKEN>` with `timingSafeEqual`, requires `X-User-Id` (max 128 chars) and `X-User-Role` (`admin` or `student`), and reads optional `X-User-Email`. Missing server token config returns `503 AUTH_NOT_CONFIGURED`; invalid credentials `401`; role mismatch `403`.
- Services own validation-driven filtering, MongoDB queries, pagination, scoring, notification dispatch and workspace persistence; controllers are thin HTTP adapters; DTO mappers (`toPublicQuestion`, `toAdminQuestion`, etc.) shape responses and strip sensitive fields.
- Question listing/retrieval applies both MongoDB projection and DTO allowlisting to exclude `correctAnswer`/`explanation`; active exam sessions snapshot public DTOs and keep `answerKey` server-side only. Correct answers/explanations appear only in submitted exam review and the dedicated Practice answer-review endpoint.
- All errors use `{ error: { code, message, requestId, details? } }`; responses carry `X-Request-Id`.
- `api/src/server.ts` loads `.env`, validates config, starts the listener, and closes the HTTP server and MongoDB client on `SIGINT`/`SIGTERM`.

### Domain modules

- **Academics and questions:** public read endpoints; admin question CRUD (`/api/v1/admin/questions`) with optional chapter (`null` when absent), status/type/difficulty/search filters, duplicate protection via `dedupeKey`, academic existence validation and denormalized class/subject/chapter names. Admin academics (`/api/v1/admin/academics`) lists all nodes and creates custom subjects/chapters with auto-generated unique codes (case-insensitive duplicate name returns existing item `200`), plus explicit class/subject/chapter creation with manual codes.
- **Practice:** options list published answerable subjects/chapters with counts; random question pages (max 10, `exclude` up to 200 ids) with remaining/`hasMore` metadata; per-question answer review returns `correctIndexes`, `correct` and optional `explanation`.
- **Instant examinations:** lists published answerable questions, creates shuffled server-timed sessions in `exam_sessions`, snapshots public questions and a separate `answerKey`, scores exact-set answers, supports idempotent submission, enforces a 30-second grace window, and returns review data after submission. Suggestions group answerable questions by chapter, prefer the requested class, and fall back to all classes.
- **Student exams and statistics:** `/api/v1/student/exams` creates/fetches/submits owned sessions and triggers notifications; `/api/v1/student/stats` aggregates the student's submitted owned sessions (overview, recent attempts, subject accuracy, ranking/leaderboard across students with submitted owned attempts).
- **Profiles:** per-user `profiles` documents keyed by user id, role-specific routes; optional `classId` verified against `classes` and denormalized to class name/code. GET returns derived defaults when no document exists yet.
- **Notifications:** `notifications` collection partitioned by `userId` + `role`; list (`all|unread`, meta `total`/`unreadCount`), mark one read, mark all read, delete; user-scoped `dedupeKey`; event helpers create notifications for exam submissions/results, profile updates and admin question creation, swallowing/logging dispatch failures.
- **Search:** strict query length 1–100; admin search returns DB questions/subjects/chapters/students; student search returns redacted public questions, catalog with published counts, and the student's own submitted exams and notifications.
- **Admin overview:** aggregates DB counts, difficulty mix, recent questions/submissions and top subjects without leaking question answers/explanations.
- **AI:** strict message validation, Gemini primary/fallback calls with `x-goog-api-key`, typed errors (`503 AI_NOT_CONFIGURED`, `502 AI_UPSTREAM_ERROR`), and an in-memory 30 requests/minute per-IP limit (`429 RATE_LIMITED`).
- **API tests (77 passing across 20 suites on 2026-12-26):** app/security/health/payload limits, public and admin questions, practice, instant exams (including ownership attribution and access control), student stats, admin overview, profiles, notifications and events, search, AI, notes, dashboard workspaces.

## Web architecture (`web/`)

### Public experience

- `web/src/app/layout.tsx` sets metadata, fonts (Geist for UI/Latin, Noto Serif Bengali for Bangla), and providers (theme, language/i18n, Bengali font, toaster, skip link).
- `web/src/app/(site)/layout.tsx` wraps `SiteHeader` in `Suspense` and renders `SiteFooter`.
- Home (`web/src/app/(site)/page.tsx`): `HeroSection`/`HeroVisual` with auth-aware CTA, `HomeExamSuggestions` (database-derived through `/api/exams/instant/suggestions`, using the student's profile class when available), `HomeAiCallout`, feature/how-it-works/CTA sections, metadata and JSON-LD.
- `/question-bank`: `QuestionBankExperience` syncs `q`, subject/chapter, difficulty, type and page with URL search params; renders API-backed cards with loading skeletons, empty/error/retry and pagination; never shows answers.
- `/practice`: `PracticeExperience` handles subject/chapter selection, random pages, per-question submit/review, Load More, toasts and responsive grid.
- `/examinations` (`ExaminationBuilder`) loads options/suggestions, uses owned student endpoints when signed in as a non-admin student and public endpoints otherwise, validates count/duration, and navigates to the session page.
- `/examinations/[sessionId]` (`ExamRunner`) loads the session, synchronizes the countdown from server time, auto-submits at zero, locks options, confirms submission with unanswered warning, and renders result stats plus two-column review cards with explanations. The page is `noindex` and wraps `params` in `Suspense`.
- Typed client `web/src/lib/api/client.ts` handles timeouts/aborts, `no-store`, error mapping to `ApiError`, and public/owned exam calls; `web/src/lib/api/types.ts` defines DTOs.
- SHUNNO AI is available from the navbar, mobile menu, home callout and footer, calling `/api/ai/chat`.
- Theme uses `next-themes` with class-based Light/Dark themes (dark default). Language switching uses stored preference and synchronized base/admin/student catalogs.
- `web/src/app/robots.ts` disallows `/admin`, `/dashboard`, `/api/`, `/login`, `/register`; `sitemap.ts` lists home, `/question-bank`, `/practice` and `/examinations`.

### Authentication, profile and dashboard boundary

- `web/src/lib/auth.ts` lazily creates Better Auth with `BETTER_AUTH_SECRET`, MongoDB adapter, email/password (8–128 chars, auto sign-in, no email verification), optional Google OAuth, server-controlled `role` defaulting to `student`, 7-day sessions, database-backed rate limiting and `trustedOrigins`. `web/src/app/api/auth/[...all]/route.ts` mounts it; `auth-client.ts` is the browser client.
- `/login` and `/register` use validated forms, Google sign-in when configured, loading/error states and role-aware redirect via `web/src/lib/roles.ts` (`admin` → `/admin`, otherwise `/dashboard/student`). Email verification, password reset and account lifecycle are pending.
- `web/src/lib/auth-guard.ts` reads the server session. Admin and dashboard layouts run role guards inside `Suspense`; UI redirects are UX only and the BFF/API is the security boundary.
- `web/src/app/api/backend/[...path]/route.ts` is the same-origin BFF. It accepts paths matching `(admin|student)/<segment>(/<24-hex-id>)?`, maps them to `/api/v1/<path>`, verifies the Better Auth session and role (`401`/`403`, `500 AUTH_UNAVAILABLE` on lookup failure), requires `API_INTERNAL_TOKEN` (`500 AUTH_NOT_CONFIGURED`), caps bodies at 600,000 bytes (`413`), forwards internal auth headers and request id, proxies with `cache: "no-store"`, and returns `502 UPSTREAM_UNAVAILABLE` on fetch failure. API base comes from `API_URL`, `NEXT_PUBLIC_API_URL`, or `http://localhost:5000`.
- `web/src/app/api/profile/route.ts` proxies authenticated profile GET/PUT to `/api/v1/(admin|student)/profile` (20,000-byte cap) and syncs Better Auth user name/image on successful PUT, forwarding any session cookies. `web/src/app/api/profile/image/route.ts` handles authenticated multipart profile image uploads (5 MB/type validation) via server-only `IMGBB_API_KEY`, returning `{ data: { url } }` or mapped errors.
- `web/src/app/api/exams/[...path]/route.ts` proxies public instant-exam paths (`instant/options`, `instant/suggestions`, `instant`, `instant/:id`, `instant/:id/submit`) with a strict allowlist and 100,000-byte body cap; it attaches internal auth headers when a Better Auth session exists so signed-in attempts are attributed, while anonymous requests proceed without credentials.
- `web/src/app/api/ai/chat/route.ts` proxies to `/api/v1/ai/chat` with a 120,000-byte body cap and forwards client IP and request id.
- Dashboard stores (`web/src/lib/admin/store.tsx`, `web/src/lib/student/store.tsx`) hydrate workspace snapshots from the BFF, seed/save defaults when absent, debounce PUTs, and expose load/error/retry through `workspace-gate.tsx`.
- Requirement-specific dashboard surfaces call DB-backed APIs:
  - Admin: overview (`/api/backend/admin/overview`), question CRUD and filters (`/api/backend/admin/questions`), custom subject/chapter creation and list (`/api/backend/admin/academics`), profile (`/api/profile`), notifications (`/api/backend/admin/notifications`), search (`/api/backend/admin/search`).
  - Student: overview statistics/ranking (`/api/backend/student/stats`), owned exams (`/api/backend/student/exams*`), profile (`/api/profile`), notifications (`/api/backend/student/notifications` + shared context), search (`/api/backend/student/search`).
- Auxiliary admin/student workspace pages still render persisted sample workspace data; they are not production domain services.

### PWA (`web/`)

- `web/src/app/manifest.ts` serves `/manifest.webmanifest` (standalone, icons, shortcuts); generated icons live in `web/public/icons/` plus `web/src/app/icon.png`, `apple-icon.png` and `web/public/apple-touch-icon.png`.
- `web/public/sw.js` handles only same-origin GET requests. It never caches `/admin`, `/dashboard`, `/login`, `/register` or `/api`; public navigations are network-first with a bounded page cache and `/offline.html` fallback; `/_next/static/*`, icons and manifest are cache-first. `web/next.config.ts` sets `Cache-Control: no-cache, no-store, must-revalidate` and `Service-Worker-Allowed: /` for `/sw.js`.
- `web/src/components/pwa/pwa-manager.tsx` registers `/sw.js` only in production, prompts to reload when a waiting worker is replaced, prompts installation on `beforeinstallprompt`, and shows an offline banner. It is mounted in `web/src/app/layout.tsx`; manifest/theme metadata and viewport are set there as well.

## Mobile architecture (`mobile-app/`)

- **Stack:** Expo SDK 58, React Native 0.88, Expo Router, TypeScript 6, React 19 with React Compiler enabled, ESLint 9 flat config (`eslint-config-expo`). No pnpm workspace; dependencies live in `mobile-app/package.json`.
- **Navigation:** root `Stack` wraps bottom tabs (`Home`, `Questions`, `Practice`, `Exams`, `Library`) with modal/stack routes for login/register, exam runner/result (`exam/[sessionId]`), note detail (`note/[noteId]`), profile, notifications, search, AI chat, admin overview and not-found.
- **Providers:** theme (`useTheme`, dark default persisted as `shunno-mobile-theme`), i18n (`useI18n`, English/Bangla synchronized catalogs persisted as `shunno-mobile-language`), toast and safe-area/gesture/splash providers.
- **Auth:** `src/lib/auth-client.ts` creates a Better Auth client with `expoClient({ scheme: "shunno", storage: SecureStore })` against `EXPO_PUBLIC_WEB_URL`. The web Better Auth server registers `expo()` and trusts `shunno://`, `shunno://*`, `exp://`, `exp://*`. Protected requests call web BFF/proxies with the stored session cookie (`authClient.getCookie()`) and never carry server secrets.
- **Data clients:** `src/lib/api/public.ts` calls Express `/api/v1/questions`, practice, instant exam and AI endpoints; `src/lib/api/authed.ts` calls web proxies (`/api/notes*`, `/api/profile*`) and BFF (`/api/backend/{role}/student exams, stats, notifications, search, admin overview`); `src/lib/api/http.ts` maps errors with timeouts and `toApiErrorMessage`.
- **Feature parity:** Home dashboard/suggestions/stats/recent attempts; Questions filters/search/pagination; Practice random 10-question sets with server review and Load More; Exams builder and owned student attempts; Exam runner with server-synced countdown, auto-submit, review and hardware-back confirmation; Notes library/detail with PDF download/share; Profile edit with photo-library ImgBB upload; Notifications; role-aware Search; SHUNNO AI chat; Admin overview/recent submissions. Full admin management (question CRUD, material upload, academics creation) remains web-only.
- **Release config:** `app.json` (bundle IDs `com.shunno.app`, scheme `shunno`, icons/splash, photo-library permission only, camera/mic disabled) and `eas.json` (`development`, `preview` APK, `production` AAB with autoIncrement, submit placeholder). See `docs/mobile-app.md`.

## Data flow and boundaries

```text
Browser → /question-bank, /practice, /examinations
        → typed web API client → Express public /api/v1/(questions|practice|exams/instant|ai)* → MongoDB

Browser → /examinations (signed-in student)
        → BFF /api/backend/student/exams → Express owned exam API → MongoDB exam_sessions (+ notifications)

Browser → /login, /register → Better Auth handlers → MongoDB auth collections

Browser → /admin/*, /dashboard/student/*
        → profile/notifications/search/stats/overview/questions/academics/notes via BFF or dedicated proxies
        → Better Auth session + role check → Bearer API_INTERNAL_TOKEN + X-User-* → Express RBAC routes → MongoDB

Native app → Better Auth /api/auth/* (cookie in SecureStore)
           → public Express /api/v1/* directly
           → web BFF/proxies with session cookie → Express RBAC routes → MongoDB
```

## Architecture decisions and pending work

- The Express API is a modular monolith organized by domain; keep adding logic in services with validation and tests rather than growing controllers.
- The web BFF plus shared internal token is the API authentication boundary for protected/admin/student APIs. Public academic, practice, public instant-exam and AI endpoints stay unauthenticated. Do not expose `API_INTERNAL_TOKEN`, `GEMINI_API_KEY`, or `IMGBB_API_KEY` to browsers or widen BFF paths without review.
- Owned student exam attempts feed personal statistics/ranking and notifications; anonymous public attempts remain possible by design. Session cleanup/TTL and scheduled exams remain pending.
- Replace sample auxiliary workspace data with production domain APIs incrementally while preserving the role boundary.
- The native app and PWA reuse the same Better Auth/session/RBAC boundary; mobile and PWA never hold server secrets. Keep `mobile-app` feature behavior synchronized with web/API changes.
- Next `cacheComponents` requires dynamic hooks (`usePathname`, `params`, `new Date()`) to stay inside `Suspense` or be avoided in prerender paths.
- **Known limitation:** live ImgBB upload success is blocked in the current environment (ImgBB HTTP 400 code 103 forbidden); the integration's validation/auth/error handling are implemented and verified, and URL-based image entry remains available.
- **Release limitation:** Android APK/AAB and iOS builds, signing, Play Store submission, Closed Testing and GitHub Releases/website APK distribution are documented and configured but not executed in this environment.
