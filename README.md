# SHUNNO

SHUNNO is an educational platform for question banking, online examinations, practice tests, study materials and exam preparation, with Student and Administrator roles and Bangla/English support.

> **Project status:** Implemented surfaces include the API-backed Question Bank, Practice (subject/chapter selection, random pages of up to 10 questions, per-question answer review, Load More), server-scored Instant Examinations (subject and chapter scopes; signed-in students use owned attempts), the SHUNNO AI assistant (Gemini primary with fallback), the home page with auth-aware hero CTA and database-driven personalized exam suggestions, Notes & PDF Library (Express API + Supabase Storage PDFs + MongoDB metadata, admin material management, inline preview/download), Better Auth email/password plus optional Google sign-in, and Bangla/English message catalogs. The role-protected Admin Console and Student Dashboard expose real MongoDB-backed APIs for admin overview, materials management, admin question CRUD, custom subject/chapter creation, profiles, notifications, search, student exam statistics/ranking and student-owned exam attempts. The web app is also an installable PWA (manifest, production-only service worker, offline fallback, update/install prompts). `mobile-app/` is a native React Native + Expo + TypeScript app sharing the same backend APIs, Better Auth session server, theme defaults (dark), Bangla/English catalogs, roles and data. Auxiliary workspace pages inherited from the blueprint (for example admin announcements/team/audit logs/settings and student learning/performance/results workspace pages) still render the per-user workspace snapshot and seeded/sample content; they are not production-managed domain workflows. Password reset, email verification and account lifecycle controls are not implemented yet.

## Live

