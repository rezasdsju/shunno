# SHUNNO

SHUNNO is an educational web application planned to bring question banking, online examinations, practice tests, and study materials together in one platform.

> **Project status:** API and web frontend foundations are set up, including Better Auth (email/password and Google), the home hero, a responsive site header, a frontend-only admin console preview, and a role-aware student dashboard with mock data. Student-facing section pages, API integration, and account-management features remain pending.

## Live

- Website: [shunno-uv.vercel.app](https://shunno-uv.vercel.app/)
- API base URL: [neerav-api.vercel.app](https://neerav-api.vercel.app/)

## Planned Features

- **Question Bank** — confirmed question types are Single Choice, Multiple Choice, and True/False.
- **Online Examinations** — published exams are available at any time, with a configurable duration.
- **Practice Tests** — confirmed product area; detailed MVP rules are pending.
- **PDF Library and Study Materials** — confirmed product area; detailed MVP rules are pending.
- **Student accounts** — public registration, Google authentication, and editable name and profile picture.
- **Roles** — Student and Administrator; new users receive the Student role by default.

## Approved Technology Stack

- Next.js (App Router)
- TypeScript
- Tailwind CSS
- shadcn/ui
- Express.js
- MongoDB
- Google Authentication
- pnpm workspaces

The stack is approved. The Express.js and TypeScript API foundation and the Next.js, TypeScript, Tailwind CSS, and shadcn/ui frontend foundation are set up. MongoDB and Google sign-in are wired through Better Auth; pnpm workspaces are not initialized.

## API Setup

The API is a standalone npm package in [`api/`](api/).

Requirements: Node.js 20 or newer and npm.

```bash
cd api
npm install
npm run dev
```

Open [http://localhost:5000/](http://localhost:5000/) in a browser. The root endpoint returns:

```json
{
  "message": "SHUNNO API is running"
}
```

The port defaults to `5000` and can be overridden with the `PORT` environment variable. MongoDB is not required.

API scripts:

- `npm test` — runs the API test
- `npm run typecheck` — runs TypeScript type checking
- `npm run build` — compiles to `dist/`
- `npm start` — runs the compiled server

## Web Setup

The frontend is a standalone npm package in [`web/`](web/).

Requirements: Node.js 20 or newer and npm.

```bash
cd web
npm install
npm run dev
```

Open [http://localhost:3000/](http://localhost:3000/) in a browser. The home page includes a responsive hero under a SHUNNO header with navigation links, language (বাংলা / English) and theme (Light / Dark) controls, and Login / Register links. The public header also links to the **Dashboard** at `/admin`. The interface uses Geist for UI and Latin text and Noto Serif Bengali for Bangla text. Auth routes are implemented at `/login` and `/register` using Better Auth.

An admin console is available at `/admin`. It includes an overview, academic hierarchy, question bank, exam management, student profiles, study materials, results and monitoring, moderation, announcements, analytics, team administration, audit logs, and settings. It uses responsive navigation, global search, data tables with filters/pagination, charts, drawers/dialogs, and English/Bengali plus Light/Dark support through the existing project providers.

The admin console is a frontend preview: it loads seed data and applies changes in browser localStorage. There is no backend, API integration, or persistence outside the browser. Settings includes a reset-demo-data action. Student-facing pages such as `/question-bank`, `/examinations`, `/study-materials`, and `/practice` are still placeholders.

A role-aware Student Dashboard is available at `/dashboard/student` for signed-in students. Admins see the Admin Console in the navbar, while students see the Student Dashboard; signed-out visitors see no dashboard link. The dashboard includes an overview, my learning, question bank, practice tests, examinations, results, study materials, performance analytics, saved items, notifications, and profile/settings. It uses realistic mock data and persists local changes (bookmarks, practice attempts, registrations, notifications, and profile settings) in browser localStorage.

Create `web/.env` from `web/.env.example` and set:

- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` for Google OAuth.
- `MONGODB_URI` with the database username and password.
- `DB_NAME=neerav`.
- `BETTER_AUTH_SECRET` — generate a long random value, for example `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.

For local Google OAuth, register the redirect URI `http://localhost:3000/api/auth/callback/google` in Google Cloud. Use the equivalent production callback URL when deployed. Email verification is out of scope; password reset and profile management are not implemented yet.

Web scripts:

- `npm run lint` — runs ESLint
- `npm run typecheck` — runs TypeScript type checking
- `npm run build` — creates a production build
- `npm start` — runs the production server

## Documentation

Project documentation is maintained in [`docs/`](docs/) and updated incrementally as the project progresses.

- [Requirements](docs/requirements.md) — confirmed requirements, out-of-scope items, and pending decisions.
- [Architecture](docs/architecture.md) — approved technology stack and current API and web implementation.
- [API Documentation](docs/api-documentation.md) — implemented API endpoints.
- [Project Structure](docs/project-structure.md) — current repository layout.
- [Development Progress](docs/development-progress.md) — completed and pending work.
