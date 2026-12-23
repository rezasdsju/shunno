# SHUNNO — Project Structure

**Status:** Reflects the current repository: Express API foundation plus public academic, instant-exam, and protected dashboard workspace APIs; Next.js web app with API-backed Question Bank and Examinations, home sections/footer, Better Auth, same-origin BFF, and role-protected Admin Console and Student Dashboard workspaces. `docs/bluprint.md` and `docs/blueprint_2.md` are read-only reference documents.

```text
shunno/
├── AGENTS.md
├── README.md
├── .gitignore
├── api/                              # Express + TypeScript API (standalone npm package)
│   ├── src/
│   │   ├── app.ts                    # Express app, middleware, /health, /api/v1 routers, conditional body limits
│   │   ├── server.ts                 # startup, env validation, graceful shutdown
│   │   ├── config/
│   │   │   ├── env.ts                # Zod-validated environment config
│   │   │   ├── database.ts           # cached MongoDB connection + readiness helpers
│   │   │   └── indexes.ts            # academic index definitions
│   │   ├── middlewares/
│   │   │   ├── request-context.ts    # X-Request-Id handling
│   │   │   ├── request-logger.ts     # structured request logging
│   │   │   ├── error-handler.ts      # error envelope + 404 handler
│   │   │   └── internal-auth.ts      # internal bearer token, X-User-* context, role guard
│   │   ├── shared/
│   │   │   ├── errors.ts             # AppError + validation/not-found helpers
│   │   │   ├── validation.ts         # Zod parse helpers, ObjectId/query/regex helpers
│   │   │   ├── pagination.ts         # pagination schema + meta builder
│   │   │   └── logger.ts             # JSON logger
│   │   ├── scripts/
│   │   │   └── ensure-indexes.ts     # npm run indexes (academic indexes)
│   │   └── modules/
│   │       ├── academic/
│   │       │   ├── classes/          # controller, routes, model, service, types
│   │       │   ├── subjects/         # controller, routes, model, service, types
│   │       │   ├── chapters/         # controller, routes, model, service, types
│   │       │   └── questions/        # controller, routes, model, service, mapper, types
│   │       ├── dashboard/            # controller, routes, service/schemas (admin_dashboards, student_dashboards)
│   │       └── examinations/         # instant-exam model, service, controller, exam.routes
│   ├── test/
│   │   ├── app.test.ts               # app, health, security, validation tests
│   │   ├── question.service.test.ts  # projection, filtering, pagination tests
│   │   ├── dashboard.service.test.ts # workspace get/save, schema validation tests
│   │   └── instant-exam.service.test.ts # options, create, redaction, scoring, idempotency, expiry tests
│   ├── .env.example                  # placeholders only (includes API_INTERNAL_TOKEN)
│   ├── package.json
│   ├── package-lock.json
│   ├── tsconfig.json
│   └── tsconfig.build.json
├── web/                              # Next.js App Router frontend (standalone npm package)
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx            # metadata, fonts, providers
│   │   │   ├── globals.css
│   │   │   ├── icon.svg
│   │   │   ├── robots.ts             # public crawl rules + disallowed private/auth/API paths
│   │   │   ├── sitemap.ts            # home + /question-bank + /examinations
│   │   │   ├── (site)/
│   │   │   │   ├── layout.tsx        # Suspense-wrapped site header + shared footer
│   │   │   │   ├── page.tsx          # home hero + HomeSections + JSON-LD
│   │   │   │   ├── question-bank/    # API-backed public question bank page
│   │   │   │   └── examinations/
│   │   │   │       ├── page.tsx      # instant exam builder
│   │   │   │       └── [sessionId]/page.tsx # exam runner (Suspense params + noindex)
│   │   │   ├── (auth)/               # login + register pages (noindex)
│   │   │   ├── api/
│   │   │   │   ├── auth/[...all]/    # Better Auth route handler
│   │   │   │   └── backend/[...path]/# role-checked BFF to Express dashboard APIs
│   │   │   ├── admin/                # role-guarded admin workspace routes (layout guard + workspace pages)
│   │   │   └── dashboard/            # role-guarded student workspace routes (layout guard + workspace pages)
│   │   ├── components/
│   │   │   ├── layout/               # site header, footer, mobile nav, user menu
│   │   │   ├── home/                 # hero section/visual + home-sections (features, steps, CTA)
│   │   │   ├── question-bank/        # QuestionBankExperience
│   │   │   ├── examinations/         # ExaminationBuilder + ExamRunner
│   │   │   ├── auth/                 # login/register forms + Google icon
│   │   │   ├── providers/            # theme, intl, Bengali font, toaster
│   │   │   ├── shared/               # brand logo, toggles, skip link, avatar, workspace gate
│   │   │   ├── ui/                   # shadcn/ui primitives
│   │   │   ├── admin/                # admin shell, UI primitives, feature editors/dialogs
│   │   │   └── student/              # student shell, UI, dialogs
│   │   ├── config/
│   │   │   ├── navigation.ts         # implemented public nav + role-aware dashboard item
│   │   │   ├── hero.ts               # hero CTA routes (/examinations, /register)
│   │   │   ├── admin-navigation.ts
│   │   │   └── student-navigation.ts
│   │   ├── hooks/                    # use-language, use-pagination
│   │   ├── lib/
│   │   │   ├── api/                  # typed public API client + types
│   │   │   ├── admin/                # admin workspace model, seed, API-backed store, helpers
│   │   │   ├── student/              # student workspace model, seed, API-backed store, helpers
│   │   │   ├── auth.ts               # Better Auth server configuration
│   │   │   ├── auth-client.ts        # Better Auth browser client
│   │   │   ├── auth-guard.ts         # server session helper for route guards
│   │   │   ├── dashboard-api.ts      # BFF fetch/put helpers for workspace stores
│   │   │   ├── roles.ts              # API role mapping + dashboard route helper
│   │   │   ├── mongo.ts              # cached MongoDB client for auth
│   │   │   ├── language.ts           # language storage + legacy migration
│   │   │   ├── i18n-messages.ts      # message catalog loading
│   │   │   ├── site.ts               # canonical site URL
│   │   │   └── utils.ts
│   │   ├── messages/
│   │   │   ├── en.json, bn.json      # base public navigation, home, question bank, examinations, footer
│   │   │   ├── admin/en.json, bn.json
│   │   │   └── student/en.json, bn.json
│   │   └── types/next-intl.d.ts
│   ├── .env.example                  # placeholders only (includes API_INTERNAL_TOKEN, optional API_URL)
│   ├── components.json
│   ├── eslint.config.mjs
│   ├── next.config.ts
│   ├── package.json
│   ├── package-lock.json
│   └── tsconfig.json
└── docs/
    ├── requirements.md
    ├── architecture.md
    ├── database-design.md
    ├── api-documentation.md
    ├── security.md
    ├── project-structure.md
    ├── development-progress.md
    ├── bluprint.md                   # read-only reference blueprint
    └── blueprint_2.md                # read-only reference blueprint
```

## Package boundaries

- `api/` is an independent npm package. It runs with `tsx` in development and compiles TypeScript to `dist/` for `npm start`. It owns public read/exam endpoints and protected dashboard workspace endpoints.
- `web/` is an independent Next.js package. Better Auth runs inside `web/`; the Express API is not the auth server. The BFF (`web/src/app/api/backend/[...path]/route.ts`) verifies the Better Auth session/role and calls Express with the shared internal token.
- `web/src/lib/admin/` and `web/src/lib/student/` hold workspace models, sample/seed data, and API-backed stores using `web/src/lib/dashboard-api.ts`; they persist workspace snapshots per user but do not implement production domain APIs.
- `web/src/lib/api/` is the public web-to-API data path used by `/question-bank` and `/examinations`.
- `.gitignore` excludes dependencies, build output (`.next/`, `dist/`), `.env` files, logs, coverage, runtime files, and OS/editor files. Generated files such as `web/next-env.d.ts` and `web/tsconfig.tsbuildinfo` are not tracked.
- The old duplicate `web/src/components/shared/site-header.tsx` has been removed; the current shared header lives at `web/src/components/layout/site-header.tsx`.
