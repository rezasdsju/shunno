# SHUNNO — Development Progress

**Status:** Updated 2026-12-25 after implementation of the requirements audit (Practice, owned student exams, DB-backed admin overview/questions/academics, profiles, notifications, dashboard search, and documentation refresh). All changes remain uncommitted in the working tree.

## Completed

### Foundation and security baseline

- API and web frontend are standalone npm packages in `api/` and `web/` (pnpm workspaces are not initialized).
- API foundation: structured JSON request logging, `X-Request-Id` propagation, Helmet headers, allowlisted CORS, disabled `X-Powered-By`, conditional JSON body limits (100kb default, 512kb on exact dashboard paths), consistent `{ error: { code, message, requestId, details? } }` envelopes, and 404 handling.
- Health endpoints: `GET /` status message, `GET /health` liveness (no database), `GET /health/ready` readiness with MongoDB ping.
- Zod validation with strict query/body schemas, ObjectId checks, search length limits and regex escaping; pagination envelopes.
- Public question responses apply both a MongoDB projection and DTO allowlist to exclude `correctAnswer`/`explanation`; only `active`/`published` questions are public.
- Environment examples contain placeholders only; the previously exposed `JWT_SECRET` value was removed and must be treated as compromised (see `docs/security.md`).
- Public navigation/CTAs point only to implemented routes; `robots.ts` disallows `/admin`, `/dashboard`, `/api/`, `/login`, `/register`; `sitemap.ts` lists home, `/question-bank`, `/practice` and `/examinations`; private/auth routes use `noindex`.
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
- Auxiliary workspace pages inherited from the blueprint (admin academics browser, exams, materials, announcements, moderation, students, results, analytics, audit logs, team, settings; student exams/learning/materials/performance/practice/questions/results/saved pages) still render the persisted workspace snapshot with seeded/sample content. They are not production-managed domain workflows.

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

### Documentation

- `AGENTS.md`, `README.md`, `docs/requirements.md` updated.
- `docs/architecture.md`, `docs/api-documentation.md`, `docs/database-design.md`, `docs/security.md`, `docs/project-structure.md` and this file updated 2026-12-25.
- Reference documents `docs/bluprint.md`, `docs/blueprint_2.md` and `docs/requirements-bangla.md` are read-only and were not modified.

## Verification (2026-12-25)

- **API:** `npm run typecheck`, `npm test` (72 passed across 18 suites), and `npm run build` all pass.
- **Web:** `npm run typecheck`, `npm run lint`, and `npm run build` all pass (Next.js 16 build with 47 routes).
- **API runtime smoke against local MongoDB + running API:** 10 groups passed, covering health/readiness/root status, public question bank redaction/detail/filters, practice options/random limits/answer review/exclusion, public instant exams create/redact/submit/idempotency, internal auth `401` and role `403`, custom subject+chapter creation and optional-chapter question CRUD, admin/student profile read+update with class/image persistence, authenticated student owned exam create/fetch/submit/idempotency plus DB-backed stats/ranking, notification persistence/ownership isolation/read/unread/mark-all/delete, and admin search, student search and admin overview.
- **BFF/web runtime smoke against local MongoDB + running API/web:** 5 groups passed, covering public route renders, unauthenticated web guards and BFF `401`/`404`, temporary student sign-up/session creation, student BFF/profile sync/notification CRUD/route renders, and admin BFF boundaries/role swap/route renders.
- **Database content audit:** Government Job Preparation → English has 15 chapters and 60 published MCQs (4 options each, EN/BN explanations).
- **Baseline restored after smoke tests:** content collections `classes=14, subjects=22, chapters=30, questions=61, exam_sessions=6, notifications=0, profiles=0`; auth collections `user=2, session=2, account=2, rateLimit=2, verification=0, profiles=0, notifications=0, admin_dashboards=1, student_dashboards=1`.
- **Not verified / externally blocked:** a successful live ImgBB upload could not be verified in this environment because ImgBB responded with HTTP 400 code 103 ("You have been forbidden to use this website."); application-side validation, auth, missing-key handling and failure handling were verified. Full manual visual/browser interaction of every authenticated dashboard page and live Google OAuth login were not re-run in this cycle.

## Pending / in progress

- Verify live ImgBB upload from a network where ImgBB accepts requests; keep URL-based image entry as the working alternative.
- Replace auxiliary workspace sample data with production domain APIs (admin academic tree editing beyond question-editor creation, admin exams, materials, announcements, moderation, student management, results/analytics, audit logs, team, settings; student auxiliary workspace pages).
- Study Materials / PDF Library workflow and storage.
- Admin-authored/scheduled examinations, result publication, attempt limits/autosave/resumption, rankings based on scheduled exams.
- Exam-session retention/TTL cleanup policy; workspace array item validation beyond top-level keys.
- Password reset, email verification policy, account suspension/deletion, admin provisioning workflow.
- Audit logging for sensitive admin/account actions (current workspace audit logs are sample data).
- CI pipeline, staging verification, monitoring/backup/restore, dependency/security scanning.

## Not started

- Question review/versioning, reporting/moderation and bulk import beyond admin CRUD.
- Rate limiting for anonymous instant exam creation/submission and BFF/dashboard endpoints (only SHUNNO AI has an in-memory per-IP limit today; Better Auth has its own auth-route rate limit).
- Commercial model, privacy/compliance policy and non-functional targets (concurrency, availability, device/browser support, accessibility audit).
