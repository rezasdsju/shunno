# SHUNNO — Database Design

**Status:** Current MongoDB usage covers Better Auth collections in `web/`; academic content collections plus `profiles`, `admin_dashboards`, `student_dashboards`, `exam_sessions`, `notifications` and `notes` in `api/`. Index definitions live in `api/src/config/indexes.ts` and can be created with `npm run indexes`. TTL/cleanup and production domain collections remain pending.

## Environment and ownership

- MongoDB settings are environment-only: `MONGODB_URI` and `DB_NAME` (default `shunno` in both `.env.example` files).
- Each package owns its cached client: `web/src/lib/mongo.ts` (Better Auth) and `api/src/config/database.ts` (Express API).
- The API uses a 5-second server selection timeout and returns `503` when the database is unavailable. `GET /health/ready` pings with a 2.5-second timeout.
- `DB_NAME=shunno` is standardized in both examples; confirm production settings before deploying and never point local development at production.

## Better Auth collections (`web/`)

Managed through the Better Auth MongoDB adapter:

- `user` — identity, name, email verification state, image, timestamps, server-controlled `role` (`student` default; `admin` allowed; clients cannot set it).
- `session` — active sessions with 7-day expiration and daily update age.
- `account` — authentication provider accounts including Google OAuth.
- `verification` — verification records (email verification is disabled for the current MVP).
- `rateLimit` — Better Auth database-backed rate-limiting state.

Transactions are disabled for standalone MongoDB compatibility.

## Academic collections (`api/`)

Type definitions live in `api/src/modules/academic/*/*.types.ts`; public responses use explicit allowlist DTOs, not raw documents. Admin write endpoints create/update/delete `questions` and create custom `subjects`/`chapters`.

### `classes`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Public as `id` |
| `name` | string | Required |
| `code` | string | Unique index |
| `level` | `primary` \| `secondary` \| `higher_secondary` \| `competitive_exam` | |
| `status` | `active` \| `inactive` | Public API returns active only |
| `createdAt`, `updatedAt` | Date | Set on admin creation |

Indexes: `{ status: 1, name: 1 }` (`status_name`), unique `{ code: 1 }` (`unique_code`).

### `subjects`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Public as `id` |
| `name`, `code` | string | Codes unique per class |
| `classId` | ObjectId | Reference to `classes._id` |
| `className`, `classCode` | string | Denormalized display fields |
| `status` | `active` \| `inactive` | Public API returns active only |
| `createdAt`, `updatedAt` | Date | Set on admin creation |

Indexes: `{ status: 1, name: 1 }`, `{ classId: 1, name: 1 }`, unique `{ classId: 1, code: 1 }`.

### `chapters`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Public as `id` |
| `name`, `code` | string | Codes unique per subject |
| `classId`, `className`, `classCode` | ObjectId, string, string | Denormalized from parent subject/class |
| `subjectId`, `subjectName`, `subjectCode` | ObjectId, string, string | Reference to `subjects._id` plus denormalized fields |
| `status` | `active` \| `inactive` | Public API returns active only |
| `createdAt`, `updatedAt` | Date | Set on admin creation |

Indexes: `{ status: 1, name: 1 }`, `{ subjectId: 1, name: 1 }`, `{ classId: 1, name: 1 }`, unique `{ subjectId: 1, code: 1 }`.

### `questions`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Public as `id` |
| `classId`, `className` | ObjectId, string | Required |
| `subjectId`, `subjectName` | ObjectId, string | Required |
| `chapterId`, `chapterName` | ObjectId \| null, string \| null | Chapter is optional; absent/empty input stores `null` |
| `type` | `mcq` \| `single_choice` \| `multiple_choice` \| `true_false` | |
| `question` | string | 5–3000 chars via admin API |
| `options` | string[] | 2–6 options via admin API |
| `correctAnswer` | string \| string[] | Stored from validated `correctIndexes`/option values; never returned publicly or in active exam sessions |
| `explanation` | string | Required by admin API (10–5000 chars); never returned publicly or in active exam sessions |
| `difficulty` | `easy` \| `medium` \| `hard` | Default `medium` for admin-created questions |
| `marks` | number | 1–100, default 1 |
| `status` | `active` \| `inactive` \| `draft` \| `review` \| `published` \| `archived` | Public API returns only `active` and `published` |
| `code` | string? | Optional admin-supplied code (max 60) |
| `tags` | string[] | Optional (up to 20 tags of 1–40 chars) |
| `examSources` | string[]? | Optional (up to 50 exam names/years of 1–120 chars, e.g. `11th BCS`, `DU(C) 12-13`). Omitted when empty; API DTOs always expose `examSources: string[]` (`[]` for legacy records) |
| `dedupeKey` | string? | Generated from normalized question/academic content; sparse unique index prevents duplicates |
| `createdBy` | string? | Admin user id from `X-User-Id` for admin-created questions |
| `createdAt`, `updatedAt` | Date | Admin timestamps |

