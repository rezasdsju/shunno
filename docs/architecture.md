# NEERAV — Architecture

**Status:** API foundation implemented. Frontend, MongoDB, authentication, and product features are not implemented yet.

## Approved Technology Stack

| Area | Approved technology | Current state |
| --- | --- | --- |
| Web application | Next.js (App Router), TypeScript | Not initialized |
| UI | Tailwind CSS, shadcn/ui | Not initialized |
| Server/API | Express.js | API foundation implemented in `api/` with TypeScript |
| Database | MongoDB | Not connected |
| Authentication | Google Authentication | Not implemented |
| Package management | pnpm workspaces | Not initialized; the API currently uses npm |

## Implemented API

- `api/src/app.ts` creates the Express application and defines the root route.
- `api/src/server.ts` starts the HTTP server on port `5000` (overridable with the `PORT` environment variable).
- `GET /` returns `{ "message": "NEERAV API is running" }` as JSON.
- `api/test/app.test.ts` verifies the root endpoint.
- The API uses TypeScript, runs with `tsx` in development, and compiles to `dist/` for production.

Architecture decisions beyond this foundation—such as frontend structure, hosting, data flow, data model, and deployment—are pending.
