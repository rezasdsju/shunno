# SHUNNO — Development Progress

**Status:** Updated 2026-12-26 after implementing Notes & PDF Library, admin voice-to-text, web PWA support, the native `mobile-app/` (React Native + Expo + TypeScript) client, and documentation refresh. All changes remain uncommitted in the working tree.

## Completed

### Foundation and security baseline

- API and web frontend are standalone npm packages in `api/`, `web/` and `mobile-app/` (pnpm workspaces are not initialized).
- API foundation: structured JSON request logging, `X-Request-Id` propagation, Helmet headers, allowlisted CORS, disabled `X-Powered-By`, conditional JSON body limits (100kb default, 512kb on exact dashboard paths), consistent `{ error: { code, message, requestId, details? } }` envelopes, and 404 handling.
- Health endpoints: `GET /` status message, `GET /health` liveness (no database), `GET /health/ready` readiness with MongoDB ping.
- Zod validation with strict query/body schemas, ObjectId checks, search length limits and regex escaping; pagination envelopes.
- Public question responses apply both a MongoDB projection and DTO allowlist to exclude `correctAnswer`/`explanation`; only `active`/`published` questions are public.
- Environment examples contain placeholders only; the previously exposed `JWT_SECRET` value was removed and must be treated as compromised (see `docs/security.md`).
- Public navigation/CTAs point only to implemented routes; `robots.ts` disallows `/admin`, `/dashboard`, `/api/`, `/login`, `/register`; `sitemap.ts` lists home, `/question-bank`, `/practice`, `/examinations`, `/notes`, `/about` and `/privacy-policy`; private/auth routes use `noindex`.
- Language preference is stored under `shunno-language` with a one-time migration from the legacy key.

### Public academic, question bank and practice surfaces

- Public read APIs: `/api/v1/classes`, `/api/v1/subjects`, `/api/v1/chapters`, `/api/v1/questions`, `/api/v1/questions/:id`, with `classId`/`subjectId`/`chapterId`/type/difficulty/search filters and pagination.
- `/question-bank` is an API-backed public question bank with subject filter and subject+chapter filter, search, type/difficulty filters, URL-synced state, loading/empty/error/retry states, and pagination; answer keys and explanations are never displayed.
- Practice API: `GET /api/v1/practice/options`, `GET /api/v1/practice/questions` (random, max 10 per page, `subjectId`/`chapterId`/`classId`/`exclude`), and `POST /api/v1/practice/questions/:id/answer` (immediate correct indexes and explanation for one question).
- `/practice` UI: subject and optional chapter selection, random pages of up to 10 questions, per-question submit with immediate answer review and detailed explanation, Load More excluding already-seen questions, loading/empty/error states, two columns at `md` and above, one column below.
- Government Job Preparation English content exists in MongoDB: class `Government Job Preparation` (`GOVT_JOB_PREP`) → subject `English` (`ENGLISH`) with all 15 required chapters (Appropriate Preposition; Idioms and Phrases; Group Verbs / Phrasal Verbs; Synonyms and Antonyms; One Word Substitution; Spelling; Parts of Speech; Tense; Voice Change; Narration; Subject-Verb Agreement; Right Form of Verbs; Sentence Correction; Analogy; Proverbs) and 60 published MCQs (4 per chapter; 4 options, correct answers, detailed EN/BN explanations).

### Instant examinations and owned student attempts

- Public server-authoritative instant exam API in `api/src/modules/examinations/`:
  - `GET /api/v1/exams/instant/options` — published answerable subjects/chapters with counts.
  - `GET /api/v1/exams/instant/suggestions` — database-derived chapter suggestions (optional `classId`, `limit` default 6, max 20).
  - `POST /api/v1/exams/instant` — validates scope (`subject` or `chapters`), `questionCount` 1–50, duration 1–300 minutes defaulting to one minute per question; shuffles answerable public questions; stores a separate server-side `answerKey`; `201` or `400 INSUFFICIENT_QUESTIONS`.
  - `GET /api/v1/exams/instant/:id` — active session without answer keys, or submitted session with result review.
  - `POST /api/v1/exams/instant/:id/submit` — exact-set scoring, idempotent repeated submission, review fields only after submission, `410 EXAM_EXPIRED` after `expiresAt + 30s`.
