# SHUNNO — Project Structure

**Status:** Reflects the current repository, including the API/web foundations, Better Auth, user menu, frontend-only admin console, and documentation.

```text
shunno/
├── AGENTS.md
├── README.md
├── .gitignore
├── api/
│   ├── src/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── test/
│   │   └── app.test.ts
│   ├── package.json
│   ├── package-lock.json
│   ├── tsconfig.json
│   └── tsconfig.build.json
├── web/
│   ├── src/
│   │   ├── app/
│   │   │   ├── (auth)/
│   │   │   │   ├── layout.tsx
│   │   │   │   ├── login/page.tsx
│   │   │   │   └── register/page.tsx
│   │   │   ├── (site)/
│   │   │   │   ├── layout.tsx
│   │   │   │   └── page.tsx
│   │   │   ├── admin/
│   │   │   │   ├── layout.tsx
│   │   │   │   ├── page.tsx
│   │   │   │   ├── academics/page.tsx
│   │   │   │   ├── questions/{page.tsx,new/page.tsx,[questionId]/page.tsx,[questionId]/edit/page.tsx}
│   │   │   │   ├── exams/{page.tsx,new/page.tsx,[examId]/page.tsx,[examId]/edit/page.tsx}
│   │   │   │   ├── students/{page.tsx,[studentId]/page.tsx}
│   │   │   │   ├── materials/page.tsx
│   │   │   │   ├── moderation/page.tsx
│   │   │   │   ├── announcements/page.tsx
│   │   │   │   ├── results/page.tsx
│   │   │   │   ├── analytics/page.tsx
│   │   │   │   ├── team/page.tsx
│   │   │   │   ├── audit-logs/page.tsx
│   │   │   │   ├── settings/page.tsx
│   │   │   │   ├── not-found.tsx
│   │   │   │   └── [...notFound]/page.tsx
│   │   │   ├── api/auth/[...all]/route.ts
│   │   │   ├── globals.css
│   │   │   ├── layout.tsx
│   │   │   ├── icon.svg
│   │   │   ├── robots.ts
│   │   │   └── sitemap.ts
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   │   ├── badge.tsx
│   │   │   │   ├── button.tsx
│   │   │   │   ├── card.tsx
│   │   │   │   ├── dialog.tsx
│   │   │   │   ├── input.tsx
│   │   │   │   ├── label.tsx
│   │   │   │   ├── popover.tsx
│   │   │   │   ├── progress.tsx
│   │   │   │   ├── sheet.tsx
│   │   │   │   ├── skeleton.tsx
│   │   │   │   ├── switch.tsx
│   │   │   │   ├── textarea.tsx
│   │   │   ├── admin/
│   │   │   │   ├── shell/{admin-shell,admin-sidebar,admin-topbar,admin-search,admin-notifications}.tsx
│   │   │   │   ├── ui/{data-table,charts,forms,drawer,page-header,stat-card,status-badge,empty-state,states}.tsx
│   │   │   │   ├── questions/question-editor.tsx
│   │   │   │   └── exams/{exam-editor}.tsx
│   │   │   ├── layout/
│   │   │   │   ├── mobile-nav.tsx
│   │   │   │   ├── site-header.tsx
│   │   │   │   ├── site-header.module.css
│   │   │   │   └── user-menu.tsx
│   │   │   ├── shared/
│   │   │   │   ├── brand-logo.tsx
│   │   │   │   ├── language-toggle.tsx
│   │   │   │   ├── skip-link.tsx
│   │   │   │   ├── theme-toggle.tsx
│   │   │   │   └── user-avatar.tsx
│   │   │   ├── providers/
│   │   │   │   ├── intl-provider.tsx
│   │   │   │   ├── theme-provider.tsx
│   │   │   │   └── toaster.tsx
│   │   │   ├── auth/
│   │   │   │   ├── google-icon.tsx
│   │   │   │   ├── login-form.tsx
│   │   │   │   └── register-form.tsx
│   │   │   └── home/
│   │   │       ├── hero-section.tsx
│   │   │       ├── hero-visual.tsx
│   │   │       ├── hero-section.module.css
│   │   │       └── hero-visual.module.css
│   │   ├── config/
│   │   │   ├── admin-navigation.ts
│   │   │   ├── hero.ts
│   │   │   └── navigation.ts
│   │   ├── hooks/
│   │   │   ├── use-language.ts
│   │   │   └── use-pagination.ts
│   │   ├── lib/
│   │   │   ├── admin/{types,seed,store,selectors,format,time,question-import}.ts(x)
│   │   │   ├── i18n-messages.ts
│   │   │   ├── language.ts
│   │   │   ├── mongo.ts
│   │   │   ├── site.ts
│   │   │   └── utils.ts
│   │   ├── messages/
│   │   │   ├── admin/{en,bn}.json
│   │   │   ├── en.json
│   │   │   └── bn.json
│   │   └── types/
│   │       └── next-intl.d.ts
│   ├── components.json
│   ├── .env.example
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
    ├── project-structure.md
    ├── security.md
    └── development-progress.md
```

- `.gitignore` at the repository root excludes dependencies, build output, environment files, logs, coverage, runtime files, and OS/editor files from Git.
- `api/` is a standalone npm package containing the Express.js and TypeScript API.
- `web/` is a standalone npm package containing the Next.js App Router frontend with TypeScript, Tailwind CSS, and shadcn/ui.
- Authentication runs in `web/` through Better Auth and MongoDB. The separate Express API is not the auth server and is not connected to the web app yet.
- The admin console is a frontend preview: `web/src/app/admin/` uses `AdminDataProvider` with seed data and localStorage persistence, `web/src/components/admin/` for the shell/primitives/editors, and `web/src/lib/admin/` for the domain model and actions. There is no backend or API integration for admin data.
- Frontend components are grouped by responsibility: `ui/` holds primitives, `admin/` holds the admin shell/primitives/editors, `auth/` holds auth forms, `layout/` holds site-wide layout components including the user menu, `shared/` holds reusable app-level controls including the avatar, `providers/` holds client-side providers, and `home/` holds page sections. Shared navigation configuration lives in `src/config/`, language preference storage in `src/lib/language.ts`, and auth/database helpers in `src/lib/auth.ts`, `src/lib/auth-client.ts`, and `src/lib/mongo.ts`.
- Generated files such as `api/dist/`, `web/.next/`, `web/next-env.d.ts`, and `web/tsconfig.tsbuildinfo` are ignored by Git.
- Better Auth manages its own `user`, `session`, `account`, `verification`, and `rateLimit` collections in MongoDB. Product-domain collections are not implemented yet.