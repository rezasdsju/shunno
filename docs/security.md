# SHUNNO — Security

**Status:** Baseline controls are implemented in `web/` (Better Auth, server route guards, same-origin BFF with session/role checks, secret handling, noindex on private routes) and `api/` (Helmet, restricted CORS, request IDs, validation, conditional body limits, structured logs, shared internal token + role guard for dashboard APIs, answer-key redaction). Remaining production hardening, account lifecycle features, rate limiting beyond Better Auth, and audit logging are pending.

## Secret exposure remediation

- A real-looking `JWT_SECRET` value was previously present in the tracked `web/.env.example`. It has been removed; the file now contains placeholders only.
- Treat the previously exposed value as compromised: rotate/revoke it in the affected provider, replace it with a newly generated secret stored only in the deployment secret manager/local `.env`, and do not reuse it. Do not reproduce the old value in docs, commits, or chat.
- This repository currently does not use a `JWT_SECRET` variable in code. Environment examples for `api/` and `web/` list only variables the code actually reads.
- `.env` files are git-ignored. Keep real values out of tracked files, logs, and screenshots. Never print local `API_INTERNAL_TOKEN` values.

## Environment variables

`web/`:

- `NEXT_PUBLIC_SITE_URL` — public site origin; also used for Better Auth base/trusted origin, metadata, and sitemap.
- `NEXT_PUBLIC_API_URL` — public API base URL (defaults to `http://localhost:5000`); exposed to the browser by design.
- `API_URL` — optional server-side API base URL override for the BFF (defaults to `NEXT_PUBLIC_API_URL`).
- `API_INTERNAL_TOKEN` — server-only shared secret (minimum 32 characters) matching `api/.env`; forwarded by the BFF as a bearer token. Never expose to the browser or prefix with `NEXT_PUBLIC_`.
- `BETTER_AUTH_SECRET` — required server secret; generate a long random value and rotate if exposed.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` — server-side Google OAuth credentials; Google sign-in is enabled only when both are present.
- `MONGODB_URI`, `DB_NAME` — database credentials and database name (use a least-privilege database user).

`api/`:

- `NODE_ENV`, `PORT`, `LOG_LEVEL`, `CLIENT_ORIGIN` (comma-separated allowed browser origins), `MONGODB_URI`, `DB_NAME`.
- `API_INTERNAL_TOKEN` — shared secret for dashboard API calls (minimum 32 characters; empty treated as unset). When unset, dashboard routes return `503 AUTH_NOT_CONFIGURED`; when wrong, `401`.
- Configuration is validated at startup by Zod (`api/src/config/env.ts`); invalid configuration fails fast with field names only, not values.
- `MONGODB_URI` is optional at boot so liveness endpoints work without a database; database routes return `503 DATABASE_NOT_CONFIGURED` when it is absent.

## Authentication and sessions (web)

- Better Auth handles email/password and optional Google OAuth. Passwords use Better Auth's default scrypt hashing with an 8-character minimum and 128-character maximum.
- Email verification, password reset, and profile/account management are not implemented yet.
- Sessions are stored in MongoDB with a 7-day expiration and are managed by Better Auth; the app's auth handler is `/api/auth/[...all]`.
- Better Auth stores a server-controlled `role` (`student` by default; `admin` allowed) with `input: false`, so clients cannot set it during registration.
- The Google callback path is `/api/auth/callback/google`; register the matching local/production URL in Google Cloud.
- `robots.ts` disallows `/admin`, `/dashboard`, `/api/`, `/login`, and `/register`; admin, dashboard, auth, and exam-session layouts set noindex metadata. This is discoverability hygiene, not access control.

## Dashboard authorization boundary (web BFF + API)

```text
Browser → BFF /api/backend/(admin|student)/<segment>
        → verify Better Auth session via auth.api.getSession()
        → verify role matches admin/student path
        → forward Authorization: Bearer API_INTERNAL_TOKEN + X-User-Id/Role/Email
        → Express requireInternalAuth (timingSafeEqual) → requireRole → dashboard service
