# NEERAV — Development Progress

## Completed

- Initial project documentation created.
- Approved technology stack documented.
- API foundation set up with Express.js and TypeScript in `api/`.
- Root `GET /` message endpoint implemented on port `5000`.
- Automated API test, type-check, and build scripts added for the API.
- Frontend foundation set up with Next.js App Router, TypeScript, Tailwind CSS, and shadcn/ui in `web/`.
- Home hero page served on port `3000`.
- Lint, type-check, and build scripts added for the web package.
- Responsive site header implemented with the NEERAV logo, desktop and mobile navigation, language (বাংলা / English) and theme (Light / Dark) toggles, and Login and Sign Up links. Header labels switch language, and theme/language preferences persist in browser storage.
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

## In Progress

- None.

## Not Started

- pnpm workspace setup.
- Section pages for Question Bank, Examinations, Study Materials, and Practice, plus frontend-to-API integration.
- Password reset, email verification, profile/account management, and API-side authentication.
- Full site internationalization and remaining frontend features.
- MongoDB collections and features for Question Bank, Online Examinations, Practice Tests, and PDF Library.
