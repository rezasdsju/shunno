# NEERAV — Architecture

**Status:** API and web frontend foundations implemented, including the responsive site header. Section pages, MongoDB, authentication, and product features are not implemented yet.

## Approved Technology Stack

| Area | Approved technology | Current state |
| --- | --- | --- |
| Web application | Next.js (App Router), TypeScript | Frontend foundation implemented in `web/` |
| UI | Tailwind CSS, shadcn/ui | Configured in `web/`; shadcn/ui `Button` and `Sheet` components added for the site header |
| Server/API | Express.js | API foundation implemented in `api/` with TypeScript |
| Database | MongoDB | Not connected |
| Authentication | Google Authentication | Not implemented |
| Package management | pnpm workspaces | Not initialized; `api/` and `web/` are standalone npm packages |

## Implemented API

- `api/src/app.ts` creates the Express application and defines the root route.
- `api/src/server.ts` starts the HTTP server on port `5000` (overridable with the `PORT` environment variable).
- `GET /` returns `{ "message": "NEERAV API is running" }` as JSON.
- `api/test/app.test.ts` verifies the root endpoint.
- The API uses TypeScript, runs with `tsx` in development, and compiles to `dist/` for production.

## Implemented Web Frontend

- `web/src/app/layout.tsx` defines the root layout, metadata, fonts, theme provider, and site header. `next/font/google` loads Geist for UI and Latin text and Noto Serif Bengali for Bangla text (`--font-bengali`).
- `web/src/app/page.tsx` renders a minimal placeholder home page with a NEERAV heading; product features are not implemented yet.
- `web/src/app/globals.css`, `web/components.json`, and `web/src/lib/utils.ts` configure Tailwind CSS and shadcn/ui.
- `web/src/components/layout/site-header.tsx` renders a sticky, responsive header with the NEERAV logo, centered desktop navigation, language and theme controls, Login and Sign Up links, and a mobile menu trigger. It appears at `xl` widths and above and collapses to the mobile menu below `xl`.
- `web/src/components/layout/mobile-nav.tsx` renders the mobile navigation in a shadcn/ui `Sheet` menu, including icon-labeled navigation links, a preferences card with language and theme controls, and Login and Sign Up links.
- The header uses indigo primary and ring tokens in both Light and Dark modes, rounded pill navigation and controls, and switches its font to Noto Serif Bengali when বাংলা is active.
- Navigation links cover Home, Question Bank, Examinations, Study Materials, and Practice. Only the Home route exists; the other destinations and the Login and Sign Up routes are not implemented yet.
- Login and Sign Up are rendered as unauthenticated navigation links only; authentication is not implemented.
- Theme support uses `next-themes` with class-based Light/Dark themes, system preference as the default, and client-side persistence.
- The language toggle switches the header labels between English and বাংলা (and sets the header `lang` attribute). The preference is stored in browser storage and synchronized across tabs. Full site localization is not implemented.
- `web/src/components/ui/` contains shadcn/ui primitives, `web/src/components/layout/` contains site-wide layout components, `web/src/components/shared/` contains reusable app-level controls, and `web/src/components/providers/` contains client-side providers. Shared navigation configuration lives in `web/src/config/`.
- `web/next.config.ts` configures Next.js and Turbopack for the `web/` package.
- The development server defaults to port `3000`.
- The frontend does not call the API yet.

Architecture decisions beyond these foundations—such as feature-level frontend modules, full internationalization, API integration, hosting, data flow, data model, and deployment—are pending.
