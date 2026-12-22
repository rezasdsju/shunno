# SHUNNO — Development Progress

## Completed

- Initial project documentation created.
- Approved technology stack documented.
- API foundation set up with Express.js and TypeScript in `api/`.
- Root `GET /` message endpoint implemented on port `5000`.
- Automated API test, type-check, and build scripts added for the API.
- Frontend foundation set up with Next.js App Router, TypeScript, Tailwind CSS, and shadcn/ui in `web/`.
- Home hero page served on port `3000`.
- Lint, type-check, and build scripts added for the web package.
- Responsive site header implemented with the SHUNNO logo, desktop and mobile navigation, language (বাংলা / English) and theme (Light / Dark) toggles, and Login and Sign Up links. Header labels switch language, and theme/language preferences persist in browser storage.
- shadcn/ui `Button` and `Sheet` components added; theme support wired through `next-themes`.
- Frontend source organized into layout, provider, shared, UI, config, and library modules.
- Site header redesigned with indigo brand tokens, a sticky glass surface, pill navigation and controls, active states, and consistent Light/Dark styling. Mobile menu includes icon-labeled links and a preferences card.
- Typography set up with Geist for UI and Latin text and Noto Serif Bengali for Bangla text.
- Dark theme set as the default theme while keeping the Light/Dark toggle.
- Better Auth configured in `web/` with the MongoDB adapter, email/password authentication, and Google OAuth when credentials are present.
- Auth route handler, browser client, MongoDB connection caching, and lazily initialized Better Auth instance added.
- Login and register pages added with react-hook-form/Zod validation, loading and error states, Google sign-in, post-auth redirects, and already-authenticated redirects.
- Sonner toasts added for successful sign-up/sign-in and auth/Google failures, rendered through a theme-aware root layout provider.
- Authentication navigation updated to use `/register`; input, label, and card UI primitives added.
- Authenticated user menu added with avatar/initials fallback, a popover for account details and sign out, and mobile placement beside the hamburger; the mobile sheet footer also shows account details and sign out.
- Frontend admin console implemented at `/admin` and linked from the public header as Dashboard. It covers an overview, academic hierarchy, question bank (create/edit/preview/search/filter/import), exams (create/edit/publish/duplicate/archive), students (profiles/history/status), study materials, results and monitoring (attempts/integrity/answer review), moderation, announcements, analytics, team/admins, audit logs, roles/permissions, and settings.
- Admin architecture added: shared responsive shell with mobile navigation, global Cmd/Ctrl+K search, notifications, theme/language controls, reusable data tables/charts/forms/drawers, a typed admin domain model, seed data, a context store with CRUD/moderation/academic actions and localStorage persistence, pagination, formatting/time helpers, and English/Bengali messages.
- Admin console includes loading, empty, not-found, and confirmation states; it is a frontend-only preview with demo data and browser-local persistence (reset available in settings).

## In Progress

- None.

## Not Started

- pnpm workspace setup.
- Public-facing section pages for Question Bank, Examinations, Study Materials, and Practice, plus frontend-to-API integration and MongoDB collections for product domains.
- Password reset, email verification, profile/account management, and API-side authentication.
- Full public-site internationalization (the admin console is localized in English/Bengali).
- Real backend authentication/authorization for admin routes; the current console is a frontend preview using seed data and browser localStorage.
