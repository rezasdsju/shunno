# SHUNNO — Requirements

**Status:** Requirements baseline updated to match the current implementation (2026-12-26). Implemented: API foundation with public academic/question/practice/instant-exam/AI endpoints; public API-backed Question Bank, Practice, and server-scored Instant Examinations; database-backed home exam suggestions and auth-aware hero CTA; Better Auth email/password plus optional Google sign-in; role-protected Admin Console and Student Dashboard with real DB-backed APIs for admin overview, admin question CRUD, custom subject/chapter creation, profiles, notifications, search, student exam statistics/ranking, student-owned exam attempts and Notes & PDF library management (Supabase Storage + MongoDB); voice-to-text on admin question fields; Bangla/English catalogs; a production-only web PWA (manifest, conservative service worker, offline fallback, install/update UX); and a native React Native + Expo app in `mobile-app/` sharing the same APIs, Better Auth server, roles, theme and localization. The workspace persistence layer and auxiliary pages remain seeded/sample data where noted. Password reset, email verification, account lifecycle controls, release/store artifacts and admin-authored/scheduled exams are not implemented yet.

## 1. Project overview

SHUNNO is an educational web application providing four product areas:

- Question Bank
- Online Examinations
- Practice Tests
- PDF Library and Study Materials

Approved technology stack: Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Express.js, MongoDB, Google Authentication, and pnpm workspaces. The Express/TypeScript API and Next.js/TypeScript/Tailwind/shadcn web app are implemented as standalone npm packages in `api/` and `web/`; the native React Native + Expo + TypeScript app in `mobile-app/` is a third standalone package. pnpm workspaces are not initialized. MongoDB, Gemini AI, Supabase Storage and ImgBB are integrated through server-only configuration. The web app is an installable PWA; the native app shares the same backend, auth server, roles, theme and catalogs.

## 2. Project goals

- Bring question banking, online examinations, practice testing, and study materials together in one web application.
- Support objective assessments using Single Choice, Multiple Choice, and True/False questions.
- Allow students to register publicly and authenticate with Google.
- Let students take examinations at any time, with configurable question count and duration.
- Provide separate Student and Administrator roles.
- Keep answer keys and explanations hidden until an exam is submitted for reviewed results, except the dedicated Practice per-question answer-review endpoint.
- Support Bangla and English UI copy with working language switching.
- Use real database-backed APIs for dynamic data rather than hardcoded sample content on requirement-specific surfaces.

## 3. Target users

- **Students:** members of the public who register to use SHUNNO's learning and assessment features, browse the Question Bank, take Practice, attempt examinations, track statistics/ranking, update their profile, search their dashboard, and receive notifications.
- **Administrators:** users with an administrative role on the platform. They can access the admin console, review the DB-backed overview, manage questions, create custom subjects/chapters, update their own profile, search data, and receive notifications. Other auxiliary workspace pages remain sample/workspace content.

No additional user types have been confirmed.

## 4. User roles and responsibilities

| Role | Confirmed responsibilities and restrictions |
| --- | --- |
| Student | Registers publicly, is assigned the Student role by default, can authenticate with Google, can view/edit their name, profile image (URL or local ImgBB upload), optional class, institution, phone and bio, and cannot edit email or role. Can browse Question Bank and Practice, take Instant Examinations (owned when signed in), view own statistics/ranking, notifications and search. Student routes, BFF paths and API endpoints require the Student role. Each student only accesses their own profile, notifications, stats and owned exam attempts. |
| Administrator | Holds the administrative role and can access `/admin`, manage questions (create/read/update/delete with optional chapter), create custom subjects/chapters, view the DB-backed overview, update their own profile, search questions/subjects/chapters/students, and receive admin notifications. Admin routes, BFF paths and API endpoints require the Admin role. |

## 5. Confirmed MVP features

