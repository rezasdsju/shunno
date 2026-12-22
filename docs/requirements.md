# SHUNNO — Requirements

**Status:** Initial requirements baseline. The API and web frontend foundations are implemented, including authentication, the home hero, a frontend-only admin console preview, and a role-aware student dashboard with mock data. Public section pages, API integration, and full product features are not implemented yet.

## 1. Project Overview

SHUNNO is an educational web application planned to provide four product areas:

- Question Bank
- Online Examinations
- Practice Tests
- PDF Library and Study Materials

**Approved technology stack:** Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Express.js, MongoDB, Google Authentication, and pnpm workspaces. The stack is approved. The Express.js/TypeScript API foundation and the Next.js/TypeScript/Tailwind CSS/shadcn/ui frontend foundation are set up. MongoDB access and Google sign-in are wired through Better Auth in the web app; pnpm workspaces are not initialized.

## 2. Project Goals

- Bring question banking, online examinations, practice testing, and study materials together in one web application.
- Support objective assessments using Single Choice, Multiple Choice, and True/False questions.
- Allow students to register publicly and authenticate with Google.
- Let students take published exams at any time, with a configurable duration.
- Provide separate Student and Administrator roles.

## 3. Target Users

- **Students:** members of the public who register to use SHUNNO's learning and assessment features.
- **Administrators:** users with an administrative role on the platform. Their specific responsibilities are not yet defined.

No additional user types have been confirmed.

## 4. User Roles and Responsibilities

| Role | Confirmed responsibilities and restrictions |
| --- | --- |
| Student | Registers publicly, is assigned the Student role by default, authenticates with Google, and can edit their name and profile picture. Students cannot edit their email or role. |
| Administrator | Holds the administrative role. Specific capabilities and responsibilities are pending. |

## 5. Confirmed MVP Features

- **Question Bank:** confirmed question types are Single Choice, Multiple Choice, and True/False. Management and organization details are pending.
- **Online Examinations:** published exams are available at any time; exam duration is configurable. Creation, scoring, and result rules are pending.
- **Practice Tests:** confirmed product area. MVP behavior and rules are pending.
- **PDF Library and Study Materials:** confirmed product area. MVP behavior, access, and management rules are pending.
- **Student accounts and profiles:** public registration, Google authentication, and students can edit their name and profile picture.
- **Roles:** Student and Administrator are the confirmed roles.
- **Current frontend previews (not backend-backed):** an admin console at `/admin` and a role-aware student dashboard at `/dashboard/student` are implemented with seed/mock data and browser localStorage. They demonstrate the requested workflows, but public section pages and API integration remain pending.

## 6. Confirmed Product Decisions

- Student registration is public.
- Google authentication is part of the MVP.
- Email verification is excluded from the MVP.
- User roles are Student and Administrator.
- New users receive the Student role by default.
- Students can edit their name and profile picture.
- Students cannot edit their email or role.
- Confirmed question types are Single Choice, Multiple Choice, and True/False.
- Published exams are available at any time.
- Exam duration is configurable.

## 7. Out-of-Scope Features

- **Email verification:** explicitly excluded from the MVP.

No other product features have been confirmed as out of scope. Unresolved items are listed as pending, not rejected.

## 8. Pending Requirements and Decisions

The following are not yet approved requirements:

- **Feature depth:** detailed MVP behavior for the Question Bank, Online Examinations, Practice Tests, and PDF Library.
- **Administration:** Administrator capabilities, permissions, and how Administrator accounts are created or assigned.
- **Authentication and accounts:** whether Google is the only sign-in method, plus account lifecycle rules such as suspension or deletion.
- **Question Bank:** question creation and management workflow, categories or tags, difficulty levels, publishing states, and supported media.
- **Exams:** exam composition, question selection, randomization, number of attempts, answer saving and resumption, time-expiry behavior, submission rules, and late-submission handling.
- **Scoring and results:** scoring rules for Multiple Choice questions, pass criteria, and when or how students can review answers and results.
- **Practice Tests:** timing, feedback, attempts, and whether questions are shared with or separate from the Question Bank.
- **PDF Library:** upload and organization workflow, view/download/print permissions, and content licensing.
- **Commercial model:** whether SHUNNO is free, paid, or access-controlled.
- **Privacy and compliance:** minimum user age, consent, data retention, and applicable legal or education regulations.
- **Non-functional expectations:** expected concurrent exam load, availability, supported devices and browsers, languages, and accessibility requirements.