```

- **UI guards:** `web/src/app/admin/layout.tsx` and `web/src/app/dashboard/layout.tsx` check the server session and role, redirecting unauthenticated users to `/login` and wrong-role users to the counterpart dashboard. Under `cacheComponents` these redirects stream as `NEXT_REDIRECT`; they are UX only and must not be treated as the security boundary.
- **BFF (`web/src/app/api/backend/[...path]/route.ts`):** only paths with exactly two segments matching `(admin|student)/[a-z0-9-]+` are accepted (`404` otherwise), mapped to `/api/v1/<path>`. It returns `401` without a valid session, `403` on role mismatch, `500 AUTH_UNAVAILABLE` if session lookup fails, `500 AUTH_NOT_CONFIGURED` if `API_INTERNAL_TOKEN` is missing, and `413` for bodies over 600,000 bytes (content-length or actual UTF-8 byte length). It proxies with `cache: "no-store"`, forwards only the internal auth/user/request headers and JSON content type, and returns `502` if the upstream is unreachable.
- **API (`api/src/middlewares/internal-auth.ts`):** requires `API_INTERNAL_TOKEN` configured in API config; validates `Authorization: Bearer <token>` with constant-time comparison; requires `X-User-Id` (non-empty, max 128 chars) and `X-User-Role` (`admin`/`student`); treats the authenticated user id as the MongoDB `_id` for workspace state; `requireRole` enforces admin vs student route ownership (`403` on mismatch).
- **Scope:** this protects only dashboard workspace persistence. Public academic/exam routes are intentionally unauthenticated, and no end-user-authenticated API exists yet.

## API hardening (api)

- **Headers:** Helmet defaults apply (including CSP, `X-Content-Type-Options: nosniff`), and `X-Powered-By` is disabled.
- **CORS:** origins are checked against `CLIENT_ORIGIN`; disallowed origins receive no `Access-Control-Allow-Origin` header. Allowed headers include `Content-Type`, `Authorization`, `X-Request-Id`, and `Idempotency-Key`; `X-Request-Id` is exposed.
- **Request IDs:** validated client-provided IDs are echoed; otherwise UUIDs are generated. IDs propagate to logs and error envelopes.
- **Input validation:** Zod schemas are strict (unknown query parameters and body fields are rejected), limit search terms to 100 characters, validate ObjectId hex strings, and escape user search input before building regular expressions. Dashboard saves validate role-specific workspace shapes; admin/student rows are keyed by the forwarded `X-User-Id` rather than trusting a client-supplied body id.
- **Payload limits:** JSON bodies are limited to 100kb by default and 512kb only on the exact dashboard paths; oversized requests return `413 PAYLOAD_TOO_LARGE`. The BFF caps proxied bodies at 600,000 bytes.
- **Error handling:** unexpected errors return a generic `500` envelope without stack traces or internal details; error logs record request ID, route, and stack server-side only.
- **Public question/answer secrecy:** `correctAnswer` and `explanation` are excluded by MongoDB projection and omitted by the public DTO allowlist. Instant exam active sessions snapshot only public DTO questions; the stored `answerKey` is never included in active session views. Correct answers/explanations appear only in submitted review data (`result.answers`).
- **Instant exam integrity:** question selection, timing (`startedAt`/`expiresAt`), exact-set scoring, idempotent submission, and expiry (`expiresAt + 30s` → `410 EXAM_EXPIRED`) are server-side. Client timers are synchronized from `serverTime`/`expiresAt` only for display and auto-submit UX.
- **Surface:** the only write endpoints are dashboard workspace PUTs and anonymous instant exam create/submit. No admin domain mutation endpoints exist yet.

## Dashboard content boundary

- `/admin` and `/dashboard/student` are role-protected and persist their workspace snapshot per user through the BFF/API into `admin_dashboards` / `student_dashboards`.
- Their domain content remains seeded/sample workspace data; it is not a production-managed academic/exam/material/audit service. Do not describe those workflows as production-implemented.
- `/question-bank` and `/examinations` call the public API and never fetch answer keys/explanations before review.

## Pending security work

- Account lifecycle controls (suspension/deletion), password reset, profile/account management, and email ownership verification policy.
- Admin account provisioning/assignment workflow and production admin permissions.
- Rate limiting for anonymous instant exam creation/submission and BFF/dashboard endpoints (Better Auth has its own database-backed rate limit for auth routes).
- Expired exam-session cleanup/retention and optional account ownership/result history.
- Audit logging for sensitive admin/account actions (workspace audit logs are currently sample data only).
- HTTPS/HSTS and secure cookie review for production, dependency scanning, CI security checks, and backup/restore verification.