- **Question Bank:** confirmed question types are Single Choice, Multiple Choice, and True/False, including `mcq`, `single_choice`, `multiple_choice` and `true_false` storage types. `/question-bank` supports search/filtering published (`active`/`published`) questions through the API with subject filters and subject+chapter filters plus pagination; answer keys and explanations are hidden.
- **Online Examinations:** `/examinations` lets a learner choose a subject or any combination of chapters, pick 1–50 questions from available published answerable questions, and set duration (default 1 minute per question, customizable 1–300 minutes). The server creates a timed session, snapshots questions without answer keys, scores exact-set answers on submit, applies a 30-second grace window before expiry, supports idempotent submission, and returns score/correct-answer/explanation review only after submission. Signed-in students use authenticated owned-exam endpoints through the web BFF so attempts feed dashboard stats and ranking. Published exam content is currently in MongoDB; admin-authored/scheduled exams and published result workflows remain pending.
- **Practice Tests:** `/practice` selects a subject and optional chapter, loads random published questions (up to 10 per page) with `exclude` support for Load More, and submits each answer separately to `POST /api/v1/practice/questions/:id/answer` for immediate correct-option indexes and detailed explanation. The UI uses a 2-column layout at `md` and above and 1 column below.
- **Government Job Preparation content:** the database contains the `Government Job Preparation` class (`GOVT_JOB_PREP`) with the `English` subject (`ENGLISH`), all 15 required chapters (Appropriate Preposition; Idioms and Phrases; Group Verbs / Phrasal Verbs; Synonyms and Antonyms; One Word Substitution; Spelling; Parts of Speech; Tense; Voice Change; Narration; Subject-Verb Agreement; Right Form of Verbs; Sentence Correction; Analogy; Proverbs) and 60 published MCQs (4 per chapter; 4 options, correct answers, detailed EN/BN explanations).
- **SHUNNO AI:** a public assistant available from the navbar, mobile menu, home page callout and footer, backed by the server-only Gemini API with a primary model and fallback model, clear error handling when unconfigured, and per-IP rate limiting.
- **Student accounts and profiles:** public registration, Google authentication when configured, and profile management for both roles (view/edit name, image via URL or local ImgBB upload, optional class saved in MongoDB, institution, phone, bio). Students cannot edit their email or role.
- **Personalized exam suggestions:** the home page shows database-derived chapter exam suggestions after the hero based on the student's profile class, falling back to general suggestions when no class matches or the user is signed out.
- **Hero CTA:** logged-in student → `/dashboard/student`; logged-in admin → `/admin`; logged-out → `/register` (Create Account).
- **Roles:** Student and Administrator are the confirmed roles.
- **Dashboards:** `/admin` and `/dashboard/student` are role-protected UI routes. Workspace snapshots persist per user through the web BFF and Express API (MongoDB). Requirement-specific surfaces use real DB APIs:
  - Admin: overview, question CRUD, custom subject/chapter creation, profile, notifications, search.
  - Student: exam statistics/ranking, owned exam attempts, profile, notifications, search.
  - Auxiliary pages (admin academics browser/exams/announcements/moderation/students/results/analytics/audit logs/team/settings; student auxiliary workspace pages) still render seeded/sample workspace content.
- **Notifications:** MongoDB-backed `notifications` collection with localized title/body, href, read state and timestamps. APIs support list (`all`/`unread`), unread count metadata, mark one read, mark all read, delete, and ownership by `userId` + `role`. Automatic notifications are created for exam submission (student result + admin submission alerts), profile updates, and admin question creation. The Admin/Student bells show accurate unread counts, notifications pages support read/unread filters and deletion, clicking navigates to the relevant page, and refresh reloads from the database.
- **Dashboard Search:** Admin search returns DB questions, subjects, chapters and students. Student search returns redacted public questions, catalog entries with published question counts, and the student's own submitted exams and notifications. Both use strict query validation (1–100 characters).
- **Notes & PDF Library:** Authenticated `GET /api/v1/notes`, `/notes/options`, `/notes/:id` and `/notes/:id/file` (inline preview or `?download=1` with counted downloads); admin-only creation/update/delete/file replacement under `/api/v1/admin/notes` with `%PDF-` validation, 20 MB limit, sanitized names and Supabase Storage + MongoDB metadata. Web UI at `/notes`, `/admin/materials` and `/dashboard/student/materials`; same-origin BFF proxies. Native mobile Library/note detail screens consume the same proxies.
- **Admin voice-to-text:** Optional native Web Speech API dictation on the question editor's Question, Options and Explanation fields with independent microphone controls, Bangla (`bn-BD`)/English (`en-US`) selection and manual editing preserved.
- **PWA and native mobile:** `web/` ships `/manifest.webmanifest`, a conservative production-only service worker (`web/public/sw.js`) that never caches `/admin`, `/dashboard`, `/login`, `/register` or `/api`, `/offline.html` and install/update UX. `mobile-app/` provides Home, Questions, Practice, Exams and Library tabs plus stack screens for auth, exam runner/result, note detail/download, profile, notifications, search, SHUNNO AI and a read-only admin overview using the same APIs/Better Auth session; release configuration exists in `app.json`/`eas.json`, but no APK/AAB is built, signed or published.