- Public exam routes use `optionalInternalAuth`: when valid internal auth headers are present, sessions are attributed to that owner. An owned session is inaccessible (`403 FORBIDDEN`) to other users or anonymous callers; submitting an anonymous session with an owner attributes ownership while preserving an existing owner.
- Authenticated student exam API under `/api/v1/student/exams` (`GET/POST /`, `GET/PUT /:id`) creates, fetches and submits attempts owned by the signed-in student. Submissions create notifications (`exam_result` for the student, `exam_submission` for all admins).
- Web exam builder and runner use owned student endpoints when signed in as a non-admin student and public endpoints (`/api/exams/*` proxy, which attaches internal auth when a session exists) otherwise.
- `/examinations` builder: subject/chapter tabs, searchable chapters, available counts, question count/duration controls, loading/error/retry.
- `/examinations/[sessionId]` runner: server-synchronized timer, auto-submit at zero, locked answers, confirmation dialog with unanswered warning, sticky submit bar, result stats, two-column review with correct/selected markers and explanations.

### SHUNNO AI, home and localization

- SHUNNO AI API: `POST /api/v1/ai/chat` validates 1–20 strict messages (last must be from user), calls Gemini with `GEMINI_AI_MODEL` (default `gemini-3.5-flash-lite`) and falls back to `GEMINI_AI_FALLBACK_MODEL` (default `gemini-3.6-flash`), returns `{ reply, model, fallbackUsed }`, and applies an in-memory rate limit of 30 requests/minute per IP (`429 RATE_LIMITED`). Missing key returns `503 AI_NOT_CONFIGURED`; provider failure returns `502 AI_UPSTREAM_ERROR`.
- Web AI entry points: navbar, mobile menu, home page callout and footer, all calling the same-origin `/api/ai/chat` proxy (120,000-byte body cap).
- Home page: auth-aware hero CTA (signed-in student → `/dashboard/student`, signed-in admin → `/admin`, signed-out → `/register` Create Account), database-driven personalized exam suggestions after the hero based on profile class (with general fallback), feature cards, three-step "How it works", CTA panel, shared footer, metadata/JSON-LD.
- Bangla/English localization via `next-intl` with synchronized base, admin and student catalogs (`web/src/messages/{en,bn}.json`, `admin/{en,bn}.json`, `student/{en,bn}.json` — 422/422, 1935/1935 and 493/493 keys), working language switching, and localized toasts/feedback. Login/register forms now localize labels, validation messages, buttons and auth toasts through the `Auth` catalog section.
- Global cursor-pointer styling for enabled buttons and `[role="button"]` elements, plus transition/shadow/lift on hover and scale feedback on press for the shared `Button` component (with reduced-motion handling).

### Authentication, profiles and dashboards

