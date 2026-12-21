# SHUNNO — Project Structure

**Status:** Reflects the current repository. The API and web frontend foundations, Better Auth, user menu, and documentation exist.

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
│   │   │   ├── api/auth/[...all]/route.ts
│   │   │   ├── globals.css
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── icon.svg
│   │   │   ├── robots.ts
│   │   │   └── sitemap.ts
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   │   ├── button.tsx
│   │   │   │   ├── card.tsx
│   │   │   │   ├── input.tsx
│   │   │   │   ├── label.tsx
│   │   │   │   ├── popover.tsx
│   │   │   │   └── sheet.tsx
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
│   │   │   ├── hero.ts
│   │   │   └── navigation.ts
│   │   ├── hooks/
│   │   │   └── use-language.ts
│   │   ├── lib/
│   │   │   ├── i18n-messages.ts
│   │   │   ├── language.ts
│   │   │   ├── mongo.ts
│   │   │   ├── site.ts
│   │   │   └── utils.ts
│   │   ├── messages/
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
- Frontend components are grouped by responsibility: `ui/` holds primitives, `auth/` holds auth forms, `layout/` holds site-wide layout components including the user menu, `shared/` holds reusable app-level controls including the avatar, `providers/` holds client-side providers, and `home/` holds page sections. Shared navigation configuration lives in `src/config/`, language preference storage in `src/lib/language.ts`, and auth/database helpers in `src/lib/auth.ts`, `src/lib/auth-client.ts`, and `src/lib/mongo.ts`.
- Generated files such as `api/dist/`, `web/.next/`, `web/next-env.d.ts`, and `web/tsconfig.tsbuildinfo` are ignored by Git.
- Better Auth manages its own `user`, `session`, `account`, `verification`, and `rateLimit` collections in MongoDB. Product-domain collections are not implemented yet.