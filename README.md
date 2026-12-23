# SHUNNO

SHUNNO is an educational platform for question banking, online examinations, practice tests, and study materials, with Student and Administrator roles and Bangla/English support.

> **Project status:** The API and web app implement public API-backed Question Bank and server-scored Instant Examinations, a complete home page with feature/how-it-works/CTA sections and a shared footer, and Better Auth email/password plus optional Google sign-in. The `/admin` console and `/dashboard/student` dashboard are role-protected and persist a per-user workspace snapshot through the web BFF and Express API to MongoDB; their domain content is still seeded/sample workspace data. Practice Tests, Study Materials workflows, profile/account management, and production domain workflows remain pending.

## Live

- Website: [shunno-uv.vercel.app](https://shunno-uv.vercel.app/)
- API base URL: [https://shunno-api.vercel.app/](https://shunno-api.vercel.app/)

## Product scope

- **Question Bank** — public browse/search of published practice questions. Confirmed question types: Single Choice, Multiple Choice, and True/False. Public responses never include answers or explanations.
- **Online Examinations** — `/examinations` builds an instant exam by subject or selected chapters, with 1–50 questions and customizable duration (default 1 minute per question, 1–300 minutes). The server snapshots questions without answer keys, scores submissions, supports idempotent submission, and returns correct answers/explanations only in the submitted review.
- **Practice Tests** — planned; no public Practice page or persisted practice engine is implemented.
- **PDF Library and Study Materials** — planned; no public Study Materials page is implemented.
- **Student accounts** — Better Auth email/password and optional Google sign-in at `/login` and `/register`. Email verification, password reset, and profile/account management are not implemented yet.
- **Roles** — Student (`student`, default) and Administrator (`admin`), stored as a server-controlled Better Auth field. Dashboard APIs enforce the role through the internal BFF/API boundary.
- **Dashboards** — `/admin` and `/dashboard/student` are role-guarded and persist per-user workspace snapshots through the BFF/API. Their feature data is sample workspace content, not production-managed academic/exam/material services.

## Technology stack

- Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui
- Express.js, TypeScript
- MongoDB
- Better Auth (email/password and Google OAuth)
- Standalone npm packages in `api/` and `web/`; pnpm workspaces are not initialized

## API setup

Requirements: Node.js 20 or newer and npm.

```powershell
cd api
npm install
Copy-Item .env.example .env  # fill local values; never commit .env
npm run dev
```

Open `http://localhost:5000/` — it returns `{ "message": "SHUNNO API is running" }` without requiring MongoDB. Database-backed endpoints require `MONGODB_URI` and `DB_NAME` (default `shunno`). Dashboard endpoints additionally require `API_INTERNAL_TOKEN` (minimum 32 characters) to match the value in `web/.env`.

Public endpoints:

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/` | API status message |
| GET | `/health` | Liveness check (no database required) |
| GET | `/health/ready` | Readiness check including MongoDB ping; returns 503 when unavailable |
| GET | `/api/v1/classes` | Paginated active classes |
| GET | `/api/v1/subjects` | Paginated active subjects |
| GET | `/api/v1/chapters` | Paginated active chapters |
| GET | `/api/v1/questions` | Paginated published public questions with filters |
| GET | `/api/v1/questions/:id` | Single public question |
| GET | `/api/v1/exams/instant/options` | Published subjects/chapters with answerable question counts |
| POST | `/api/v1/exams/instant` | Create a server-timed instant exam session |
| GET | `/api/v1/exams/instant/:id` | Fetch an active session (or a submitted session with review) |
| POST | `/api/v1/exams/instant/:id/submit` | Score/submit answers idempotently and return review |

Protected internal dashboard endpoints (require `Authorization: Bearer <API_INTERNAL_TOKEN>`, `X-User-Id`, and `X-User-Role`; the web BFF adds these after verifying the Better Auth session):

| Method | Endpoint | Role | Purpose |
| --- | --- | --- | --- |
| GET | `/api/v1/admin/dashboard` | `admin` | Read the admin workspace snapshot (`state` may be `null`) |
| PUT | `/api/v1/admin/dashboard` | `admin` | Save the admin workspace `{ state }` |
| GET | `/api/v1/student/dashboard` | `student` | Read the student workspace snapshot |
| PUT | `/api/v1/student/dashboard` | `student` | Save the student workspace `{ state }` |

Lists return `{ "data": [...], "meta": { ... } }`; errors return `{ "error": { "code", "message", "requestId", "details?" } }`. JSON bodies are limited to 100kb by default and 512kb on the exact dashboard paths. See [docs/api-documentation.md](docs/api-documentation.md).

API environment variables (see `api/.env.example`):

- `NODE_ENV`, `PORT` (default `5000`), `LOG_LEVEL`, `CLIENT_ORIGIN` (comma-separated allowed origins)
- `MONGODB_URI`, `DB_NAME` (default `shunno`)
- `API_INTERNAL_TOKEN` — shared internal secret (minimum 32 characters), same value as `web/.env`; leave empty only if dashboard routes are not used

API scripts:

- `npm run dev` — run with `tsx watch`
- `npm test` — run the API test suite
- `npm run typecheck` — TypeScript checks
- `npm run build` — compile to `dist/`
- `npm start` — run the compiled server
- `npm run indexes` — create the academic MongoDB indexes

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

- `/` — home page with responsive hero, feature cards, three-step "How it works" section, CTA panel, shared header/footer, metadata/JSON-LD, theme (Light/Dark), and language (বাংলা/English) controls.
- `/question-bank` — public API-backed question bank with search, difficulty/type filters, URL-synced state, loading/empty/error states, retry, and pagination. Answer keys and explanations are hidden.
- `/examinations` — instant exam builder: choose a subject or any combination of chapters, search chapters, set question count, default duration of one minute per question with custom minutes, and start an exam.
- `/examinations/[sessionId]` — exam runner with server-synchronized timer, auto-submit at zero, answer locking, single/multiple-choice controls, confirmation dialog with unanswered warning, sticky submit bar, result stats, and a two-column (from `md`) answer review with correct/incorrect markers and explanations.
- `/login`, `/register` — Better Auth email/password and optional Google sign-in; authenticated role-aware redirect to the matching dashboard.
- `/admin` — role-protected admin console workspace (admin only) with per-user API persistence through the BFF and a workspace loading/error/retry gate.
- `/dashboard/student` — role-protected student dashboard workspace (student only) with per-user API persistence through the BFF and a workspace loading/error/retry gate.
- `/api/auth/[...all]` — Better Auth route handler.
- `/api/backend/[...path]` — same-origin BFF for dashboard workspace GET/PUT. It verifies the Better Auth session and role, allowlists only `(admin|student)/<segment>` paths, forwards `API_INTERNAL_TOKEN` + `X-User-*` headers, caps bodies at 600,000 bytes, and proxies with `no-store`.
- `/robots.txt` disallows `/admin`, `/dashboard`, `/api/`, `/login`, `/register`; `/sitemap.xml` lists home, `/question-bank`, and `/examinations`.

Web environment variables (see `web/.env.example`):

- `NEXT_PUBLIC_SITE_URL` — public site origin used for auth callbacks, canonical URLs, metadata, and sitemap.
- `NEXT_PUBLIC_API_URL` — public API base URL used by the browser (defaults to `http://localhost:5000`).
- `API_URL` — optional server-side API base URL override for the BFF (defaults to `NEXT_PUBLIC_API_URL`).
- `API_INTERNAL_TOKEN` — server-only internal secret (minimum 32 characters) matching `api/.env`; never expose to the browser.
- `BETTER_AUTH_SECRET` — required; generate a long random value.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` — optional Google OAuth credentials.
- `MONGODB_URI`, `DB_NAME` — Better Auth MongoDB connection (`DB_NAME=shunno` by default).

For local Google OAuth, register `http://localhost:3000/api/auth/callback/google` in Google Cloud. Email verification, password reset, and profile/account management are not implemented yet.

Web scripts:

- `npm run dev` — start the development server
- `npm run lint` — run ESLint
- `npm run typecheck` — TypeScript checks
- `npm run build` — create a production build
- `npm start` — run the production server

## Documentation

- [Requirements](docs/requirements.md) — confirmed requirements, scope, and pending decisions.
- [Architecture](docs/architecture.md) — implemented API, BFF, exams, and web architecture.
- [API Documentation](docs/api-documentation.md) — API v1 contract, filters, auth, envelopes, and health endpoints.
- [Database Design](docs/database-design.md) — MongoDB collections, indexes, and data ownership.
- [Security](docs/security.md) — authentication, internal BFF/API auth, secrets, and pending security work.
- [Project Structure](docs/project-structure.md) — current repository layout.
- [Development Progress](docs/development-progress.md) — completed, in-progress, and pending work.
- Reference blueprints: `docs/bluprint.md` and `docs/blueprint_2.md` (read-only source documents).