Indexes: `{ status: 1, subjectId: 1, difficulty: 1 }`, `{ status: 1, chapterId: 1 }`, `{ status: 1, classId: 1 }`, unique sparse `{ dedupeKey: 1 }`.

Public queries apply both a projection excluding `correctAnswer`/`explanation` and `toPublicQuestion()` DTO allowlisting. Instant exam creation reads answer keys server-side to build a separate `answerKey`; active/public exam payloads contain only `PublicQuestion` snapshots.

## Profile collection (`api/`)

### `profiles`

Implemented in `api/src/modules/profiles/profile.service.ts`. Keyed by the authenticated user id (`_id` is the Better Auth user id string, not an ObjectId).

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | string | Better Auth user id from `X-User-Id` |
| `role` | `admin` \| `student` | Role of the owner at save time |
| `name` | string | 1–120 chars |
| `email` | string | Copied from `X-User-Email` / existing profile; not editable via profile API |
| `image` | string \| null | Validated http/https URL (max 2048) or null (URL or ImgBB upload result) |
| `classId` | string \| null | Optional ObjectId string; must reference an existing `classes` document |
| `className`, `classCode` | string \| null | Denormalized from the selected class |
| `institution` | string | Max 200 chars, default `""` |
| `phone` | string | Max 30 chars, default `""` |
| `bio` | string | Max 500 chars, default `""` |
| `createdAt`, `updatedAt` | Date | Set on upsert/save |

Indexes: `{ role: 1, updatedAt: -1 }` (`role_updated`). GET synthesizes a default view when no document exists yet (name derived from email local part or role default).

## Dashboard workspace collections (`api/`)

Persistence is implemented in `api/src/modules/dashboard/dashboard.service.ts`. Documents are keyed by the authenticated user id (`_id` is the Better Auth user id string).

### `admin_dashboards`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | string | Better Auth user id from `X-User-Id` |
| `state` | object | Strict admin workspace shape |
| `createdAt` | Date | Set on upsert insert |
| `updatedAt` | Date | Set on every save |

Allowed `state` keys: optional `version` (integer); record `settings`; arrays `questions`, `academicNodes`, `exams`, `attempts`, `submissions`, `students`, `materials`, `reports`, `announcements`, `team`, `auditLogs`, `activities`, `alerts`, `registrations`, `participation`, `engagement`, `difficultyMix`. Unknown keys are rejected; items inside arrays are opaque (`z.unknown()`), so client workspace data is not schema-validated per item.

### `student_dashboards`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | string | Better Auth user id from `X-User-Id` |
| `state` | object | Strict student workspace shape |
| `createdAt`, `updatedAt` | Date | Upsert timestamps |

Allowed `state` keys: record `profile`; arrays `courses`, `questions`, `materials`, `tests`, `exams`, `results`, `attempts`, `notifications`, `activities`, `performance`; string arrays `bookmarkedQuestionIds`, `bookmarkedMaterialIds`, `registeredExamIds`. Unknown keys are rejected.

These collections rely on `_id` uniqueness and have no extra secondary indexes or TTL.

## Instant exam collection (`api/`)

### `exam_sessions`

Defined in `api/src/modules/examinations/instant-exam.model.ts`. Public exams may be anonymous; sessions created/fetched/submitted with internal auth or through `/api/v1/student/exams` are attributed to an owner.

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Public session id |
| `ownerId` | string? | Authenticated owner user id when attributed |
| `ownerRole` | `admin` \| `student`? | Owner role when attributed |
| `scope` | `{ type: 'subject', subjectId }` \| `{ type: 'chapters', chapterIds[] }` | Normalized selection used to create the session |
| `questionCount` | number | 1–50 requested count |
| `durationMinutes` | number | 1–300; defaults to `questionCount` |
| `durationSeconds` | number | `durationMinutes * 60` |
| `startedAt` | Date | Session start |
| `expiresAt` | Date | `startedAt + durationSeconds` |
| `status` | `'active' \| 'submitted'` | Session state |
| `submittedAt` | Date? | Set on submission |
| `questions` | PublicQuestion[] | Shuffled snapshot of public DTO questions, no answer keys |
| `answerKey` | `{ questionId, correctIndexes: number[], explanation? }[]` | Server-only; never included in active session views |
| `result` | InstantExamResult? | Set on submission; score/total/percent/counts/timeSpent plus review `answers` with `correctIndexes`, `correct`, `marksAwarded`, optional `explanation` |

