# SHUNNO Engineering Instructions

## Product context

- SHUNNO is an educational platform covering a question bank, online examinations, practice tests, and study materials with Student and Administrator roles and Bangla/English support.
- `docs/bluprint.md` and `docs/blueprint_2.md` are read-only reference blueprints. `docs/requirements-bangla.md` is also read-only reference requirements. Do not modify them. Use them for product direction; document only what is actually implemented in the other docs.
- The repository has three standalone npm packages: `api/` (Express.js + TypeScript + MongoDB), `web/` (Next.js App Router + TypeScript + Tailwind CSS + shadcn/ui + Better Auth), and `mobile-app/` (React Native + Expo + TypeScript). pnpm workspaces are not initialized.
- Implemented product surfaces today:
  - Public API-backed Question Bank (`/question-bank`) with subject and subject+chapter filters.
  - Public server-scored Instant Examinations (`/examinations`, `/examinations/[sessionId]`); signed-in students use the authenticated student-owned exam endpoints through the BFF so attempts feed dashboard stats/ranking.
  - Public Practice (`/practice`) with subject/chapter selection, up to 10 random questions per page, individual answer review, and Load More.
  - Public SHUNNO AI assistant (Gemini primary/fallback model) available from navbar, mobile menu, home page, and footer.
  - Home page with hero auth-aware dashboard/create-account CTA, DB-driven personalized exam suggestions after the hero, feature/how-it-works/CTA sections, and shared footer.
  - Better Auth login/register (email/password + optional Google) and Bangla/English message catalogs.
  - Role-protected Admin Console (`/admin`) and Student Dashboard (`/dashboard/student`) with real DB-backed APIs for admin overview, admin question CRUD (with optional native Web Speech API voice-to-text for Question/Options/Explanation in `bn-BD`/`en-US`), custom subject/chapter creation, profiles, notifications, search, student overview exam statistics/ranking, student-owned exam attempts, Notes & PDF Management (Supabase Storage + MongoDB metadata), and dashboards.
  - Public info pages: About Us (`/about`) and Privacy Policy (`/privacy-policy`) linked from the footer and sitemap.
  - Notes & PDF Library (`/notes`, `/admin/materials`, `/dashboard/student/materials`) with Express API, Supabase Storage PDF files, MongoDB `notes` metadata, URL-synced server-side search/filters, inline PDF preview, and download tracking.
  - Government Job Preparation → English content in MongoDB: 15 chapters and 60 published MCQs (4 options, correct answers, EN/BN explanations).
  - Web PWA support (`web/src/app/manifest.ts`, `web/public/sw.js`, `web/public/offline.html`, `web/src/components/pwa/pwa-manager.tsx`): installable manifest, conservative service worker registered only in production, offline fallback page, update toast and install prompt; never caches private/auth/API routes.
  - Native mobile app (`mobile-app/`, React Native + Expo + TypeScript + Expo Router): tabs for Home, Questions, Practice, Exams and Library (Notes); stack screens for auth, exam runner/result, note detail/download, profile (theme/language/image upload), notifications, search, SHUNNO AI and admin overview. Uses the same Better Auth server, BFF/API endpoints, theme defaults (dark), Bangla/English catalogs and data. Mobile admin scope is read-only overview/review plus shared profile/notifications/search; full admin management remains web-only. Release configuration exists (`app.json`, `eas.json`), but no APK/AAB has been built, signed or published.
- Auxiliary admin/student workspace pages inherited from the blueprint (for example admin academic tree/exams, announcements, team, audit logs, settings, some student workspace pages) still render the per-user workspace snapshot and seeded/sample workspace content. Do not describe those specific auxiliary pages as production-managed domain workflows. Notes & PDF management (`/notes`, `/admin/materials`, `/dashboard/student/materials`) is DB-backed.

## Non-negotiable rules

