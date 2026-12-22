# SHUNNO — Architecture

**Status:** API and web frontend foundations implemented, including Better Auth (email/password and Google), the home hero, the responsive site header, a frontend-only admin console preview, and a role-aware student dashboard with mock/localStorage data. Student-facing section pages, password reset, email verification, profile management, API integration, and product features are not implemented yet.

## Approved Technology Stack

| Area | Approved technology | Current state |
| --- | --- | --- |
| Web application | Next.js (App Router), TypeScript | Frontend foundation implemented in `web/` |
| UI | Tailwind CSS, shadcn/ui | Configured in `web/`; shadcn/ui `Button` and `Sheet` components plus app auth form primitives are used |
| Server/API | Express.js | API foundation implemented in `api/` with TypeScript |
| Database | MongoDB | Connected through the Better Auth MongoDB adapter in `web/` |
| Authentication | Better Auth with email/password and Google | Implemented in `web/`; email verification and password reset are not implemented |
| Package management | pnpm workspaces | Not initialized; `api/` and `web/` are standalone npm packages |

## Implemented API

- `api/src/app.ts` creates the Express application and defines the root route.
- `api/src/server.ts` starts the HTTP server on port `5000` (overridable with the `PORT` environment variable).
- `GET /` returns `{ "message": "SHUNNO API is running" }` as JSON.
- `api/test/app.test.ts` verifies the root endpoint.
- The API uses TypeScript, runs with `tsx` in development, and compiles to `dist/` for production.

## Implemented Web Frontend

- `web/src/app/layout.tsx` defines the root layout, metadata, fonts, and providers. `next/font/google` loads Geist for UI and Latin text and Noto Serif Bengali as `--font-noto-bengali`; the `font-bengali` utility maps that variable with a sans-serif fallback. `BengaliFont` applies the class and sets `lang` on `<html>` when Bengali is active.
- `web/src/app/(site)/layout.tsx` renders the public site header, and `web/src/app/(site)/page.tsx` renders the responsive home hero with a CTA, an animated visual, metadata, and JSON-LD. Product features are not implemented yet.
- `web/src/app/globals.css`, `web/components.json`, and `web/src/lib/utils.ts` configure Tailwind CSS and shadcn/ui.
- `web/src/components/layout/site-header.tsx` renders a sticky, responsive header with the SHUNNO logo, centered desktop navigation, language and theme controls, Login and Sign Up links, and a mobile menu trigger. It appears at `xl` widths and above and collapses to the mobile menu below `xl`.
- `web/src/components/layout/mobile-nav.tsx` renders the mobile navigation in a shadcn/ui `Sheet` menu, including icon-labeled navigation links, a preferences card with language and theme controls, and Login and Sign Up links.
- The header uses indigo primary and ring tokens in both Light and Dark modes, rounded pill navigation and controls, and switches its font to Noto Serif Bengali when বাংলা is active.
- Navigation links cover Home, Question Bank, Examinations, Study Materials, Practice, and a role-aware Dashboard. Signed-in students see the Student Dashboard at `/dashboard/student`; admins see the Admin Console at `/admin`; signed-out visitors see no dashboard item. Only Home is implemented as a public page; the section destinations are planned, while the student dashboard provides the student-facing learning practice.
- Theme support uses `next-themes` with class-based Light/Dark themes, dark as the default, and client-side persistence.
- The language toggle switches the header labels between English and বাংলা (and sets the header `lang` attribute). The preference is stored in browser storage and synchronized across tabs. Full site localization is not implemented.
- `web/src/components/ui/` contains shadcn/ui primitives plus app-level `Input`, `Label`, `Card`, `Popover`, `Dialog`, `Badge`, `Progress`, `Skeleton`, `Switch`, and `Textarea` components for auth forms, the account menu, the admin console, and the student dashboard; `web/src/components/layout/` contains site-wide layout components including the user menu, `web/src/components/shared/` contains reusable app-level controls including the user avatar, and `web/src/components/providers/` contains client-side providers. Shared navigation configuration lives in `web/src/config/`.
- `web/src/components/admin/` contains the admin shell (responsive sidebar/topbar, global search, notifications, theme/language controls), shared UI primitives (page header, stat cards, status badges, empty states, data tables, charts, forms, drawers), and feature components for question/exam editors. `web/src/components/admin/shell/` holds the app shell; `web/src/components/admin/ui/` holds primitives and states; `web/src/components/admin/questions/` and `web/src/components/admin/exams/` hold the specialized editors.
- `web/src/components/student/` contains the student dashboard shell (responsive sidebar/topbar, mobile navigation, sign-out), dialogs for question practice, exam instructions, answer review, material preview, course lessons, and confirmations, plus small UI primitives (page header, empty state, status badge, progress ring).
- `web/src/lib/student/` contains the student domain model (`types.ts`), seed data (`seed.ts`), a React context store with bookmarks, practice attempts, exam registration, notification read state, profile/settings, lesson completion, and localStorage persistence (`store.tsx`), formatting (`format.ts`), and demo time helpers (`time.ts`).
- `web/src/config/student-navigation.ts` defines the student sidebar groups/items. `web/src/config/navigation.ts` exposes `getNavigationItems(user)` so signed-in students see `/dashboard/student` and admins see `/admin`; signed-out visitors see no dashboard link.
- `web/src/messages/student/` contains English and Bengali strings for the student dashboard, merged into `AppMessages` alongside the admin messages.
- `web/src/app/dashboard/layout.tsx` provides the student data provider and responsive shell, with `app/dashboard/student/` implementing the overview and all dashboard sections. The dashboard is a frontend-only preview with seed data and browser-local persistence.
- `web/src/lib/admin/` contains the admin domain model (`types.ts`), seed data (`seed.ts`), a React context store with CRUD/moderation/academic actions and localStorage persistence (`store.tsx`), selectors (`selectors.ts`), formatting (`format.ts`), time helpers (`time.ts`), and question import parsing (`question-import.ts`).
- `web/src/config/admin-navigation.ts` defines the grouped admin navigation. `web/src/hooks/use-pagination.ts` provides shared table pagination. `web/src/messages/admin/` contains English and Bengali strings for every admin namespace.
- `web/src/app/admin/` implements the dashboard routes: overview, academics, questions (list/new/detail), exams (list/new/detail/edit), students (list/detail), materials, moderation, announcements, results, analytics, team, audit-logs, settings, not-found, and a catch-all. Admin pages use the shared shell and store; they are frontend-only previews with seed data and browser-local persistence.
- `web/next.config.ts` configures Next.js and Turbopack for the `web/` package.
- The development server defaults to port `3000`.
- The frontend does not call the separate Express API yet; auth calls Better Auth route handlers in the web app. Admin and student data are demo/localStorage-only and are not connected to the API or database.