Submission uses a conditional update (`_id` + `status: 'active'`) and idempotent early return when already submitted. Submitting an anonymous session with an owner adds ownership; an existing owner is preserved and other users receive `403 FORBIDDEN`. Expired sessions are not deleted; submissions after `expiresAt + 30s` return `410 EXAM_EXPIRED`.

Indexes: `{ ownerId: 1, status: 1 }` (`owner_status`), `{ ownerId: 1, submittedAt: -1 }` (`owner_submitted`). No TTL yet; cleanup policy is pending.

## Notification collection (`api/`)

### `notifications`

Implemented in `api/src/modules/notifications/notification.service.ts`; ownership is always `userId` + `role`.

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Returned as `id` |
| `userId` | string | Owning Better Auth user id (`X-User-Id`) |
| `role` | `admin` \| `student` | Role partition; queries always filter both fields |
| `type` | string | Event type, e.g. `exam_result`, `exam_submission`, `profile_updated`, `question_created` |
| `title` | `{ en: string, bn: string }` | Localized title |
| `body` | `{ en: string, bn: string }` | Localized body |
| `href` | string \| null | In-app navigation path (validated to start with `/` and not `//`) |
| `read` | boolean | Default `false` |
| `readAt` | Date \| null | Set when marked read |
| `createdAt` | Date | Creation time |
| `dedupeKey` | string? | User-scoped key formatted `<base>:<role>:<userId>`; sparse unique prevents duplicate event notifications |

Indexes: `{ userId: 1, role: 1, createdAt: -1 }` (`user_role_created`), `{ userId: 1, role: 1, read: 1 }` (`user_role_read`), unique sparse `{ dedupeKey: 1 }`.

Automatic events:

- Student exam submission → `exam_result` for the student (dedupe base `exam-submitted:<sessionId>`, href `/dashboard/student/results`) and `exam_submission` for every admin user (dedupe base `student-exam-submitted:<sessionId>`, href `/admin/results`).
- Profile save → `profile_updated` for that user (href to admin or student profile page).
- Admin question creation → `question_created` for all admin users (dedupe base `question-created:<questionId>`, href `/admin/questions/<questionId>`).

## Notes collection (`api/`)

### `notes`

PDF study-material metadata stored in MongoDB; the PDF binary lives in Supabase Storage (`storagePath` is never exposed in DTOs). Implemented in `api/src/modules/notes/`.

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Returned as `id` |
| `title` | `{ en: string, bn: string }` | `titleEn` required; `titleBn` defaults to English when omitted |
| `description` | string | Optional, max 1000 chars |
| `classId`, `className` | ObjectId \| null, string \| null | Optional verified class with denormalized name |
| `subjectId`, `subjectName` | ObjectId \| null, string \| null | Optional verified subject with denormalized name |
| `chapterId`, `chapterName` | ObjectId \| null, string \| null | Optional verified chapter (must belong to subject) with denormalized name |
| `status` | `published` \| `draft` | Defaults to `published`; drafts are only visible to admins |
| `tags` | string[] | Up to 10 trimmed tags (1–40 chars) |
| `fileName` | string | Sanitized display filename forced to `.pdf` |
| `storagePath` | string | Internal Supabase object path (`notes/<timestamp>-<uuid>-<slug>.pdf`); excluded from DTOs |
| `mimeType` | `application/pdf` | Validated PDF |
| `fileSizeBytes` | number | ≤ 20 MB, `%PDF-` magic bytes verified |
| `downloads` | number | Incremented on `GET .../file?download=1` |
| `uploadedBy` | string | Better Auth admin user id |
| `uploadedByName` | string \| null | Uploader display name |
| `createdAt`, `updatedAt` | Date | Timestamps |

Indexes: `{ status: 1, createdAt: -1 }` (`status_created`), `{ status: 1, subjectId: 1, chapterId: 1 }` (`status_subject_chapter`), `{ classId: 1, status: 1 }` (`class_status`). Deletion removes the MongoDB document and the storage object.

## Index management

`api/src/config/indexes.ts` defines indexes for the collections above (including `notes`); `api/src/scripts/ensure-indexes.ts` (`npm run indexes` in `api/`) creates them with `createIndexes`. Because unique indexes (class/subject/chapter codes, question and notification `dedupeKey`) can fail on existing duplicate data, audit for duplicates before running against a populated database. Dashboard collections are not touched by the script and rely on `_id`.

## Pending

- Seed/migration/versioning strategy for academic content and workspace snapshots.
- TTL/cleanup strategy for `exam_sessions`.
- Collections and indexes for production question versioning/review, admin-authored/scheduled exams, practice history/bookmarks, audit logs and account lifecycle.
- Retention/deletion rules for user, note and learning data.
- Additional dashboard/exam access-pattern indexes if needed at scale.