- Never commit or push to GitHub unless the user explicitly instructs otherwise. Leave changes in the working tree.
- Never put real credentials or secrets in tracked files, docs, chat, or examples. Copy local `.env` files from `.env.example` and fill values locally. `.env` files are git-ignored. Never print local `API_INTERNAL_TOKEN`, Gemini, ImgBB, OAuth, or auth secret values in logs or chat.
- Do not treat workspace/sample data as production domain workflows. The `/admin` console and `/dashboard/student` dashboard persist a per-user workspace snapshot through the BFF/Express API, and their requirement-specific surfaces (overview, questions, academics, profiles, stats/ranking, notifications, search, owned exams) use real MongoDB-backed APIs. Remaining auxiliary workspace pages remain seeded/sample data.
- API authentication/RBAC uses the web BFF to verify the Better Auth session and role, then forward the shared internal bearer token plus `X-User-Id`, `X-User-Role`, and optional `X-User-Email`; Express verifies the token and enforces route roles (`admin` or `student`). Protected APIs include dashboard snapshots, admin questions/academics/overview/search/profile/notifications, and student stats/exams/profile/notifications/search. Public academic, question-bank, practice, public instant-exam, suggestion, and AI endpoints are intentionally unauthenticated. Do not widen the BFF allowlist, expose `API_INTERNAL_TOKEN` to the browser, or claim end-user API authentication beyond this boundary.
- Native mobile authentication uses the same Better Auth server through `@better-auth/expo` (`expoClient` with `expo-secure-store`) against `EXPO_PUBLIC_WEB_URL`; the web Better Auth config registers the `expo()` plugin and trusts `shunno://`, `shunno://*`, `exp://`, `exp://*`. Protected mobile calls go to the web BFF/proxies with the stored session cookie obtained from `authClient.getCookie()`. Never ship `API_INTERNAL_TOKEN`, Gemini, ImgBB, OAuth or auth secrets in `mobile-app/` or `EXPO_PUBLIC_*` variables. Keep the service worker from caching `/admin`, `/dashboard`, `/login`, `/register` and `/api` paths.
- Never expose `correctAnswer`, `explanation`, or `answerKey` in public question payloads or active instant-exam session payloads. Correct answers and explanations may appear only in review data: submitted instant-exam results and the dedicated Practice per-question answer-review endpoint (`POST /api/v1/practice/questions/:id/answer`). Keep projection and DTO allowlist redaction in place.

## Engineering principles

- Always follow industry-standard software engineering best practices.
- Prioritize clean, maintainable, scalable, secure, efficient, and well-tested code.
- Avoid unnecessary complexity and overengineering.
- Keep changes incremental and in the style of the surrounding code. Do not delete or overwrite unfamiliar work without investigating it first.

## UI/UX guidelines

- Use your own judgment to make UI/UX design decisions based on the project context. Choose shared or separate Light/Dark theme styles wherever appropriate, following modern design principles and maintaining consistency, accessibility, and visual quality. Make independent decisions without treating any specific styling approach as mandatory.
- Keep public navigation and CTAs pointing only to implemented routes, or clearly label placeholders as such. Support both English and Bangla copy through the message catalogs; keep the base, admin, and student catalogs synchronized when adding copy.
- Dashboard access is enforced in both the UI layouts (`web/src/app/admin/layout.tsx`, `web/src/app/dashboard/layout.tsx`) and the BFF/API (the UI redirect is UX; the BFF/API check is the security boundary). Keep role mapping consistent through `web/src/lib/roles.ts`.

## API conventions

