# NEERAV — Project Structure

**Status:** Reflects the current repository. The API and web frontend foundations and documentation exist.

```text
neerav/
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
│   │   │   ├── globals.css
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── mobile-nav.tsx
│   │   │   │   └── site-header.tsx
│   │   │   ├── providers/
│   │   │   │   └── theme-provider.tsx
│   │   │   ├── shared/
│   │   │   │   ├── language-toggle.tsx
│   │   │   │   └── theme-toggle.tsx
│   │   │   └── ui/
│   │   │       ├── button.tsx
│   │   │       └── sheet.tsx
│   │   ├── config/
│   │   │   └── navigation.ts
│   │   └── lib/
│   │       ├── language.ts
│   │       └── utils.ts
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
    ├── project-structure.md
    ├── security.md
    └── development-progress.md
```

- `.gitignore` at the repository root excludes dependencies, build output, environment files, logs, coverage, runtime files, and OS/editor files from Git.
- `api/` is a standalone npm package containing the Express.js and TypeScript API.
- `web/` is a standalone npm package containing the Next.js App Router frontend with TypeScript, Tailwind CSS, and shadcn/ui.
- Frontend components are grouped by responsibility: `ui/` holds shadcn/ui primitives, `layout/` holds site-wide layout components, `shared/` holds reusable app-level controls, and `providers/` holds client-side providers. Shared navigation configuration lives in `src/config/`, and client-side language preference storage lives in `src/lib/`.
- Generated files such as `api/dist/`, `web/.next/`, `web/next-env.d.ts`, and `web/tsconfig.tsbuildinfo` are ignored by Git.
- The API and web packages are not connected, and shared packages do not exist yet.
