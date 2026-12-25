# SHUNNO — Project Structure

**Status:** Reflects the current repository: Express API with public academic/question-bank/practice/instant-exam/AI endpoints and protected admin/student APIs (dashboard workspaces, overview, questions, academics, profiles, notifications, search, student exams, stats); Next.js web app with public Question Bank, Practice, Examinations, home sections/footer, SHUNNO AI, Better Auth, profiles, same-origin BFF/proxies, and role-protected Admin Console and Student Dashboard. `docs/bluprint.md`, `docs/blueprint_2.md` and `docs/requirements-bangla.md` are read-only reference documents.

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
│   │   │   └── indexes.ts            # indexes for academic, profiles, exam_sessions, notifications
│   │   ├── middlewares/
│   │   │   ├── request-context.ts    # X-Request-Id handling
│   │   │   ├── request-logger.ts     # structured request logging
│   │   │   ├── error-handler.ts      # error envelope + 404 handler
│   │   │   └── internal-auth.ts      # internal bearer token, optional auth, X-User-* context, role guard
│   │   ├── shared/
│   │   │   ├── errors.ts             # AppError + validation/not-found helpers
│   │   │   ├── validation.ts         # Zod parse helpers, ObjectId/query/regex helpers
│   │   │   ├── pagination.ts         # pagination schema + meta builder
│   │   │   └── logger.ts             # JSON logger
│   │   ├── scripts/
│   │   │   └── ensure-indexes.ts     # npm run indexes
│   │   └── modules/
│   │       ├── academic/
│   │       │   ├── admin-academics.routes.ts  # list/create classes, subjects, chapters
│   │       │   ├── classes/          # controller, routes, model, service, types
│   │       │   ├── subjects/         # controller, routes, model, service, types
│   │       │   ├── chapters/         # controller, routes, model, service, types
│   │       │   └── questions/        # public + admin controllers/routes/services, mapper, model, types
│   │       ├── admin-overview/       # DB overview service/routes
│   │       ├── ai/                   # Gemini chat service/routes
│   │       ├── dashboard/            # controller, routes, service/schemas (admin_dashboards, student_dashboards)
│   │       ├── examinations/         # instant-exam model/service/controller/routes + student-exam.routes
│   │       ├── notifications/        # service/controller/routes/events
│   │       ├── practice/             # service + routes
│   │       ├── profiles/             # profile service + role routes
│   │       ├── search/               # admin/student search service/controller/routes
│   │       └── student-stats/        # stats/ranking service + route
│   ├── test/
│   │   ├── admin-overview.service.test.ts
│   │   ├── ai.service.test.ts
│   │   ├── app.test.ts
│   │   ├── dashboard.service.test.ts
│   │   ├── instant-exam.service.test.ts
│   │   ├── notification.events.test.ts
│   │   ├── notification.service.test.ts
│   │   ├── practice.service.test.ts
│   │   ├── profile.service.test.ts
│   │   ├── question.admin.service.test.ts
│   │   ├── question.service.test.ts
│   │   ├── search.service.test.ts
│   │   └── student-stats.service.test.ts
│   ├── .env.example                  # placeholders only (includes API_INTERNAL_TOKEN, Gemini settings)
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
│   │   │   ├── sitemap.ts            # home + /question-bank + /practice + /examinations
│   │   │   ├── (site)/
│   │   │   │   ├── layout.tsx        # Suspense-wrapped site header + shared footer
│   │   │   │   ├── page.tsx          # home hero, DB suggestions, AI callout, home sections, JSON-LD
│   │   │   │   ├── question-bank/    # API-backed public question bank page
│   │   │   │   ├── practice/         # API-backed practice page
│   │   │   │   └── examinations/
│   │   │   │       ├── page.tsx      # instant exam builder
│   │   │   │       └── [sessionId]/page.tsx # exam runner (Suspense params + noindex)
│   │   │   ├── (auth)/               # login + register pages (noindex)
│   │   │   ├── api/
│   │   │   │   ├── auth/[...all]/    # Better Auth route handler
│   │   │   │   ├── backend/[...path]/# role-checked BFF to protected Express APIs
│   │   │   │   ├── profile/          # profile GET/PUT proxy + Better Auth sync
│   │   │   │   ├── profile/image/    # authenticated ImgBB upload proxy
│   │   │   │   ├── exams/[...path]/  # instant exam proxy (optional auth for ownership)
│   │   │   │   └── ai/chat/          # SHUNNO AI proxy
│   │   │   ├── admin/                # role-guarded admin workspace routes
│   │   │   └── dashboard/            # role-guarded student workspace routes
│   │   ├── components/
│   │   │   ├── layout/               # site header, footer, mobile nav, user menu, AI dialog
│   │   │   ├── home/                 # hero, hero visual, home sections, DB exam suggestions, AI callout
│   │   │   ├── question-bank/        # QuestionBankExperience
│   │   │   ├── practice/             # PracticeExperience
│   │   │   ├── examinations/         # ExaminationBuilder + ExamRunner
│   │   │   ├── profile/              # shared ProfileSettings (URL/upload image, class selection)
│   │   │   ├── auth/                 # login/register forms + Google icon
│   │   │   ├── providers/            # theme, intl, Bengali font, toaster
│   │   │   ├── shared/               # brand logo, toggles, skip link, avatar, workspace gate
│   │   │   ├── ui/                   # shadcn/ui primitives
│   │   │   ├── admin/                # admin shell (search/notifications), UI primitives, feature editors/dialogs
│   │   │   └── student/              # student shell/topbar, search, notifications bell, UI, dialogs
│   │   ├── config/
│   │   │   ├── navigation.ts         # public nav + role-aware dashboard item
│   │   │   ├── hero.ts               # hero CTA routes
│   │   │   ├── admin-navigation.ts
│   │   │   └── student-navigation.ts
│   │   ├── hooks/                    # use-language, use-pagination
│   │   ├── lib/
│   │   │   ├── api/                  # typed public/owned API client + types
│   │   │   ├── admin/                # admin workspace model, seed, API-backed store, helpers
│   │   │   ├── student/              # student workspace model, seed, store, helpers, notifications context
│   │   │   ├── server/               # internal API base URL/auth headers/session helpers
│   │   │   ├── auth.ts               # Better Auth server configuration
│   │   │   ├── auth-client.ts        # Better Auth browser client
│   │   │   ├── auth-guard.ts         # server session helper for route guards
│   │   │   ├── dashboard-api.ts      # BFF/profile/notification/stats/overview helpers
│   │   │   ├── roles.ts              # API role mapping + dashboard/profile route helpers
│   │   │   ├── mongo.ts              # cached MongoDB client for auth
│   │   │   ├── language.ts           # language storage + legacy migration
│   │   │   ├── i18n-messages.ts      # message catalog loading
│   │   │   ├── site.ts               # canonical site URL
│   │   │   └── utils.ts
│   │   ├── messages/
│   │   │   ├── en.json, bn.json      # base public copy
│   │   │   ├── admin/en.json, bn.json
│   │   │   └── student/en.json, bn.json
│   │   └── types/next-intl.d.ts
│   ├── .env.example                  # placeholders only (internal token, ImgBB, OAuth, Better Auth, DB)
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
    ├── blueprint_2.md                # read-only reference blueprint
    └── requirements-bangla.md        # read-only reference requirements