- Better Auth email/password (8–128 characters) and optional Google OAuth in `web/`; server-controlled `role` (`student` default, `admin`) with `input: false`; 7-day database sessions; `/api/auth/[...all]`.
- Login/register pages are guarded and role-aware; header/mobile nav expose role-aware dashboard links and sign out.
- Role guards in `web/src/app/admin/layout.tsx` and `web/src/app/dashboard/layout.tsx` (UX) backed by BFF and API enforcement.
- Internal auth/RBAC in `api/src/middlewares/internal-auth.ts`: constant-time bearer token check against `API_INTERNAL_TOKEN` (min 32 chars), `X-User-Id`/`X-User-Role` headers, `requireRole`, and `optionalInternalAuth`.
- Same-origin BFF `web/src/app/api/backend/[...path]/route.ts`: verifies Better Auth session/role, allowlists `(admin|student)/<segment>(/<24-hex-id>)?`, caps bodies at 600,000 bytes, forwards internal token + `X-User-*` headers with `no-store`, and maps errors (`401`, `403`, `404`, `413`, `500`, `502`).
- Profile APIs: `GET/PUT /api/v1/admin/profile` and `GET/PUT /api/v1/student/profile` store per-user documents in `profiles` (`_id` = user id) with `name`, `image`, optional `classId` (verified against `classes` and denormalized), `institution`, `phone`, `bio`; email/role are not editable. Profile saves create a `profile_updated` notification.
- Web profile BFF `/api/profile` proxies GET/PUT to the role-specific profile API and, after a successful PUT, syncs the Better Auth user name/image so the header updates immediately. `/api/profile/image` validates an authenticated multipart upload (JPEG/PNG/WebP/GIF/AVIF up to 5 MB) and uploads to ImgBB using server-only `IMGBB_API_KEY`; `/admin/profile` and `/dashboard/student/profile` render the shared profile settings form with URL or local upload image options and class selection.
- Workspace snapshots persist per user through the BFF (`GET/PUT /api/v1/(admin|student)/dashboard` in `admin_dashboards`/`student_dashboards`).
- Requirement-specific dashboard surfaces are DB-backed:
  - Admin overview `/admin` from `GET /api/v1/admin/overview` (counts, difficulty mix, recent questions/submissions, top subjects).
  - Admin question CRUD + filters/pagination from `/api/v1/admin/questions`, with optional chapter, inline custom subject/chapter creation, duplicate detection and admin `question_created` notifications.
  - Admin custom academics from `/api/v1/admin/academics` (`POST` subject/chapter with auto-generated unique codes; case-insensitive duplicate name returns existing `200`).
  - Student overview statistics/ranking from `GET /api/v1/student/stats` and owned exam attempts.
- Auxiliary workspace pages inherited from the blueprint (admin academics browser, exams, announcements, moderation, students, results, analytics, audit logs, team, settings; student exams/learning/performance/practice/questions/results/saved pages) still render the persisted workspace snapshot with seeded/sample content. They are not production-managed domain workflows. Admin materials, the `/notes` library and `/dashboard/student/materials` are DB-backed.

### Notifications and dashboard search

- MongoDB `notifications` collection partitioned by `userId` + `role`, with localized `{ en, bn }` title/body, `href`, `read`, `readAt`, `createdAt`, and optional sparse unique `dedupeKey` (`<base>:<role>:<userId>`).
- APIs for both roles: `GET /api/v1/(admin|student)/notifications?filter=all|unread`, `PUT` with `{ action: 'mark-all-read' }`, `PATCH /:id` (mark read), `DELETE /:id`. Lists return `{ data: [...], meta: { total, unreadCount } }`; all queries are scoped to the authenticated user and role.
- Automatic event notifications: student exam submission (`exam_result` to student, `exam_submission` to all admins), profile update (`profile_updated`), admin question creation (`question_created` to all admins). Dispatch failures are logged and do not fail the primary request.
- Admin and Student shells include notification bells with accurate unread counts, notifications pages with read/unread filters and deletion, click-through navigation, and DB reload on refresh; the student shell uses a shared notifications context.
- Search APIs with strict `q` length 1–100: `GET /api/v1/admin/search` returns DB questions, subjects, chapters and students; `GET /api/v1/student/search` returns redacted public questions, catalog entries with published question counts, and the student's own submitted owned exams and notifications. Both return `{ data, meta: { query, counts } }`.
- Admin and Student dashboards have search UI wired to these APIs.

### Notes & Study Materials Management (Supabase Storage + MongoDB)

