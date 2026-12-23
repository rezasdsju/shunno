# SHUNNO — Requirements

**Status:** Requirements baseline updated to match the current implementation. Implemented: API foundation with public academic endpoints and server-scored Instant Examination endpoints, a public API-backed Question Bank page at `/question-bank`, Instant Examinations at `/examinations` and `/examinations/[sessionId]`, Better Auth email/password and optional Google sign-in, the complete home page with sections/footer, and role-protected Admin Console and Student Dashboard routes with per-user workspace persistence through the web BFF and Express API. The workspace content in the dashboards is still seeded/sample data. Practice Tests, Study Materials workflows, admin authoring/domain workflows, profile/account management, and full production product features are not implemented yet.

## 1. Project overview

SHUNNO is an educational web application planned to provide four product areas:

- Question Bank
- Online Examinations
- Practice Tests
- PDF Library and Study Materials

Approved technology stack: Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Express.js, MongoDB, Google Authentication, and pnpm workspaces. The Express/TypeScript API and Next.js/TypeScript/Tailwind/shadcn web foundations are set up. MongoDB and Google sign-in are wired through Better Auth in the web app. pnpm workspaces are not initialized; `api/` and `web/` are standalone npm packages.

## 2. Project goals

- Bring question banking, online examinations, practice testing, and study materials together in one web application.
- Support objective assessments using Single Choice, Multiple Choice, and True/False questions.
- Allow students to register publicly and authenticate with Google.
- Let students take examinations at any time, with configurable question count and duration.
- Provide separate Student and Administrator roles.
- Keep answer keys and explanations hidden until an exam is submitted for reviewed results.

## 3. Target users

- **Students:** members of the public who register to use SHUNNO's learning and assessment features.
- **Administrators:** users with an administrative role on the platform. The admin console currently exposes a workspace UI over sample workspace data; production domain responsibilities are pending.

No additional user types have been confirmed.

## 4. User roles and responsibilities

| Role | Confirmed responsibilities and restrictions |
| --- | --- |
| Student | Registers publicly, is assigned the Student role by default, can authenticate with Google, and can edit their name and profile picture (profile editing not yet implemented). Students cannot edit their email or role. Student dashboard routes and workspace APIs require the Student role. |
| Administrator | Holds the administrative role and can access `/admin` and the admin workspace API. Specific production capabilities, permissions, and assignment workflow remain pending. |

## 5. Confirmed MVP features

- **Question Bank:** confirmed question types are Single Choice, Multiple Choice, and True/False. `/question-bank` supports searching/filtering published (`active`/`published`) questions through the API with pagination; answer keys and explanations are hidden. Authoring/review workflows are pending.
- **Online Examinations:** `/examinations` lets a learner choose a subject or any combination of chapters, pick 1–50 questions from available published answerable questions, and set duration (default 1 minute per question, customizable 1–300 minutes). The server creates a timed session, snapshots questions without answer keys, scores exact-set answers on submit, applies a 30-second grace window before expiry, supports idempotent submission, and returns score/correct-answer/explanation review only after submission. Scheduled/published admin-authored exams and rankings are still pending.
- **Practice Tests:** confirmed product area; MVP behavior and persistence rules are pending.
- **PDF Library and Study Materials:** confirmed product area; access, upload, and management rules are pending.
- **Student accounts and profiles:** public registration, Google authentication, and students can edit their name and profile picture (profile editing pending).
- **Roles:** Student and Administrator are the confirmed roles.
- **Dashboards:** `/admin` and `/dashboard/student` are role-protected UI routes. Their workspace snapshots are persisted per user through the web BFF and Express API (MongoDB), replacing the earlier browser-local storage. Their domain content remains sample workspace data rather than production-managed academic/exam/material workflows.

## 6. Confirmed product decisions

- Student registration is public.
- Google authentication is part of the MVP.
- Email verification is excluded from the MVP.
- User roles are Student and Administrator.
- New users receive the Student role by default.
- Students can edit their name and profile picture.
- Students cannot edit their email or role.
- Confirmed question types are Single Choice, Multiple Choice, and True/False.
- Examinations are available at any time; duration is configurable, defaulting to one minute per question.
- Public Question Bank responses must not expose answers or explanations; active exam sessions must not expose answer keys. Answers and explanations appear only in submitted exam review.
- Dark theme is the default, with Light/Dark support.
- Dashboard data is persisted to the user's account through the authenticated BFF/API boundary; UI route guards are backed by BFF/API role enforcement.

## 7. Out-of-scope features

- **Email verification:** explicitly excluded from the MVP.

No other product features have been confirmed as out of scope. Unresolved items are listed as pending, not rejected.

## 8. Pending requirements and decisions

- **Feature depth:** detailed MVP behavior for the Question Bank, Online Examinations (admin-authored/scheduled exams, pass criteria, rankings), Practice Tests, and PDF Library.
- **Administration:** Administrator capabilities, permissions, and how Administrator accounts are created or assigned beyond Better Auth's role field.
- **Authentication and accounts:** account lifecycle rules (suspension/deletion), password reset, and profile management. Dashboard APIs use a shared internal BFF/API boundary rather than direct end-user API authentication.
- **Question Bank:** question authoring/review/publishing workflow, versioning, categories/tags, supported media, and reporting/moderation.
- **Exams:** admin exam composition, question selection policies, attempt limits/autosave/resumption, result publication, and retention/cleanup of instant exam sessions.
- **Practice Tests:** timing, feedback, attempts, and whether questions are shared with the Question Bank.
- **PDF Library:** upload and organization workflow, view/download/print permissions, and content licensing.
- **Commercial model:** whether SHUNNO is free, paid, or access-controlled.
- **Privacy and compliance:** minimum user age, consent, data retention, and applicable regulations.
- **Non-functional expectations:** concurrent exam load, availability, supported devices/browsers, languages, and accessibility requirements.
