# SHUNNO — Security

**Status:** Baseline controls are implemented in `web/` (Better Auth incl. Expo plugin for native origins, server route guards, same-origin BFF with session/role checks, dedicated profile/exam/AI/notes proxies, server-only secrets, noindex on private routes, conservative PWA service worker), `api/` (Helmet, restricted CORS, request IDs, strict Zod validation, conditional body limits, structured logs, internal token + role RBAC for admin/student APIs, optional auth on public exam routes, answer-key redaction, AI rate limiting, PDF validation), and `mobile-app/` (SecureStore session cookie, no server secrets in the bundle, same BFF/API RBAC boundary). Remaining production hardening, account lifecycle features, broader rate limiting, audit logging and live ImgBB verification are pending.

## Secret exposure remediation

- A real-looking `JWT_SECRET` value was previously present in tracked `web/.env.example`. It was removed; the file contains placeholders only.
- Treat the previously exposed value as compromised: rotate/revoke it externally, store the replacement only in deployment secrets/local `.env`, and never reproduce the old value in docs, commits or chat. The repository does not currently use a `JWT_SECRET` variable in code.
- `.env` files are git-ignored. Keep real values out of tracked files, logs, screenshots and chat. Never print `API_INTERNAL_TOKEN`, `GEMINI_API_KEY`, `IMGBB_API_KEY`, OAuth secrets, cookies or auth secrets.

## Environment variables

`web/`:

- `NEXT_PUBLIC_SITE_URL` — public site origin used for Better Auth base/trusted origin, metadata and sitemap.
- `NEXT_PUBLIC_API_URL` — public API base URL (defaults to `http://localhost:5000`); exposed to the browser by design.
- `API_URL` — optional server-side API base URL override for BFF/proxies.
- `API_INTERNAL_TOKEN` — server-only shared secret (min 32 chars) matching `api/.env`; forwarded as a bearer token by server routes. Never expose to the browser or prefix with `NEXT_PUBLIC_`.
- `BETTER_AUTH_SECRET` — required server secret; generate a long random value and rotate if exposed.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` — server-side Google OAuth credentials; Google sign-in is enabled only when both exist.
- `MONGODB_URI`, `DB_NAME` — database credentials/name (use a least-privilege database user).
- `IMGBB_API_KEY` — server-only ImgBB key used exclusively by `/api/profile/image`; never expose to the browser or prefix with `NEXT_PUBLIC_`.

`api/`:

- `NODE_ENV`, `PORT`, `LOG_LEVEL`, `CLIENT_ORIGIN`, `MONGODB_URI`, `DB_NAME`.
- `API_INTERNAL_TOKEN` — shared secret for protected APIs (min 32 chars; empty treated as unset). Unset → `503 AUTH_NOT_CONFIGURED`; wrong → `401`.
- `GEMINI_API_KEY` — server-only Gemini key (min 10 chars; empty treated as unset). Unset → `503 AI_NOT_CONFIGURED`.
- `GEMINI_AI_MODEL` (default `gemini-3.5-flash-lite`), `GEMINI_AI_FALLBACK_MODEL` (default `gemini-3.6-flash`).
- `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_BUCKET_NAME` — server-only PDF storage configuration for the Notes module; never expose the secret key to browsers or `NEXT_PUBLIC_*`.

`mobile-app/`:

- `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_WEB_URL`, `EXPO_PUBLIC_GOOGLE_AUTH_ENABLED` — public origins/feature flag only; these values are embedded in the JS bundle.
- Never place `API_INTERNAL_TOKEN`, `BETTER_AUTH_SECRET`, Gemini/ImgBB/Supabase keys, OAuth secrets or service credentials in `mobile-app/` or any `EXPO_PUBLIC_*` variable. The app holds only the user's Better Auth session cookie in `expo-secure-store`.
- Configuration is validated at startup by Zod (`api/src/config/env.ts`); invalid configuration fails fast with field names only, not values. `MONGODB_URI` is optional at boot so liveness works without a database; DB routes return `503 DATABASE_NOT_CONFIGURED` when absent.

## Authentication and sessions (web)

- Better Auth handles email/password and optional Google OAuth. Passwords use Better Auth's default scrypt hashing with 8–128 character bounds.
- Email verification, password reset, account suspension/deletion and admin provisioning are not implemented yet.
- Sessions live in MongoDB with 7-day expiration; handler at `/api/auth/[...all]`.
- Better Auth stores a server-controlled `role` (`student` default; `admin` allowed) with `input: false`, so clients cannot set it during registration.
- Google callback path is `/api/auth/callback/google`; register matching local/production URLs in Google Cloud.
- Native app auth: `web/src/lib/auth.ts` enables `@better-auth/expo` and trusts `shunno://`, `shunno://*`, `exp://`, `exp://*` in addition to the site origin. The mobile client uses `expoClient` with `expo-secure-store`; sessions remain server-side Better Auth sessions, and protected calls rely on the same web BFF/proxy role checks. Restrict trusted origins if the app scheme/package changes.
- `robots.ts` disallows `/admin`, `/dashboard`, `/api/`, `/login`, `/register`; private/auth routes set noindex metadata. This is discoverability hygiene, not access control.
- **PWA service worker:** `web/public/sw.js` handles only same-origin GET requests; it never caches `/admin`, `/dashboard`, `/login`, `/register` or `/api` and never intercepts cross-origin traffic. Public navigation responses are cached in a bounded cache (24 entries) with network-first behavior and offline fallback; hashed static assets/icons are cache-first. Registration happens only in production builds and update prompts skip waiting only on user action.
- Workspace snapshots and requirement-specific dashboard data are scoped to the authenticated user id forwarded by the BFF; profile, notifications, owned exams and stats never accept a client-supplied owner id.