- Express API (`api/src/modules/notes/`):
  - Supabase Storage REST client (`supabase-storage.ts`) using `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, and `SUPABASE_BUCKET_NAME` (zero new dependencies).
  - PDF validation: `%PDF-` magic bytes, 20 MB maximum size, sanitized filenames, UUID storage paths.
  - Authenticated user endpoints: `GET /api/v1/notes` (URL-synced search/filters/pagination), `GET /api/v1/notes/options`, `GET /api/v1/notes/:id`, `GET /api/v1/notes/:id/file` (streams PDF inline for preview or attachment with `?download=1` incrementing `downloads`).
  - Admin-only endpoints: `GET/POST /api/v1/admin/notes` (binary PDF + `X-Note-Meta`), `GET/PATCH/PUT/DELETE /api/v1/admin/notes/:id`, `PUT /api/v1/admin/notes/:id/file`.
  - MongoDB `notes` collection indexes added in `api/src/config/indexes.ts` and verified live.
- Next.js BFF proxies: `/api/notes`, `/api/notes/options`, `/api/notes/[id]`, `/api/notes/[id]/file`, `/api/admin/notes`, `/api/admin/notes/[id]`, `/api/admin/notes/[id]/file`.
- Navigation: `Notes` added to both the Main Navbar and Hamburger Menu (`web/src/config/navigation.ts`, `mobile-nav.tsx`) with EN/BN catalog entries.
- UI pages: `/notes` (auth-aware library with inline PDF preview and download), `/admin/materials` (DB + Supabase Notes Manager replacing sample data), and `/dashboard/student/materials` (DB + Supabase Notes Library replacing sample data).
- Button polish: `a[href]` and `select:not(:disabled)` added to global `cursor: pointer` rule alongside existing button transitions/animations.

### Voice-to-Text Support (Admin Question Creation Form) & Public Info Pages

- Optional native Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) dictation in `web/src/hooks/use-speech-recognition.ts` and `web/src/components/admin/questions/voice-input-controls.tsx` (zero `next-intl` or external STT dependencies).
- Integrated into `web/src/components/admin/questions/question-editor.tsx` with independent microphone buttons on Question, all Options (A–D/F), and Explanation, Bangla (`bn-BD`) / English (`en-US`) language switch, live interim preview, Start/Stop controls, existing-text preservation, and permission/compatibility handling.
- Added bilingual, responsive Light/Dark **About Us** (`/about`) and **Privacy Policy** (`/privacy-policy`) pages grounded in the actual implementation, wired into the Footer and `sitemap.ts`.

### Web PWA support

- `web/src/app/manifest.ts` serves `/manifest.webmanifest` with standalone display, theme/background colors, standard + maskable icons (`web/public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`) and shortcuts (Question Bank, Practice, Examinations, Notes). Browser/Apple icons live at `web/src/app/icon.png`, `web/src/app/apple-icon.png` and `web/public/apple-touch-icon.png`.
- `web/public/sw.js` is a conservative service worker: only same-origin GET requests; never caches `/admin`, `/dashboard`, `/login`, `/register` or `/api`; public navigations are network-first with a bounded page cache and `/offline.html` fallback; hashed `/_next/static/*`, icons and the manifest are cache-first. `web/next.config.ts` serves `/sw.js` with `Cache-Control: no-cache, no-store, must-revalidate` and `Service-Worker-Allowed: /`.
- `web/src/components/pwa/pwa-manager.tsx` (mounted in `web/src/app/layout.tsx`) registers `/sw.js` only in production, shows an update toast when a new worker waits, captures `beforeinstallprompt` for an install banner, and displays an offline banner. New PWA copy is localized in base catalogs.

### Native mobile app (`mobile-app/`)

- React Native 0.88 + Expo SDK 58 + Expo Router + TypeScript 6 + React 19 (React Compiler enabled), with a custom dark-default Light/Dark theme, Bangla/English i18n catalogs, toast provider and reusable UI kit.
- Tabs: Home (auth-aware dashboard/CTA, stats, recent attempts, DB exam suggestions, AI entry), Questions (filters/search/pagination), Practice (random 10-question pages, per-question review, Load More), Exams (builder + owned student attempts), Library (Notes list). Stack screens: login/register, exam runner/result with server-synced timer and hardware-back guard, note detail with PDF download/share, profile edit (URL or photo-library upload, class picker, theme/language, sign out), notifications, role-aware search, SHUNNO AI chat, admin read-only overview and not-found.
- Auth uses Better Auth `@better-auth/expo` (`expoClient` + `expo-secure-store`) against `EXPO_PUBLIC_WEB_URL`; `web/src/lib/auth.ts` registers the `expo()` plugin and trusts `shunno://`, `shunno://*`, `exp://`, `exp://*`. Public screens call Express `/api/v1/*` directly; protected data uses web BFF/proxies with the stored session cookie via `authClient.getCookie()`. No server secrets exist in `mobile-app/` or `EXPO_PUBLIC_*` variables.
- Release configuration: `mobile-app/app.json` (bundle IDs `com.shunno.app`, scheme `shunno`, icons/splash, photo-library permission only, camera/mic disabled) and `mobile-app/eas.json` (`development`, `preview` APK, `production` AAB with `autoIncrement`, submit placeholder). No APK/AAB/IPA has been built, signed, uploaded or distributed.

### Question `examSources` field & badge display (2026-12-26)

- Added optional `examSources?: string[]` field to the `questions` MongoDB schema (max 50 entries, 1–120 chars each; omitted when empty and `$unset` when cleared on update). Existing documents without `examSources` remain untouched.
- Public and admin DTOs (`toPublicQuestion`, `toAdminQuestion`) and instant exam snapshots (`instant-exam.service.ts`) expose `examSources: string[]` (`[]` for legacy records).
- Admin Question Editor supports optional multi-value `examSources` entry (with EN/BN labels `examSourcesLabel`, `examSourcesHint`, `examSourcesPlaceholder`, `validationExamSources`, deduplication, reset, and preview).
- Created reusable `QuestionMetaBadges` component (`web/src/components/shared/question-meta-badges.tsx`) displaying rounded badges in canonical order **Subject (gray) → Chapter (gray) → Exam Source(s) (green) → Marks (gray)** across Question Bank, Practice, Instant Exam runner, Exam Result review, and Admin Question preview.
- Updated mobile app types (`mobile-app/src/lib/api/types.ts`) and Questions/Practice badge rows to match.

### Documentation

- `AGENTS.md`, `README.md`, `docs/requirements.md`, `docs/mobile-app.md` (new), `docs/architecture.md`, `docs/api-documentation.md`, `docs/database-design.md`, `docs/security.md`, `docs/project-structure.md` and this file updated through 2026-12-26.
- Reference documents `docs/bluprint.md`, `docs/blueprint_2.md` and `docs/requirements-bangla.md` are read-only and were not modified in this work (the working tree already showed `docs/requirements-bangla.md` as modified before this session; it was left untouched).

## Verification (2026-12-25)

- **API:** `npm run typecheck`, `npm test` (72 passed across 18 suites), and `npm run build` all pass.
- **Web:** `npm run typecheck`, `npm run lint`, and `npm run build` all pass (Next.js 16 build with 47 routes).
- **API runtime smoke against local MongoDB + running API:** 10 groups passed, covering health/readiness/root status, public question bank redaction/detail/filters, practice options/random limits/answer review/exclusion, public instant exams create/redact/submit/idempotency, internal auth `401` and role `403`, custom subject+chapter creation and optional-chapter question CRUD, admin/student profile read+update with class/image persistence, authenticated student owned exam create/fetch/submit/idempotency plus DB-backed stats/ranking, notification persistence/ownership isolation/read/unread/mark-all/delete, and admin search, student search and admin overview.
- **BFF/web runtime smoke against local MongoDB + running API/web:** 5 groups passed, covering public route renders, unauthenticated web guards and BFF `401`/`404`, temporary student sign-up/session creation, student BFF/profile sync/notification CRUD/route renders, and admin BFF boundaries/role swap/route renders.
- **Database content audit:** Government Job Preparation → English has 15 chapters and 60 published MCQs (4 options each, EN/BN explanations).
- **Baseline restored after smoke tests:** content collections `classes=14, subjects=22, chapters=30, questions=61, exam_sessions=6, notifications=0, profiles=0`; auth collections `user=2, session=2, account=2, rateLimit=2, verification=0, profiles=0, notifications=0, admin_dashboards=1, student_dashboards=1`.
- **Not verified / externally blocked:** a successful live ImgBB upload could not be verified in this environment because ImgBB responded with HTTP 400 code 103 ("You have been forbidden to use this website."); application-side validation, auth, missing-key handling and failure handling were verified. Full manual visual/browser interaction of every authenticated dashboard page and live Google OAuth login were not re-run in this cycle.

## Verification (2026-12-26)

- **API:** `npm run typecheck`, `npm test` (77 passed across 20 suites, including Notes API tests) and `npm run build` all pass.
- **Web:** `npm run typecheck`, `npm run lint` and `npm run build` all pass (Next.js 16.5.3, compiled, 56 static pages generated, `/manifest.webmanifest` route present).
- **Mobile:** `npm run typecheck` and `npm run lint` pass; `npx expo export --platform android` succeeds (Android Metro JS bundle export; output directory removed after verification). The iOS export was not run.
- **Not verified / externally blocked:**
  - `npx expo-doctor` could not complete its online Expo config check because the Expo API TLS connection was blocked in this environment; it is a network issue, not a code/config failure.
  - No EAS/APK/AAB/IPA build, signing, device/emulator runtime test, Google Play upload, Data Safety submission, Closed Testing or GitHub Releases/website APK distribution was executed. No release artifacts exist.
  - PWA runtime behavior (production service worker registration, install prompt, offline fallback and cache behavior under HTTPS) was not manually exercised or Lighthouse-audited; only typecheck/lint/build wiring was verified.
  - Live Supabase Storage upload/download and download-counter behavior for Notes was not smoke-tested in this cycle (unit tests and compilation passed).
  - A successful live ImgBB upload remains unverified (provider returned HTTP 400 code 103); URL-based profile images work.
  - Prior runtime smoke results from 2026-12-25 are recorded above; they were not rerun against the changed code on 2026-12-26.

## Pending / in progress

- Verify live ImgBB upload from a network where ImgBB accepts requests; keep URL-based image entry as the working alternative.
- Notes & PDF Library: run a live Supabase Storage upload/preview/download smoke, verify bucket policies and define retention/deletion policy.
- Replace auxiliary workspace sample data with production domain APIs (admin academic tree editing beyond question-editor creation, admin exams, announcements, moderation, student management, results/analytics, audit logs, team, settings; student auxiliary workspace pages).
- Native release: add account deletion (required before Play Store release when accounts can be created), configure EAS project/signing, build and sign the APK/AAB, complete Play Store listing + Data Safety + Closed Testing, then publish APK via GitHub Releases/website.
- PWA: verify production service worker caching/offline/install flows and Lighthouse checks over HTTPS.
- Admin-authored/scheduled examinations, result publication, attempt limits/autosave/resumption, rankings based on scheduled exams.
- Exam-session retention/TTL cleanup policy; workspace array item validation beyond top-level keys.
- Password reset, email verification policy, account suspension/deletion, admin provisioning workflow.
- Audit logging for sensitive admin/account actions (current workspace audit logs are sample data).
- CI pipeline, staging verification, monitoring/backup/restore, dependency/security scanning, `expo-doctor` online checks from an unrestricted network.

## Not started

- Question review/versioning, reporting/moderation and bulk import beyond admin CRUD.
- Rate limiting for anonymous instant exam creation/submission and BFF/dashboard endpoints (only SHUNNO AI has an in-memory per-IP limit today; Better Auth has its own auth-route rate limit).
- Advanced 3D animations in the native app (native Animated/gradient transitions exist; 3D effects do not) and iOS simulator/device runtime verification.
- Commercial model, privacy/compliance policy and non-functional targets (concurrency, availability, device/browser support, accessibility audit).

## Requirements completion table (2026-12-26)

Percentages reflect implemented requirement scope verified in the codebase/tests, not just planned work. They are intentionally below 100% where auxiliary pages still use sample workspace snapshots or where release/runtime verification is incomplete. Unweighted average across the 25 sections: **94.2%**.

| # | Requirement (from `docs/requirements-bangla.md`) | % | Status | Verification / evidence |
| --- | --- | --- | --- | --- |
| 1 | Project Documentation & Development Rules | 95% | Completed (minor gaps) | `AGENTS.md`, `README.md`, `docs/{requirements,architecture,api-documentation,database-design,security,project-structure,development-progress,mobile-app}.md` updated through 2026-12-26; read-only reference docs untouched; no commits/pushes. |
| 2 | Database & API Requirements | 85% | Partial | Express + MongoDB APIs with strict Zod validation, pagination/error envelopes, internal RBAC; API typecheck/tests (77/20 suites)/build pass; Notes, profiles, notifications, search, owned exams and workspaces backed by MongoDB. Auxiliary dashboard pages still use seeded workspace snapshots; scheduled exams, account lifecycle APIs, cleanup/retention pending. |
| 3 | Navigation & Responsive UI | 100% | Completed | Public navbar/mobile menu/footer link implemented routes incl. `/notes`, `/about`, `/privacy-policy`; responsive layouts and loading/empty/error states; web typecheck/lint/build pass. |
| 4 | Practice Route | 95% | Completed (minor gap) | `/practice` + `/api/v1/practice/options|questions|.../answer`: subject/chapter selection, random ≤10 question pages, `exclude`/Load More, immediate per-question answer review with explanations; API tests cover practice. No separate topic filter. |
| 5 | Government Job Preparation – English Question Database | 100% | Completed | DB audit: class `Government Job Preparation` → subject `English` with 15 chapters and 60 published MCQs (4/chapter, 4 options, answers, EN/BN explanations); seed/api tests pass. |
| 6 | Admin Dashboard | 90% | Partial | DB-backed overview, question CRUD, custom subject/chapter creation, materials/notes manager, profile, notifications, search and voice-to-text in `/admin`. Auxiliary admin workspace pages remain seeded/sample. |
| 7 | Student Dashboard | 80% | Partial | DB-backed statistics/ranking, owned exam attempts, profile, notifications, search and Notes library (`/dashboard/student/materials`); owned exams create notifications. Auxiliary student workspace pages remain seeded/sample. |
| 8 | Question Bank Route | 100% | Completed | `/question-bank` + public question APIs: subject and subject+chapter filters, search, type/difficulty filters, pagination, URL-synced state; answer keys/explanations redacted in projection/DTO tests. |
| 9 | Examinations Route | 100% | Completed | Server-authoritative instant examinations (`/examinations`, `/examinations/[sessionId]`): subject/chapter scopes, 1–50 questions, 1–300 min duration (default 1 min/question), server timer, 30s grace, exact-set scoring, idempotent submit, owned student attempts, review after submit; API tests pass. Admin-authored/scheduled exams remain pending separately. |
| 10 | SHUNNO AI – AI Assistant | 100% | Completed | `POST /api/v1/ai/chat` Gemini primary/fallback, validation, rate limit, error mapping; web entries (navbar, mobile menu, home, footer) + native AI chat screen; API AI tests pass. |
| 11 | User Profile Management | 90% | Partial (external blocker) | Shared web + native profile forms, role-specific GET/PUT APIs, class selection, name/institution/phone/bio/URL image, `/api/profile` header sync, `/api/profile/image` validation + ImgBB integration tested. Live ImgBB upload blocked (HTTP 400 code 103); URL images work. |
| 12 | Personalized Exam Suggestions | 100% | Completed | Home/native suggestions come from DB (`/api/v1/exams/instant/suggestions`) based on profile class with general fallback; no hardcoded suggestions; never shown above hero. |
| 13 | Hero Section – Authentication-Based Button | 100% | Completed | Auth-aware CTA: logged-in student → `/dashboard/student`, admin → `/admin`, guest → `/register` (`Create Account`); shared on web (native Home also auth-aware). |
| 14 | Internationalization (Bengali & English) | 95% | Completed (minor gap) | Synchronized `next-intl` base/admin/student EN/BN catalogs + language switch; native app has EN/BN provider persisted (`shunno-mobile-language`). No exhaustive phrase-by-phrase audit of every auxiliary page. |
| 15 | Toast Notifications | 100% | Completed | Sonner on web + native toast provider; success/error/validation feedback across auth, profiles, questions, notes, exams and AI flows. |
| 16 | Security & Access Control | 90% | Partial | Helmet/CORS/request IDs/body limits, Better Auth role guards, BFF allowlist + internal token RBAC, answer-key redaction, secret hygiene, secure mobile session cookie, conservative PWA SW, AI rate limit; security/API tests pass. Broader rate limiting, audit logging, account lifecycle, HTTPS/HSTS/ops hardening pending. |
| 17 | UI/UX & Theme Requirements | 95% | Completed (minor gap) | Dark-default Light/Dark themes (`next-themes` web, persistent native theme provider), responsive premium UI, icon/splash/branding, skeleton/loading/empty/error and animations. Not all breakpoints manually visual-audited; advanced 3D effects not present. |
| 18 | Final Non-Negotiable Requirements | 80% | Partial | Requirement-specific surfaces use real DB APIs; auth/RBAC enforced at UI + BFF/API; answer keys never leak in public/active payloads; tests + builds pass. Auxiliary workspace pages still render seeded/sample content, so the no-dummy-data rule is not yet satisfied everywhere. |
| 19 | Notifications | 100% | Completed | MongoDB `notifications` scoped by `userId`+`role`; list/unread counts/mark-one/mark-all/delete APIs; automatic exam/profile/question events; web bells/pages + native notifications; API notification tests pass. |
| 20 | Dashboard Search | 100% | Completed | Admin search (DB questions/subjects/chapters/students) and Student search (redacted questions/catalog/own exams/own notifications) with strict 1–100 query validation; wired to both web dashboards and native search; tests pass. |
| 21 | Button Style | 100% | Completed | Global pointer cursor on enabled buttons/links/selects, shared button hover/transition/scale feedback, disabled handling and reduced-motion support; native Pressable/Button states. |
| 22 | Search & Filtering Strategy | 90% | Partial | Server-side search/filter/pagination and URL-synced state for Question Bank/Notes, plus filters/search on Practice, admin questions, dashboards and native Questions; auxiliary workspace pages do not all use URL-synced server filtering. |
| 23 | Notes & Study Materials Management | 95% | Completed (verification gap) | Express Notes API + Supabase Storage + MongoDB `notes`; `%PDF-`/20 MB validation, admin upload/edit/delete/replace, public `/notes` with search/filters/preview/download tracking, `/admin/materials`, `/dashboard/student/materials`, web proxies and native Library/Note screens; notes tests pass. Live Supabase smoke/retention policy pending. |
| 24 | Voice-to-Text Support (Admin Question Form) | 100% | Completed | Native Web Speech API hook + independent mic controls on Question/Options/Explanation; `bn-BD`/`en-US` switch, Start/Stop, interim text, permission/compatibility handling, existing text preserved, manual typing unaffected, no external STT. |
| 25 | SHUNNO – Mobile App Development Guidelines | 75% | Partial | `mobile-app/` React Native + Expo + TypeScript app with auth, roles, shared APIs, dark default theme, EN/BN, full core screens and release config; `web/` installable PWA with conservative service worker; typecheck/lint/Android export/web build pass. Missing: signed APK/AAB, Play Store Data Safety/Closed Testing, GitHub Releases/website APK distribution, account deletion, 3D animations, iOS runtime and PWA runtime verification. |
