# SHUNNO — Database Design

**Status:** Current MongoDB usage covers Better Auth collections in `web/`, read-only academic collections plus dashboard workspace snapshots and instant exam sessions in `api/`. Academic indexes are defined in code and can be created with `npm run indexes`. Custom indexes/cleanup for the new dashboard/exam collections and production domain collections are pending.

## Environment and ownership

- MongoDB connection settings are environment-only: `MONGODB_URI` and `DB_NAME` (default `shunno` in the API configuration; set explicitly for `web/`).
- Each package owns its own cached client: `web/src/lib/mongo.ts` serves Better Auth, and `api/src/config/database.ts` serves the Express API. Both reuse connections across hot reloads/process lifetime.
- The API uses a 5-second server selection timeout and reports database unavailability as `503` rather than crashing. `GET /health/ready` pings the database with a 2.5-second timeout.
- `DB_NAME=shunno` is the standardized value in both `.env.example` files. Confirm the production database name before deploying; do not point local development at production.

## Better Auth collections (`web/`)

Better Auth manages its own collections through the MongoDB adapter:

- `user`: identity, name, email verification state, image, timestamps, and server-controlled `role` (`student` defaults; `admin` allowed; clients cannot set it).
- `session`: active sessions with a 7-day expiration and daily update age.
- `account`: authentication provider accounts, including Google OAuth identities.
- `verification`: verification records.
- `rateLimit`: database-backed rate limiting state.

Transactions are disabled in the adapter for standalone MongoDB compatibility. Email verification is disabled for the current MVP.

## Academic collections (`api/`)

The Express API reads these collections. Type definitions live in `api/src/modules/academic/*/*.types.ts`; public responses use explicit allowlist DTOs, not raw documents.

### `classes`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Public as `id` |
| `name` | string | Required for public rendering |
| `code` | string | Unique index |
| `level` | `primary` \| `secondary` \| `higher_secondary` | |
| `status` | `active` \| `inactive` | Public API returns `active` only |

Indexes: `{ status: 1, name: 1 }`, unique `{ code: 1 }`.

### `subjects`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Public as `id` |
| `name`, `code` | string | |
| `classId` | ObjectId | Reference to `classes._id` |
| `className`, `classCode` | string | Denormalized display fields |
| `status` | `active` \| `inactive` | Public API returns `active` only |

Indexes: `{ status: 1, name: 1 }`, `{ classId: 1, name: 1 }`, unique `{ classId: 1, code: 1 }`.

### `chapters`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Public as `id` |
| `name`, `code` | string | |
| `classId` | ObjectId | Reference to `classes._id` |
| `className`, `classCode` | string | Denormalized display fields |
| `subjectId` | ObjectId | Reference to `subjects._id` |
| `subjectName`, `subjectCode` | string | Denormalized display fields |
| `status` | `active` \| `inactive` | Public API returns `active` only |

Indexes: `{ status: 1, name: 1 }`, `{ subjectId: 1, name: 1 }`, `{ classId: 1, name: 1 }`, unique `{ subjectId: 1, code: 1 }`.

### `questions`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Public as `id` |
| `classId`, `className` | ObjectId, string | |
| `subjectId`, `subjectName` | ObjectId, string | |
| `chapterId`, `chapterName` | ObjectId, string | |
| `type` | `mcq` \| `single_choice` \| `multiple_choice` \| `true_false` | |
| `question` | string | |
| `options` | string[] | |
| `correctAnswer` | unknown | Stored for scoring; never returned publicly or in active exam sessions |
| `explanation` | string | Optional; never returned publicly or in active exam sessions |
| `difficulty` | `easy` \| `medium` \| `hard` | |
| `marks` | number | |
| `status` | `active` \| `inactive` \| `draft` \| `review` \| `published` \| `archived` | Public API returns only `active` and `published` |

Indexes: `{ status: 1, subjectId: 1, difficulty: 1 }`, `{ status: 1, chapterId: 1 }`, `{ status: 1, classId: 1 }`.