## Authorization boundary (web BFF/proxies + API)

```text
Browser → BFF /api/backend/(admin|student)/<segment>(/<24-hex-id>)?
        → verify Better Auth session via auth.api.getSession()
        → verify role matches admin/student path
        → forward Authorization: Bearer API_INTERNAL_TOKEN + X-User-Id/Role/Email
        → Express requireInternalAuth (timingSafeEqual) → requireRole → service

Browser → /api/profile (session-verified) → role-specific profile API; syncs Better Auth name/image
Browser → /api/profile/image (session-verified) → ImgBB with server-only IMGBB_API_KEY
Browser → /api/exams/* (optional session) → public instant-exam API; internal auth attached when signed in
Browser → /api/ai/chat → public AI API with body cap
Browser → /api/notes*, /api/admin/notes* (session-verified) → Express Notes API (admin role for admin routes)

Native app → authClient (expoClient + SecureStore) → web Better Auth /api/auth/*
Native app → public Express /api/v1/* directly
Native app → web BFF/proxies with cookie from authClient.getCookie() → same role checks → Express RBAC
```

- **UI guards:** `web/src/app/admin/layout.tsx` and `web/src/app/dashboard/layout.tsx` check the server session and role, redirecting unauthenticated users to `/login` and wrong-role users to the counterpart dashboard. Under `cacheComponents` these redirects stream as `NEXT_REDIRECT`; they are UX only, not the security boundary.
- **BFF (`web/src/app/api/backend/[...path]/route.ts`):** accepts only paths matching `(admin|student)/[a-z0-9-]+` optionally followed by a 24-hex ObjectId (`404` otherwise), mapped to `/api/v1/<path>`. Returns `401` without a valid session, `403` on role mismatch, `500 AUTH_UNAVAILABLE` if session lookup fails, `500 AUTH_NOT_CONFIGURED` if `API_INTERNAL_TOKEN` is missing, `413` for bodies over 600,000 bytes (header or actual UTF-8 length), and `502 UPSTREAM_UNAVAILABLE` if upstream fails. Proxies with `cache: "no-store"`, forwards only internal auth/user/request headers and JSON content type.
- **Dedicated profile proxy (`/api/profile`):** requires session; caps body at 20,000 bytes; forwards to `/api/v1/(admin|student)/profile`; on successful PUT syncs Better Auth user name/image so the header reflects the saved profile. Profile API strict schema rejects unknown fields such as `email`/`role`.
- **Profile image proxy (`/api/profile/image`):** requires session; rejects missing `IMGBB_API_KEY` (`503 IMAGE_UPLOAD_NOT_CONFIGURED`), bodies over 5 MB + 512 KB overhead, missing/empty files, files over 5 MB and unsupported MIME types (allows JPEG/PNG/WebP/GIF/AVIF); uploads via ImgBB server-side and maps provider failures to `502 IMAGE_UPLOAD_FAILED` without exposing the key or provider details.
- **Exam proxy (`/api/exams/[...path]`):** strict allowlist for `instant`, `instant/options`, `instant/suggestions`, `instant/:id`, `instant/:id/submit`; GET/POST only; 100,000-byte body cap. If a Better Auth session exists it attaches internal auth headers so the API attributes ownership; anonymous requests work without credentials. The browser never receives the internal token.
- **AI proxy (`/api/ai/chat`):** POST only; 120,000-byte body cap; forwards request id and client IP to the API; does not require auth (public assistant) and does not expose the Gemini key.
- **API (`api/src/middlewares/internal-auth.ts`):** requires configured `API_INTERNAL_TOKEN`; validates `Authorization: Bearer <token>` with `timingSafeEqual`; requires `X-User-Id` (non-empty, max 128 chars) and `X-User-Role` (`admin`/`student`); `requireRole` enforces admin vs student routes (`403`). `optionalInternalAuth` allows public exam routes to parse valid ownership when headers exist without rejecting anonymous callers.
- **Protected scope:** `/api/v1/admin/*` (dashboard, overview, questions, academics, profile, notifications, search) and `/api/v1/student/*` (dashboard, exams, stats, profile, notifications, search). Public academic, question-bank, practice, public instant-exam and AI routes are intentionally unauthenticated.
- **Owned exam access:** sessions with `ownerId` reject other users and anonymous callers with `403 FORBIDDEN` on fetch/submit; submission attributes an anonymous session to the caller and preserves an existing owner.