## Authentication

- `web/src/lib/mongo.ts` caches a MongoDB `MongoClient` and `Db` per process and reuses the connection across dev reloads.
- `web/src/lib/auth.ts` creates a Better Auth instance lazily with the MongoDB adapter, email/password, Google OAuth when credentials are present, 7-day sessions, database-backed rate limiting, and a server-controlled default `student` role.
- `web/src/app/api/auth/[...all]/route.ts` mounts Better Auth on the web app and runs on the Node.js runtime.
- `web/src/lib/auth-client.ts` is the browser client used by the login/register forms.
- `web/src/app/(auth)/login` and `/register` provide validated email/password forms plus Google sign-in. Successful auth redirects to `/`, and already-authenticated users are redirected away.
- Email/password uses Better Auth's default scrypt hashing, an 8-character minimum and 128-character maximum, and automatic sign-in after registration. Email verification is excluded from the MVP.
- Google OAuth uses server-side credentials from `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`; the OAuth redirect is `/api/auth/callback/google`.
- `BETTER_AUTH_SECRET`, MongoDB credentials, and Google credentials are environment-only. The MongoDB adapter manages Better Auth collections and indexes; transactions are disabled for standalone MongoDB compatibility.
- Password reset, email verification, profile/account management, and API-side authentication are not implemented.
- Authenticated visitors see an avatar (remote image or initials fallback) with a popover for account details and sign out. On mobile the avatar stays left of the hamburger, and the mobile sheet footer includes account details and sign out.

Architecture decisions beyond these foundations—such as the frontend-only admin and student previews (seed data and localStorage), role-aware navigation, public section-page architecture, full internationalization, API integration, hosting, data flow, data model, and deployment—are pending.