Public question queries apply both a projection excluding `correctAnswer`/`explanation` and `toPublicQuestion()` DTO allowlisting. Instant exam creation reads answer keys server-side to build a separate `answerKey`; public/active exam payloads only contain `PublicQuestion` snapshots.

## Dashboard workspace collections (`api/`)

Dashboard workspace persistence is implemented in `api/src/modules/dashboard/dashboard.service.ts`. Documents are keyed by the authenticated user id (`_id` is the Better Auth user id string, not an ObjectId).

### `admin_dashboards`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | string | Better Auth user id from `X-User-Id` |
| `state` | object | Strict admin workspace shape (see below) |
| `createdAt` | Date | Set on upsert insert |
| `updatedAt` | Date | Set on every save |

Allowed `state` keys: optional `version` (integer); arrays `questions`, `academicNodes`, `exams`, `attempts`, `submissions`, `students`, `materials`, `reports`, `announcements`, `team`, `auditLogs`, `activities`, `alerts`, `registrations`, `participation`, `engagement`, `difficultyMix`; and record `settings`. Unknown keys are rejected by Zod. Items inside arrays are currently opaque (`z.unknown()`), so client-side workspace data is not schema-validated per item.

### `student_dashboards`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | string | Better Auth user id from `X-User-Id` |
| `state` | object | Strict student workspace shape (see below) |
| `createdAt` | Date | Set on upsert insert |
| `updatedAt` | Date | Set on every save |

Allowed `state` keys: `profile` (record); arrays `courses`, `questions`, `materials`, `tests`, `exams`, `results`, `attempts`, `notifications`, `activities`, `performance`; string arrays `bookmarkedQuestionIds`, `bookmarkedMaterialIds`, `registeredExamIds`. Unknown keys are rejected.

No custom secondary indexes or TTL are defined for these collections; `_id` uniqueness is sufficient for per-user lookups and upserts.

## Instant exam collection (`api/`)

### `exam_sessions`

Defined in `api/src/modules/examinations/instant-exam.model.ts`; public sessions are anonymous (not yet tied to a user id).

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Public session id |
| `scope` | `{ type: 'subject', subjectId }` \| `{ type: 'chapters', chapterIds[] }` | Normalized selection used to create the session |
| `questionCount` | number | 1–50 requested count |
| `durationMinutes` | number | 1–300; defaults to `questionCount` |
| `durationSeconds` | number | `durationMinutes * 60` |
| `startedAt` | Date | Session start |
| `expiresAt` | Date | `startedAt + durationSeconds` |
| `status` | `'active' \| 'submitted'` | Session state |
| `submittedAt` | Date? | Set on submission |
| `questions` | PublicQuestion[] | Shuffled snapshot of public DTO questions, no answer keys |
| `answerKey` | `{ questionId, correctIndexes: number[], explanation? }[]` | Server-only; never returned while active or directly in session views |
| `result` | InstantExamResult? | Set on submission; contains score/total/percent/counts/timeSpent and review `answers` with `correctIndexes`, `correct`, `marksAwarded`, optional `explanation` |

Submission uses a conditional update (`_id` + `status: 'active'`) and idempotent early return when already submitted. Expired sessions are not deleted; submissions after `expiresAt + 30s` are rejected with `410 EXAM_EXPIRED`. Cleanup/TTL and user ownership are pending.

## Index management

`api/src/config/indexes.ts` defines indexes for the academic collections above. `api/src/scripts/ensure-indexes.ts` (`npm run indexes` in `api/`) creates them with `createIndexes`. Because unique indexes can fail on existing duplicate data, check for duplicates before running the script against a populated database. Dashboard and exam-session collections currently have no extra indexes and are not touched by the script.

## Pending

- Seed data and migration/versioning strategy for academic collections and open-question items inside workspace snapshots.
- TTL/cleanup strategy for instant `exam_sessions`, and optional account ownership/result history links.
- Collections and indexes for production question versioning/review, practice sessions, bookmarks, admin-authored exams, assignments, answers, rankings, study materials, notifications, and audit logs.
- Retention/deletion rules for user and learning data.
- Custom indexes for dashboard/exam access patterns if needed at scale.