- Public API endpoints live under `/api/v1`; the root `GET /` status message stays compatible. Use plural route files named `*.routes.ts`.
- Successful list responses use `{ "data": [...], "meta": { ... } }`; detail responses use `{ "data": { ... } }` (notification lists use `meta.total`/`meta.unreadCount`). Errors use `{ "error": { "code", "message", "requestId", "details?" } }`. Preserve `X-Request-Id` response headers.
- Validate request input with Zod and reject unknown query parameters/body fields. Keep request handling in services, with controllers as thin HTTP adapters and explicit DTO mappers for public output.
- Dashboard workspace APIs are `GET/PUT /api/v1/admin/dashboard` and `GET/PUT /api/v1/student/dashboard` with `{ state }` bodies. Workspace state is stored per user (`_id` = user id) in `admin_dashboards` / `student_dashboards`; strict role-specific schemas enforce allowed arrays/objects. Update both API schema/store types and client seed/store when the workspace shape changes.
- Practice APIs are public: `GET /api/v1/practice/options`, `GET /api/v1/practice/questions` (max 10 per page, random selection, `exclude` support), `POST /api/v1/practice/questions/:id/answer` (returns correct indexes and explanation for that question).
- Public instant exams are server-authoritative in `exam_sessions`: `GET /api/v1/exams/instant/options`, `GET /api/v1/exams/instant/suggestions`, `POST /api/v1/exams/instant`, `GET /api/v1/exams/instant/:id`, `POST /api/v1/exams/instant/:id/submit`. Authenticated student-owned attempts use `GET/POST /api/v1/student/exams` and `GET/PUT /api/v1/student/exams/:id`; submissions create role-specific notifications. Default duration is one minute per MCQ, customizable from 1 to 300 minutes; question count is 1 to 50. Scoring uses exact-set matching per question, submissions are idempotent, and a 30-second grace window applies before `410 EXAM_EXPIRED`. Never trust client-side scoring or timers.
- Admin question CRUD lives at `/api/v1/admin/questions` (admin RBAC); custom subject/chapter creation and lookup live at `/api/v1/admin/academics`; overview is `/api/v1/admin/overview`.
- Profiles use `GET/PUT /api/v1/admin/profile` and `GET/PUT /api/v1/student/profile`; the web profile BFF (`/api/profile`) also syncs Better Auth user name/image and image upload proxies to ImgBB via `/api/profile/image` using server-only `IMGBB_API_KEY`.
- Notifications are stored in MongoDB `notifications`, owned by `userId` + `role`: `GET /api/v1/(admin|student)/notifications?filter=all|unread`, `PUT` with `{ action: 'mark-all-read' }`, `PATCH /:id`, `DELETE /:id`. Events create notifications automatically (`exam_submission`, `exam_result`, `profile_updated`, `question_created`).
- Search APIs: `GET /api/v1/admin/search?q=` and `GET /api/v1/student/search?q=` (strict query length 1–100, role-protected; student search returns redacted questions plus own exams/notifications).
- Notes & PDF APIs: authenticated `GET /api/v1/notes`, `GET /api/v1/notes/options`, `GET /api/v1/notes/:id`, `GET /api/v1/notes/:id/file` (`?download=1` increments download count); admin-only `GET/POST /api/v1/admin/notes`, `GET/PATCH/PUT/DELETE /api/v1/admin/notes/:id`, `PUT /api/v1/admin/notes/:id/file`. PDFs are validated (`application/pdf`, `%PDF-` magic bytes, max 20 MB), stored in Supabase Storage (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_BUCKET_NAME`), with metadata in MongoDB `notes` (never exposing `storagePath` in DTOs).
- Security baseline in `api/src/app.ts`: Helmet, CORS allowlist from `CLIENT_ORIGIN`, structured request logs, disabled `X-Powered-By`, 100kb default JSON body limit, and a 512kb JSON limit only on the exact dashboard paths. The web BFF caps forwarded bodies at 600,000 bytes. The BFF allowed path shape is `/api/backend/(admin|student)/<segment>(/<24-hex-id>)?`.

## Verification

Run the relevant checks before reporting completion. On Windows PowerShell, chain commands with `; if ($LASTEXITCODE -eq 0) { ... }` rather than `&&`.

```powershell
# API
cd api
npm run typecheck; if ($LASTEXITCODE -eq 0) { npm test }; if ($LASTEXITCODE -eq 0) { npm run build }

# Web
cd web
npm run typecheck; if ($LASTEXITCODE -eq 0) { npm run lint }; if ($LASTEXITCODE -eq 0) { npm run build }

# Mobile
cd mobile-app
npm run typecheck; if ($LASTEXITCODE -eq 0) { npm run lint }; if ($LASTEXITCODE -eq 0) { npm run export:android }
```

- API tests use Node's test runner via `tsx`; unit tests may use fake collections. When a local MongoDB is configured (`api/.env`), also run a runtime smoke covering `/health/ready`, public `/api/v1/*` (question bank, practice, instant exams), internal auth/RBAC (`401`/`403`/`200`), custom academics/question CRUD, profiles, notifications/events, stats/ranking, search, overview, the BFF (`401`, path `404`, role checks), and web route renders/guards before reporting completion. Restart the API process after changing local `.env` so `API_INTERNAL_TOKEN` is loaded. Restore/clean up smoke test data and preserve baseline collections.
- Do not add dependencies unless they are necessary and justified.

## Documentation guidelines

- Treat all project documentation, including the root `AGENTS.md`, as living documents.
- Independently review documentation regularly and whenever project requirements, architecture, decisions, development practices, or implementation change.
- Update relevant documentation incrementally whenever necessary, based on actual project progress and context.
- Maintain `AGENTS.md` as the central source of project-wide instructions and engineering guidelines; update it whenever those instructions or guidelines evolve.
- Create additional documentation files only when they provide genuine value and are needed.
- Keep all documentation accurate, consistent, and synchronized with the actual codebase.
- Never document planned or incomplete features as implemented. Clearly separate completed work, in-progress work, and pending work.
- Avoid unnecessary updates, duplicated information, and excessive documentation.
- Make all necessary documentation decisions and updates autonomously without waiting for reminders or explicit instructions.