- Website: [shunno-uv.vercel.app](https://shunno-uv.vercel.app/)
- API base URL: [https://shunno-api.vercel.app/](https://shunno-api.vercel.app/)

## Product scope

- **Question Bank** — public browse/search of published (`active`/`published`) questions at `/question-bank` with subject and subject+chapter filters plus difficulty/type/search filters. Public responses never include answers or explanations.
- **Online Examinations** — `/examinations` builds an instant exam by subject or selected chapters (1–50 questions; default 1 minute per question, customizable 1–300 minutes). The server snapshots questions without answer keys, scores submissions idempotently, and reveals correct answers/explanations only in the submitted review. Signed-in students create/fetch/submit attempts through the authenticated student endpoints (proxied by the web BFF) so attempts feed dashboard statistics and ranking; anonymous users use the public endpoints.
- **Practice Tests** — `/practice` lets learners select a subject and optional chapter, loads random published questions (up to 10 per page, subject/chapter layout), submits each answer for immediate correct-answer indexes and detailed explanation via the dedicated review endpoint, and supports Load More with exclusion of already-seen questions. The layout is two columns from `md` and above and one column below.
- **Government Job Preparation → English content** — the database contains 15 English chapters and 60 published MCQs (4 options each, correct answers, EN/BN explanations) under the `Government Job Preparation` class, ready for Question Bank, Practice and Examinations.
- **SHUNNO AI** — public study assistant available from the navbar, mobile menu, home page callout and footer. The API calls Gemini with the primary model and falls back to the configured fallback model; browser requests go through the same-origin `/api/ai/chat` proxy.
- **Home** — hero CTA is auth-aware (logged-in student → `/dashboard/student`, logged-in admin → `/admin`, logged-out → `/register` Create Account), followed by database-driven personalized exam suggestions based on the student's profile class (falling back to general suggestions), feature/how-it-works/CTA sections and the shared footer.
- **Student accounts and profiles** — Better Auth email/password (8–128 characters) and optional Google sign-in at `/login` and `/register`. Both roles can view/edit their profile at `/admin/profile` and `/dashboard/student/profile`: display name, profile image via URL or local upload (ImgBB), optional class selection saved in MongoDB, institution, phone and bio.
- **Roles** — Student (`student`, default) and Administrator (`admin`), stored as a server-controlled Better Auth field.
- **Dashboards** — `/admin` and `/dashboard/student` are role-guarded in the UI and enforced by the BFF and Express API. The requirement-specific surfaces use real MongoDB-backed APIs (see below). Auxiliary workspace pages persist a per-user workspace snapshot and display seeded/sample workspace content.
- **Notifications** — MongoDB-backed notifications for Admin and Student dashboards: bell with unread count, notifications page, mark read, mark all read, delete, click-through navigation, persistence across refresh, and automatic event notifications for exam submission/result, profile update and admin question creation.
- **Dashboard Search** — Admin Dashboard search returns database questions, subjects, chapters and students; Student Dashboard search returns redacted public questions, catalog counts with published question counts, and the student's own submitted exams and notifications.
- **Notes & PDF Library** — Express API with Supabase Storage PDF files and MongoDB metadata; admin management at `/admin/materials`, library at `/notes`, student library at `/dashboard/student/materials`; inline PDF preview, download tracking, URL-synced search/filters.
- **PWA** — `/manifest.webmanifest`, conservative service worker (`web/public/sw.js`, registered only in production), offline fallback, install prompt and update toast; never caches admin, dashboard, login, register or API routes.
- **Native mobile app** — `mobile-app/` (React Native + Expo + TypeScript + Expo Router): tabs for Home, Questions, Practice, Exams and Library; stack screens for auth, exam runner/result, note detail/download, profile, notifications, search, SHUNNO AI and admin overview. See [docs/mobile-app.md](docs/mobile-app.md).

## Technology stack

- Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, `next-intl`, `next-themes`, Sonner, PWA manifest + service worker
- Express.js, TypeScript, Zod, MongoDB, Helmet, CORS
- Better Auth (email/password and optional Google OAuth) + `@better-auth/expo`
- React Native 0.88, Expo SDK 58, Expo Router, TypeScript 6 (native app)
- Supabase Storage for PDF notes (server-only secret key)
- Gemini API for SHUNNO AI (server-only key)
- ImgBB for profile image upload (server-only key)
- Three standalone npm packages in `api/`, `web/` and `mobile-app/`; pnpm workspaces are not initialized

## API setup

Requirements: Node.js 20 or newer and npm.

```powershell
cd api
npm install
Copy-Item .env.example .env  # fill local values; never commit .env
npm run dev
```

Open `http://localhost:5000/` — it returns `{ "message": "SHUNNO API is running" }` without requiring MongoDB. Database-backed endpoints require `MONGODB_URI` and `DB_NAME` (default `shunno`). Protected admin/student endpoints additionally require `API_INTERNAL_TOKEN` (minimum 32 characters) to match the value in `web/.env`.

### Public endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/` | API status message |
| GET | `/health` | Liveness check (no database required) |
| GET | `/health/ready` | Readiness check including MongoDB ping; returns 503 when unavailable |
| GET | `/api/v1/classes` | Paginated active classes |
| GET | `/api/v1/subjects` | Paginated active subjects (optional `classId` filter) |
| GET | `/api/v1/chapters` | Paginated active chapters (optional `classId`/`subjectId` filters) |
| GET | `/api/v1/questions` | Paginated published public questions with filters (`q`, `classId`, `subjectId`, `chapterId`, `type`, `difficulty`, `page`, `limit`) |
| GET | `/api/v1/questions/:id` | Single published public question |
| GET | `/api/v1/practice/options` | Published answerable subjects and chapters with question counts |
| GET | `/api/v1/practice/questions` | Random practice page (max 10, supports `subjectId`/`chapterId`/`classId`/`exclude`) |
| POST | `/api/v1/practice/questions/:id/answer` | Immediate per-question answer review with correct indexes and explanation |
| GET | `/api/v1/exams/instant/options` | Published answerable subjects/chapters with question counts |
| GET | `/api/v1/exams/instant/suggestions` | Database-derived chapter suggestions (optional `classId`, `limit` 1–20 default 6) |
| POST | `/api/v1/exams/instant` | Create a server-timed instant exam session (optional internal auth attributes ownership) |
| GET | `/api/v1/exams/instant/:id` | Fetch an active session (redacted) or submitted session with review |
| POST | `/api/v1/exams/instant/:id/submit` | Score/submit answers idempotently and return review |
| POST | `/api/v1/ai/chat` | SHUNNO AI chat (Gemini primary, fallback; in-memory rate limit 30 requests/minute per IP) |

### Protected internal endpoints

These require `Authorization: Bearer <API_INTERNAL_TOKEN>`, `X-User-Id` and `X-User-Role` (`admin` or `student`). The web BFF adds these after verifying the Better Auth session; the raw token is never sent to the browser.

| Method | Endpoint | Role | Purpose |
| --- | --- | --- | --- |
| GET/PUT | `/api/v1/admin/dashboard` | `admin` | Read/save the admin workspace snapshot (`{ state }`) |
| GET | `/api/v1/admin/overview` | `admin` | DB aggregate counts, difficulty mix, recent questions/submissions and top subjects (redacted) |
| GET/POST | `/api/v1/admin/questions` | `admin` | List/filter or create questions (chapter optional; full answer key returned only here) |
| GET/PUT/PATCH/DELETE | `/api/v1/admin/questions/:id` | `admin` | Read, update or delete a question |
| GET/POST | `/api/v1/admin/academics` | `admin` | List all classes/subjects/chapters, or create a custom subject (`kind: "subject"`) or chapter (`kind: "chapter"`) |
| POST | `/api/v1/admin/academics/classes`, `/subjects`, `/chapters` | `admin` | Explicit class/subject/chapter creation with manual codes |
| GET/PUT | `/api/v1/admin/profile` | `admin` | Read/save the admin profile |
| GET/PUT/PATCH/DELETE | `/api/v1/admin/notifications` | `admin` | List (`filter=all\|unread`), mark all read (`PUT { action: 'mark-all-read' }`), mark one read (`PATCH /:id`), delete (`DELETE /:id`) |
| GET | `/api/v1/admin/search?q=` | `admin` | Search questions, subjects, chapters and students |
| GET/PUT | `/api/v1/student/dashboard` | `student` | Read/save the student workspace snapshot (`{ state }`) |
| GET/POST | `/api/v1/student/exams` | `student` | List exam options / create an owned exam attempt |
| GET/PUT | `/api/v1/student/exams/:id` | `student` | Fetch / submit an owned exam attempt |
| GET/PUT | `/api/v1/student/profile` | `student` | Read/save the student profile |
| GET | `/api/v1/student/stats` | `student` | Own exam statistics, recent attempts, subject accuracy and ranking/leaderboard |
| GET/PUT/PATCH/DELETE | `/api/v1/student/notifications` | `student` | Same notification surface scoped to the student's own notifications |
| GET | `/api/v1/student/search?q=` | `student` | Search public questions (redacted), catalog, own exams and own notifications |

Lists return `{ "data": [...], "meta": { ... } }`; errors return `{ "error": { "code", "message", "requestId", "details?" } }`. JSON bodies are limited to 100kb by default and 512kb on the exact dashboard paths. See [docs/api-documentation.md](docs/api-documentation.md).

API environment variables (see `api/.env.example`):

- `NODE_ENV`, `PORT` (default `5000`), `LOG_LEVEL`, `CLIENT_ORIGIN` (comma-separated allowed origins)
- `MONGODB_URI`, `DB_NAME` (default `shunno`)
- `API_INTERNAL_TOKEN` — shared internal secret (minimum 32 characters), same value as `web/.env`; leave empty only if protected routes are not used
- `GEMINI_API_KEY` — server-only Gemini key; leave blank to disable AI chat cleanly
- `GEMINI_AI_MODEL` (default `gemini-3.5-flash-lite`), `GEMINI_AI_FALLBACK_MODEL` (default `gemini-3.6-flash`)
- `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (optional), `SUPABASE_SECRET_KEY`, `SUPABASE_BUCKET_NAME` — server-only Supabase Storage configuration for PDF notes (the secret key is never exposed to clients)

API scripts:

- `npm run dev` — run with `tsx watch`
- `npm test` — run the API test suite
- `npm run typecheck` — TypeScript checks
- `npm run build` — compile to `dist/`
- `npm start` — run the compiled server
- `npm run indexes` — create the MongoDB indexes defined in `api/src/config/indexes.ts`

## Web setup

Requirements: Node.js 20 or newer and npm.

```powershell
cd web
npm install
Copy-Item .env.example .env  # fill local values; never commit .env
npm run dev
```

Open `http://localhost:3000/`.

Implemented routes and experiences:

- `/` — home page with auth-aware hero, database-driven personalized exam suggestions, SHUNNO AI callout, feature cards, three-step "How it works" section, CTA panel, shared header/footer, metadata/JSON-LD, theme (Light/Dark) and language (বাংলা/English) controls.
- `/question-bank` — public API-backed question bank with subject filter and subject+chapter filter, search, difficulty/type filters, URL-synced state, loading/empty/error states, retry, and pagination; answer keys/explanations hidden.
- `/practice` — public practice experience with subject (and optional chapter) selection, random pages of up to 10 questions, per-question submit and immediate answer review with explanation, Load More, and responsive 2-column/1-column layout.
- `/examinations` — instant exam builder for signed-in students (owned attempts through the BFF) and anonymous/admin users (public endpoints); subject or chapter scope, searchable chapters, question count, duration, loading/error/retry states.
- `/examinations/[sessionId]` — exam runner with server-synchronized timer, auto-submit at zero, answer locking, confirmation dialog with unanswered warning, sticky submit bar, result stats, and two-column review with correct/incorrect markers and explanations (uses owned endpoints when signed in as a student).
- `/login`, `/register` — Better Auth email/password and optional Google sign-in; authenticated role-aware redirect to the matching dashboard.
- `/admin` — role-protected admin console. `/admin` overview, `/admin/questions` and question editor, `/admin/academics` custom subject/chapter creation in the editor, `/admin/profile`, notification bell/search are DB-backed; remaining auxiliary workshop pages render the persisted workspace snapshot/sample content.
- `/dashboard/student` — role-protected student dashboard. Overview statistics/ranking, `/dashboard/student/profile`, `/dashboard/student/notifications`, notification bell/search are DB-backed; remaining auxiliary workspace pages render the persisted workspace snapshot/sample content.
- `/api/auth/[...all]` — Better Auth route handler.
- `/api/backend/[...path]` — same-origin BFF for protected admin/student APIs. It verifies the Better Auth session and role, allowlists paths matching `(admin|student)/<segment>(/<24-hex-id>)?`, forwards `API_INTERNAL_TOKEN` + `X-User-*` headers, caps bodies at 600,000 bytes, and proxies with `no-store`.
- `/api/profile` — authenticated profile GET/PUT proxy to the role-specific backend profile API; on PUT it also syncs the Better Auth user name/image so the header/user menu updates immediately (20,000-byte cap).
- `/api/profile/image` — authenticated multipart image upload proxy to ImgBB using server-only `IMGBB_API_KEY` (JPEG/PNG/WebP/GIF/AVIF up to 5 MB).
- `/api/exams/[...path]` — same-origin proxy for public instant exam options/suggestions/create/fetch/submit with a strict path allowlist and body cap; attaches internal auth headers when a Better Auth session exists so signed-in attempts can be attributed.
- `/api/ai/chat` — same-origin AI proxy to the Express API with a 120,000-byte body cap.
- `/about`, `/privacy-policy` — public About Us and Privacy Policy pages linked from footer/sitemap.
- `/notes` — authenticated Notes & PDF Library with URL-synced search/filters, inline preview, download; `/admin/materials` admin upload/manager; `/dashboard/student/materials` student library.
- `/manifest.webmanifest` + `/sw.js` + `/offline.html` — PWA manifest, production-only service worker (never caches private/auth/API routes), offline fallback and install/update UX.
- `/robots.txt` disallows `/admin`, `/dashboard`, `/api/`, `/login`, `/register`; `/sitemap.xml` lists home, `/question-bank`, `/practice`, `/examinations`, `/notes`, `/about` and `/privacy-policy`.

Web environment variables (see `web/.env.example`):

- `NEXT_PUBLIC_SITE_URL` — public site origin used for auth callbacks, canonical URLs, metadata, and sitemap.
- `NEXT_PUBLIC_API_URL` — public API base URL used by the browser (defaults to `http://localhost:5000`).
- `API_URL` — optional server-side API base URL override for the BFF/proxies (defaults to `NEXT_PUBLIC_API_URL`).
- `API_INTERNAL_TOKEN` — server-only internal secret (minimum 32 characters) matching `api/.env`; never expose to the browser.
- `BETTER_AUTH_SECRET` — required; generate a long random value.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` — optional Google OAuth credentials.
- `MONGODB_URI`, `DB_NAME` — Better Auth MongoDB connection (`DB_NAME=shunno` by default).
- `IMGBB_API_KEY` — server-only ImgBB API key for local profile image uploads; never expose to the browser.

For local Google OAuth, register `http://localhost:3000/api/auth/callback/google` in Google Cloud. Email verification, password reset and account lifecycle controls are not implemented yet.

Web scripts:

- `npm run dev` — start the development server
- `npm run lint` — run ESLint
- `npm run typecheck` — TypeScript checks
- `npm run build` — create a production build
- `npm start` — run the production server

Better Auth also accepts native Expo origins (`shunno://`, `shunno://*`, `exp://`, `exp://*`) through the `@better-auth/expo` plugin for the mobile app.

## Mobile app setup (`mobile-app/`)

See [docs/mobile-app.md](docs/mobile-app.md) for screens, auth/data flow, release configuration, signing, Play Store readiness and APK distribution.

```powershell
cd mobile-app
npm install
Copy-Item .env.example .env   # set API/web origins reachable by the device/emulator
npm run start
```

- `EXPO_PUBLIC_API_URL` — Express API origin (Android emulator `http://10.0.2.2:5000`, iOS simulator `http://localhost:5000`).
- `EXPO_PUBLIC_WEB_URL` — Next.js origin used for Better Auth and BFF/proxies (Android emulator `http://10.0.2.2:3000`, iOS simulator `http://localhost:3000`; physical devices need a LAN IP or HTTPS URL).
- `EXPO_PUBLIC_GOOGLE_AUTH_ENABLED` — set `true` only when Google OAuth is configured on the web server.

Scripts: `npm run start`, `npm run android`, `npm run ios`, `npm run typecheck`, `npm run lint`, `npm run export:android`, `npm run export:ios`. Release profiles live in `mobile-app/eas.json` (`development`, `preview` APK, `production` AAB). No APK/AAB has been built, signed or published yet; EAS credentials and a Play Console listing are required.

## Known limitations and honest notes

- **ImgBB live upload:** the application-side upload flow (session check, 5 MB/type validation, server-only API key, ImgBB request, error handling, URL persistence) is implemented and verified with invalid/unauthorized inputs, but a successful live ImgBB upload could not be verified in this environment: ImgBB responded with HTTP 400 code 103 ("You have been forbidden to use this website."). Users can still paste a direct image URL. Do not treat the live upload as verified until confirmed from a network where ImgBB accepts requests.
- **Auxiliary workspace pages:** admin/student pages such as admin announcements, moderation, students management, results, analytics, audit logs, team, settings, and student learning/performance/practice/questions/results/saved still use the per-user workspace snapshot with seeded/sample content. Requirement-specific surfaces (overview, admin questions, custom academics, admin materials, profiles, notifications, search, student stats, owned exams, Notes & PDF materials at `/notes`, `/admin/materials`, and `/dashboard/student/materials`) use real MongoDB-backed APIs.
- **Native release artifacts:** `mobile-app/` passes typecheck, lint and Android JS export, and release config exists, but no APK/AAB/IPA has been built, signed, uploaded to Google Play, or distributed via GitHub Releases/website in this environment. `expo-doctor` could not complete its online Expo API check due to network restrictions. Mobile admin scope is read-only overview/review plus shared profile/notifications/search; full admin management remains web-only. Advanced 3D animations are not implemented (native transitions/animations are).
- **PWA runtime checks:** manifest/service worker/offline fallback compile and are wired into the Next.js layout; full Lighthouse/install-prompt verification and deployed HTTPS caching checks were not re-run in this cycle.
- **Not implemented yet:** admin-authored/scheduled exams with published results, password reset, email verification, account suspension/deletion (required before Play Store release if account creation is enabled), audit logging for sensitive admin actions, and scheduled cleanup/retention for expired exam sessions.

## Documentation

- [Requirements](docs/requirements.md) — current requirements baseline and honest pending items.
- [Architecture](docs/architecture.md) — implemented API, BFF, integrations and web architecture.
- [API Documentation](docs/api-documentation.md) — API v1 contract, auth, filters, envelopes and health endpoints.
- [Database Design](docs/database-design.md) — MongoDB collections, indexes and data ownership.
- [Security](docs/security.md) — authentication, internal BFF/API auth, secrets and pending security work.
- [Project Structure](docs/project-structure.md) — current repository layout.
- [Development Progress](docs/development-progress.md) — completed, verified and pending work with the requirements completion table.
- [Mobile App & PWA](docs/mobile-app.md) — native app architecture, auth/data flow, release/signing and Play Store checklist.
- Reference documents (read-only): `docs/bluprint.md`, `docs/blueprint_2.md`, `docs/requirements-bangla.md`.