## API hardening (api)

- **Headers:** Helmet defaults apply (including CSP and `X-Content-Type-Options: nosniff`); `X-Powered-By` disabled.
- **CORS:** origins checked against `CLIENT_ORIGIN`; disallowed origins receive no `Access-Control-Allow-Origin`. Allowed headers include `Content-Type`, `Authorization`, `X-Request-Id`, `Idempotency-Key`; `X-Request-Id` exposed. Internal headers are sent server-to-server only.
- **Request IDs:** validated client IDs echoed; otherwise UUIDs generated; propagated to logs and error envelopes.
- **Input validation:** Zod schemas are strict (unknown query/body fields rejected) with search limits (max 100 chars), ObjectId checks, regex escaping, bounded options/answers/messages and role-specific workspace schemas. User/record ownership is taken from forwarded auth, never from client bodies.
- **Payload limits:** 100kb default JSON, 512kb only exact dashboard paths; oversized requests return `413 PAYLOAD_TOO_LARGE`. BFF caps at 600,000 bytes; profile 20,000; exams 100,000; AI 120,000.
- **Error handling:** unexpected errors return a generic `500` envelope without stack traces or internal details; logs record request ID, route and stack server-side only.
- **Public answer secrecy:** `correctAnswer` and `explanation` are excluded by MongoDB projection and DTO allowlist on public question endpoints. Practice question listings and active instant exam sessions expose only public DTOs; `answerKey` stays server-side. Correct answers/explanations appear only in submitted exam review data and the dedicated `POST /api/v1/practice/questions/:id/answer` review response. Student search returns redacted question fields; admin overview recent questions omit answers/explanations.
- **Instant exam integrity:** selection, timing (`startedAt`/`expiresAt`), exact-set scoring, idempotent submission and expiry (`expiresAt + 30s` → `410 EXAM_EXPIRED`) are server-side. Client timers are display/auto-submit UX only.
- **Notifications:** reads/updates/deletes always filter by `userId` + `role` from internal auth; hrefs must be relative in-app paths; duplicate event notifications are prevented by user-scoped sparse unique `dedupeKey`. Dispatch failures are logged without failing the primary action.
- **SHUNNO AI:** public endpoint validates message count/length and last-message role, keeps the Gemini key server-side, and applies an in-memory 30 requests/minute per-IP limit (`429 RATE_LIMITED`).
- **Rate limiting caveat:** the AI limiter is in-memory (per process, resets on restart) and trusts `request.ip`; only anonymous exam/BFF rate limiting is not yet covered beyond Better Auth's auth-route rate limits.
- **Notes PDFs:** authenticated users can list/detail/download notes; admin-only creation/update/delete validates PDF MIME, `%PDF-` magic bytes, filename sanitization and the 20 MB limit. Storage paths are never exposed in DTOs and the Supabase secret key stays server-side.

## Dashboard content boundary

- `/admin` and `/dashboard/student` are role-protected and persist workspace snapshots per user in `admin_dashboards` / `student_dashboards`.
- **Requirement-specific surfaces:** admin overview/questions/academics/materials, student stats/owned exams, profiles, notifications, search and Notes & PDF library use real MongoDB-backed APIs. Auxiliary workspace pages remain seeded/sample content and must not be described as production-managed workflows.
- **Mobile/PWA boundary:** the native app and PWA use the same protected endpoints and role checks; neither bypasses the BFF/API RBAC. Mobile admin screens cover the DB-backed overview/recent submissions only.
- `/question-bank`, `/practice` and public `/examinations` call the public API and never fetch answer keys/explanations before review.

## Known limitations

- **ImgBB live upload:** application-side validation, auth and error handling are implemented and verified, but a successful live upload could not be verified here because ImgBB returned HTTP 400 code 103 ("You have been forbidden to use this website."). URL-based image entry works as an alternative.
- **Account lifecycle:** no password reset, email verification policy, suspension/deletion or admin provisioning workflow yet.
- **Rate limiting / audit:** no rate limiting on anonymous instant exams, profile/image upload, or BFF/dashboard endpoints beyond Better Auth auth-route limits; sensitive admin actions are not audit-logged (workspace audit logs are sample data).
- **Ops:** expired exam-session cleanup/retention, HTTPS/HSTS and secure cookie review for production, dependency/security scanning, CI security checks and backup/restore verification remain pending. Native release signing/Play Store Data Safety & Closed Testing are documented in `docs/mobile-app.md` but not executed yet.
