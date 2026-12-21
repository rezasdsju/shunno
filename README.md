# NEERAV

NEERAV is an educational web application planned to bring question banking, online examinations, practice tests, and study materials together in one platform.

> **Project status:** Initial implementation stage. The API and web frontend foundations are set up, including a responsive site header; section pages, MongoDB, authentication, and product features are not implemented yet.
https://neerav-edu.vercel.app/
https://neerav-api.vercel.app/
## Planned Features

- **Question Bank** — confirmed question types are Single Choice, Multiple Choice, and True/False.
- **Online Examinations** — published exams are available at any time, with a configurable duration.
- **Practice Tests** — confirmed product area; detailed MVP rules are pending.
- **PDF Library and Study Materials** — confirmed product area; detailed MVP rules are pending.
- **Student accounts** — public registration, Google authentication, and editable name and profile picture.
- **Roles** — Student and Administrator; new users receive the Student role by default.

## Approved Technology Stack

- Next.js (App Router)
- TypeScript
- Tailwind CSS
- shadcn/ui
- Express.js
- MongoDB
- Google Authentication
- pnpm workspaces

The stack is approved. The Express.js and TypeScript API foundation and the Next.js, TypeScript, Tailwind CSS, and shadcn/ui frontend foundation are set up. MongoDB, Google Authentication, and pnpm workspaces are not initialized.

## API Setup

The API is a standalone npm package in [`api/`](api/).

Requirements: Node.js 20 or newer and npm.

```bash
cd api
npm install
npm run dev
```

Open [http://localhost:5000/](http://localhost:5000/) in a browser. The root endpoint returns:

```json
{
  "message": "NEERAV API is running"
}
```

The port defaults to `5000` and can be overridden with the `PORT` environment variable. MongoDB is not required.

API scripts:

- `npm test` — runs the API test
- `npm run typecheck` — runs TypeScript type checking
- `npm run build` — compiles to `dist/`
- `npm start` — runs the compiled server

## Web Setup

The frontend is a standalone npm package in [`web/`](web/).

Requirements: Node.js 20 or newer and npm.

```bash
cd web
npm install
npm run dev
```

Open [http://localhost:3000/](http://localhost:3000/) in a browser. The home page currently renders a placeholder heading under a responsive NEERAV header with navigation links, language (বাংলা / English) and theme (Light / Dark) controls, and Login / Sign Up links. The interface uses Geist for UI and Latin text and Noto Serif Bengali for Bangla text. The navigation links target planned section and authentication routes that are not implemented yet, and the frontend does not call the API.

Web scripts:

- `npm run lint` — runs ESLint
- `npm run typecheck` — runs TypeScript type checking
- `npm run build` — creates a production build
- `npm start` — runs the production server

## Documentation

Project documentation is maintained in [`docs/`](docs/) and updated incrementally as the project progresses.

- [Requirements](docs/requirements.md) — confirmed requirements, out-of-scope items, and pending decisions.
- [Architecture](docs/architecture.md) — approved technology stack and current API and web implementation.
- [API Documentation](docs/api-documentation.md) — implemented API endpoints.
- [Project Structure](docs/project-structure.md) — current repository layout.
- [Development Progress](docs/development-progress.md) — completed and pending work.
