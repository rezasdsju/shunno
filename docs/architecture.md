# NEERAV — Architecture

**Status:** API and web frontend foundations implemented. MongoDB, authentication, and product features are not implemented yet.

## Approved Technology Stack

| Area | Approved technology | Current state |
| --- | --- | --- |
| Web application | Next.js (App Router), TypeScript | Frontend foundation implemented in `web/` |
| UI | Tailwind CSS, shadcn/ui | Configured in `web/`; no UI components added yet |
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

- `web/src/app/layout.tsx` defines the root layout, metadata, and font.
- `web/src/app/page.tsx` renders a minimal placeholder page with a NEERAV heading; no navbar, banner, or product feature is included.
- `web/src/app/globals.css`, `web/components.json`, and `web/src/lib/utils.ts` configure Tailwind CSS and shadcn/ui.
- `web/next.config.ts` configures Next.js and Turbopack for the `web/` package.
- The development server defaults to port `3000`.
- The frontend does not call the API yet.

Architecture decisions beyond these foundations—such as frontend feature structure, API integration, hosting, data flow, data model, and deployment—are pending.