```

## Package boundaries

- `api/` is an independent npm package. It runs with `tsx` in development and compiles TypeScript to `dist/` for `npm start`. It owns public academic/question-bank/practice/exam/AI endpoints and protected admin/student APIs (including dashboard workspace persistence).
- `web/` is an independent Next.js package. Better Auth runs inside `web/`; the Express API is not the auth server. The BFF (`web/src/app/api/backend/[...path]/route.ts`) verifies the Better Auth session/role and calls Express with the shared internal token. Dedicated proxies handle profile sync, ImgBB image upload, public/owned instant exams, and AI chat.
- `web/src/lib/admin/` and `web/src/lib/student/` hold workspace models, sample/seed data and API-backed stores using `web/src/lib/dashboard-api.ts`. Requirement-specific dashboard pages call DB-backed APIs; remaining auxiliary workspace pages still rely on persisted sample snapshots and are not production domain services.
- `web/src/lib/api/` is the browser-to-API data path for public and owned exam features; protected dashboard calls go through `/api/backend/*` or the dedicated same-origin proxies.
- `.gitignore` excludes dependencies, build output (`.next/`, `dist/`), `.env` files, logs, coverage, runtime files and OS/editor files. Generated files such as `web/next-env.d.ts` and `web/tsconfig.tsbuildinfo` are not tracked.
- The shared public header lives at `web/src/components/layout/site-header.tsx`; the old duplicate `web/src/components/shared/site-header.tsx` was removed.