## 6. Confirmed product decisions

- Student registration is public.
- Google authentication is part of the MVP when credentials are configured.
- Email verification is excluded from the MVP.
- User roles are Student and Administrator; new users receive the Student role by default and clients cannot set the role.
- Students and admins can edit their own name and profile picture; students cannot edit their email or role. Email is not editable through the profile API.
- Confirmed question types are Single Choice, Multiple Choice, and True/False.
- Examinations are available at any time; duration is configurable, defaulting to one minute per question.
- Public Question Bank responses, Practice question listings, active exam sessions and student search questions must not expose answers or explanations. Answers and explanations may appear only in submitted exam review data and the dedicated Practice answer-review endpoint response.
- Dark theme is the default, with Light/Dark support.
- Dashboard data is persisted to the user's account through the authenticated BFF/API boundary; UI route guards are backed by BFF/API role enforcement.
- Bangla/English localization is driven by synchronized base, admin and student message catalogs (`next-intl`).
- Success/error/validation/loading feedback uses toasts and loading/empty/error states across implemented user flows.

## 7. Out-of-scope features

- **Email verification:** explicitly excluded from the MVP.

No other product features have been confirmed as out of scope. Unresolved items are listed as pending, not rejected.

## 8. Pending requirements and decisions

- **Native mobile release and distribution:** `mobile-app/` passes typecheck/lint and Android JS export, and EAS build profiles exist, but no signed APK/AAB has been built, uploaded to Google Play, tested in Closed Testing or distributed via GitHub Releases/website. Account deletion (required before Play Store release when accounts can be created), Data Safety completion and `expo-doctor` online checks also remain pending.
- **Authentication lifecycle:** password reset, email verification enforcement, account suspension/deletion, and admin account provisioning workflows are pending.
- **Admin-authored/scheduled examinations:** composition, pass criteria, result publication, attempt limits/autosave/resumption, rankings based on scheduled exams and session retention/cleanup are pending. Instant examinations currently snapshot questions from MongoDB and support owned student attempts.
- **Auxiliary workspaces:** admin academics tree editor, exams, announcements, moderation, students management, results, analytics, audit logs, team and settings pages, and several student workspace pages, still use persisted sample workspace snapshots rather than production domain APIs. (Notes management at `/admin/materials`, the library at `/notes` and `/dashboard/student/materials`, admin overview/questions/profile/notifications/search and student overview/profile/notifications/search/owned exams/materials are DB-backed.)
- **Question workflow depth:** automated review/versioning, question reporting/moderation and bulk import workflows beyond current admin CRUD are pending.
- **Profile image upload verification:** application-side ImgBB integration is complete, but a successful live ImgBB upload could not be verified in this environment because ImgBB returned HTTP 400 code 103 ("You have been forbidden to use this website."). Verify from an allowed network before claiming live-upload success.
- **Commercial model:** whether SHUNNO is free, paid, or access-controlled is undecided.
- **Privacy and compliance:** minimum user age, consent, data retention, and applicable regulations are undecided.
- **Non-functional expectations:** concurrent exam load, availability targets, supported devices/browsers, monitoring, backup/restore and accessibility audit remain pending.
