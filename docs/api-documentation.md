# SHUNNO — API Documentation

**Status:** Implemented in `api/` (Express.js + TypeScript + MongoDB). The API provides public academic, question bank, practice, instant exam and AI endpoints; internal-auth Notes & PDF endpoints; role-protected admin/student endpoints for dashboards, overview, questions, academics, profiles, notifications, search, student exams and statistics; and health endpoints. Request IDs, Zod validation and a consistent error envelope apply across the API.

## Base URL

- Local development: `http://localhost:5000`
- Configurable with `PORT`; allowed browser origins via `CLIENT_ORIGIN` (comma-separated, default `http://localhost:3000`).

## Conventions

### Request ID

Every response includes `X-Request-Id`. A client-provided `X-Request-Id` is echoed only when it is 1–128 characters matching `[A-Za-z0-9._:-]`; otherwise a UUID is generated. Error responses include the same value in `error.requestId`.

### Success envelopes

- List endpoints return `{ "data": [...], "meta": { ... } }` (notifications use `meta.total`/`meta.unreadCount`; practice and search include their own metadata).
- Detail/session endpoints return `{ "data": { ... } }`.
- Health endpoints return `{ "data": { ... } }`.
- `GET /` retains `{ "message": "SHUNNO API is running" }`.

Paginated `meta`:

```json
{
  "page": 2,
  "limit": 20,
  "total": 42,
  "totalPages": 3,
  "hasNextPage": true,
  "hasPreviousPage": true
}
```

Pagination defaults: `page=1`, `limit=20`; maximum `limit=100`.

### Error envelope

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please review the submitted information.",
    "requestId": "3f2c...",
    "details": [{ "path": "limit", "message": "Too small: expected number to be >=1" }]
  }
}
```

| Status | Code | Meaning |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Invalid query/path/body input, unknown field, or duplicate/out-of-scope answer |
| 400 | `INSUFFICIENT_QUESTIONS` | Requested instant-exam count exceeds available answerable questions; `details` has `{ available, requested }` |
| 400 | `BAD_REQUEST` | Malformed JSON body or body-parser client error |
| 401 | `UNAUTHORIZED` | Missing/invalid internal bearer token or user context headers |
| 403 | `FORBIDDEN` | Role mismatch on protected routes, or access to another owner's exam session |
| 404 | `NOT_FOUND` | Unknown route or resource not found |
| 404 | `FILE_NOT_FOUND` | Note PDF object missing from Supabase Storage |
| 409 | `DUPLICATE_ACADEMIC_NODE` | Manual class/subject/chapter code already exists |
| 410 | `EXAM_EXPIRED` | Instant exam submission after `expiresAt` plus 30-second grace |
| 413 | `PAYLOAD_TOO_LARGE` | JSON body exceeds the route limit (100kb default, 512kb dashboard paths) |
| 413 | `FILE_TOO_LARGE` | PDF note exceeds the 20 MB limit |
| 429 | `RATE_LIMITED` | Too many SHUNNO AI requests (30/minute per IP) |
| 400 | `INVALID_FILE` \| `INVALID_FILE_TYPE` | Missing/empty PDF body or missing `%PDF-` magic bytes |
| 400 | `INVALID_CLASS` \| `INVALID_SUBJECT` \| `INVALID_CHAPTER` | Note references an academic node that does not exist |
| 500 | `INTERNAL_SERVER_ERROR` | Unexpected server failure (no internal details exposed) |
| 502 | `AI_UPSTREAM_ERROR` | Gemini primary and fallback both failed |
| 502 | `STORAGE_UPLOAD_FAILED` \| `STORAGE_DOWNLOAD_FAILED` \| `STORAGE_DELETE_FAILED` | Supabase Storage operation failed |
| 503 | `DATABASE_NOT_CONFIGURED` | `MONGODB_URI` not configured for a database-dependent route |
| 503 | `AUTH_NOT_CONFIGURED` | `API_INTERNAL_TOKEN` not configured on the API |
| 503 | `AI_NOT_CONFIGURED` | `GEMINI_API_KEY` not configured |
| 503 | `STORAGE_NOT_CONFIGURED` | Supabase Storage env vars are not configured for note files |
| 503 | `SERVICE_UNAVAILABLE` | Readiness ping failed/timed out |

### Transport/security behavior

- Helmet headers; `X-Powered-By` disabled.
- CORS allows only origins in `CLIENT_ORIGIN`; allowed headers include `Content-Type`, `Authorization`, `X-Request-Id`, `Idempotency-Key`; `X-Request-Id` is exposed. Internal headers are sent server-to-server by the web BFF.
- JSON bodies: `100kb` default, `512kb` only on exact `/api/v1/admin/dashboard` and `/api/v1/student/dashboard` paths.
- Structured JSON request logs controlled by `LOG_LEVEL`.

### Internal auth (protected routes)

Protected admin/student routes are server-to-server and require:

```http
Authorization: Bearer <API_INTERNAL_TOKEN>
X-User-Id: <better-auth-user-id>
X-User-Role: admin | student
X-User-Email: <optional email>
```

- Bearer token compared in constant time (minimum 32 characters). Unset token config returns `503 AUTH_NOT_CONFIGURED`; wrong/missing credentials `401`.
- `X-User-Id` non-empty (max 128 chars); `X-User-Role` `admin` or `student`; otherwise `401`.
- Each route enforces its role (`403 FORBIDDEN` on mismatch). Never expose `API_INTERNAL_TOKEN` to browsers.

## Public endpoints

### `GET /`, `GET /health`, `GET /health/ready`

- `/` returns `{ "message": "SHUNNO API is running" }` without a database.
- `/health` returns `{ data: { status: "ok", service: "shunno-api", timestamp } }`.
- `/health/ready` pings MongoDB (2.5s timeout): `200` with `{ data: { status: "ready", service, checks: { database: "up" }, timestamp } }`, or `503 DATABASE_NOT_CONFIGURED` / `503 SERVICE_UNAVAILABLE`.

### Academic catalogs

- `GET /api/v1/classes` — active classes sorted by name. Query: `page`, `limit`, `level` (`primary` | `secondary` | `higher_secondary` | `competitive_exam`), `q` (max 100; searches `name`/`code`). Item: `{ id, name, code, level }`.
- `GET /api/v1/subjects` — active subjects sorted by name. Query: `page`, `limit`, `classId`, `q`. Item: `{ id, name, code, classId, className, classCode }`.
- `GET /api/v1/chapters` — active chapters sorted by name. Query: `page`, `limit`, `classId`, `subjectId`, `q`. Item: `{ id, name, code, classId, className, classCode, subjectId, subjectName, subjectCode }`.

### `GET /api/v1/questions`

Returns only `active`/`published` questions, sorted by question then id; draft/review/inactive/archived are excluded.

Query (strict): `page`, `limit`, `classId`, `subjectId`, `chapterId`, `type` (`mcq` | `single_choice` | `multiple_choice` | `true_false`), `difficulty` (`easy` | `medium` | `hard`), `q` (max 100, regex-escaped).

Public item allowlist DTO:

```json
{
  "id": "65f...",
  "classId": "65f...",
  "className": "Class 10",
  "subjectId": "65f...",
  "subjectName": "Physics",
  "chapterId": "65f...",
  "chapterName": "Motion",
  "type": "mcq",
  "question": "What is speed?",
  "options": ["Distance / time", "Time / distance"],
  "difficulty": "easy",
  "marks": 1
}
```

`chapterId`/`chapterName` may be `null` for questions without a chapter. `correctAnswer` and `explanation` are excluded by MongoDB projection and DTO allowlist.

### `GET /api/v1/questions/:id`

Returns one public question by 24-char ObjectId. `400 VALIDATION_ERROR` for malformed id; `404 NOT_FOUND` when missing or not public.

## Practice endpoints

Public. Only published/active answerable questions (at least one resolvable correct option) are used.

### `GET /api/v1/practice/options`

```json
{
  "data": {
    "subjects": [
      { "id": "65f...", "name": "English", "classId": "65f...", "className": "Government Job Preparation", "questionCount": 60 }
    ],
    "chapters": [
      { "id": "65f...", "name": "Appropriate Preposition", "subjectId": "65f...", "subjectName": "English", "questionCount": 4 }
    ]
  }
}
```

### `GET /api/v1/practice/questions`

Query (strict): `subjectId` and/or `chapterId` required (plus optional `classId`), `limit` 1–10 default 10, `exclude` comma-separated question ids (max 200 ids, string max 6000 chars).

Returns a random page:

```json
{
  "data": [ /* PublicQuestion items */ ],
  "meta": {
    "subjectId": "65f...",
    "chapterId": "65f...",
    "limit": 10,
    "available": 60,
    "remaining": 50,
    "hasMore": true
  }
}
```

`subjectId`/`chapterId` appear in `meta` only when supplied. `available` is the total answerable count for the filter; `remaining` excludes already-seen and selected questions.

### `POST /api/v1/practice/questions/:id/answer`

Immediate answer review for one public question. Body (strict):

```json
{ "selectedIndexes": [1] }
```

`selectedIndexes`: 1–10 integers from 0 to 50; deduplicated/sorted server-side; out-of-range indexes return `400 VALIDATION_ERROR`; unknown/non-public question returns `404 NOT_FOUND`.

Response:

```json
{
  "data": {
    "questionId": "65f...",
    "selectedIndexes": [1],
    "correctIndexes": [1],
    "correct": true,
    "explanation": "Detailed explanation..."
  }
}
```

This dedicated review endpoint and submitted exam reviews are the only places correct answers/explanations are exposed.

## Instant examination endpoints

Instant exams are public and server-authoritative. Create/fetch/submit routes also run `optionalInternalAuth`: when valid internal auth headers are present, ownership (`ownerId`, `ownerRole`) is attached. An owned session is only accessible to its owner (`403 FORBIDDEN` otherwise, including anonymous callers). Submitting an anonymous session with an owner attributes it; resubmitting an owned session keeps the original owner.

### `GET /api/v1/exams/instant/options`

Returns published answerable subjects and chapters sorted by name with question counts:

```json
{
  "data": {
    "subjects": [{ "id": "65f...", "name": "Physics", "questionCount": 5 }],
    "chapters": [
      { "id": "65f...", "name": "Motion", "subjectId": "65f...", "subjectName": "Physics", "questionCount": 5 }
    ]
  }
}
```

### `GET /api/v1/exams/instant/suggestions`

Query (strict): `classId` (optional ObjectId), `limit` (1–20 default 6).

Groups published answerable questions by chapter. When a requested `classId` has matching chapters (`matchedClass: true`) suggestions come from that class; otherwise all classes are used. Sorted by question count then chapter name; `recommendedCount = min(10, questionCount)`.

```json
{
  "data": {
    "requestedClassId": "65f...",
    "matchedClass": true,
    "suggestions": [
      {
        "chapterId": "65f...",
        "chapterName": "Appropriate Preposition",
        "subjectId": "65f...",
        "subjectName": "English",
        "classId": "65f...",
        "className": "Government Job Preparation",
        "questionCount": 4,
        "recommendedCount": 4
      }
    ]
  }
}
```

### `POST /api/v1/exams/instant`

Body (strict):

```json
{
  "scope": { "type": "subject", "subjectId": "65f..." },
  "questionCount": 5,
  "durationMinutes": 10
}
```

- `scope`: `{ "type": "subject", "subjectId": "<ObjectId>" }` or `{ "type": "chapters", "chapterIds": ["<ObjectId>", "..."] }` (1–50 ids, duplicates removed).
- `questionCount`: integer 1–50.
- `durationMinutes`: optional integer 1–300; defaults to `questionCount` (one minute per question).
- Responses: `201 { data: InstantExamSession }` (`status: "active"`); `400 VALIDATION_ERROR`; `400 INSUFFICIENT_QUESTIONS` with `details: { available, requested }`.

Active session view:

```json
{
  "id": "65f...",
  "status": "active",
  "durationMinutes": 10,
  "durationSeconds": 600,
  "startedAt": "2026-12-23T00:00:00.000Z",
  "expiresAt": "2026-12-23T00:10:00.000Z",
  "serverTime": "2026-12-23T00:00:00.000Z",
  "questions": [ /* PublicQuestion snapshots */ ]
}
```

The session view contains only `id`, `status`, `durationMinutes`, `durationSeconds`, `startedAt`, `expiresAt`, `serverTime`, `questions`, and (once submitted) `result`. It does not expose `scope`, `questionCount`, `ownerId`, `submittedAt`, `correctAnswer`, `explanation`, or `answerKey`.

### `GET /api/v1/exams/instant/:id`

Returns the session (`active` or `submitted` with `result`). `400 VALIDATION_ERROR` for malformed id; `404 NOT_FOUND`; `403 FORBIDDEN` when the session is owned by another user.

### `POST /api/v1/exams/instant/:id/submit`

Body (strict):

```json
{
  "answers": [
    { "questionId": "65f...", "selectedIndexes": [1] }
  ]
}
```

- Up to 50 answers; each `questionId` must belong to the session once; `selectedIndexes` integers 0–50 (max 20 entries, deduplicated/sorted server-side) within option range. Invalid/duplicate/out-of-range return `400 VALIDATION_ERROR`.
- Unanswered questions score 0; omit them.
- Exact-set scoring per question; correct earns `marks`, otherwise 0. `percent = score / totalMarks * 100` rounded to 2 decimals; `timeSpentSeconds` clamped to `[0, durationSeconds]`.
- Idempotent: already-submitted sessions return the stored result (`200`) without recomputation.
- Beyond `expiresAt + 30s` returns `410 EXAM_EXPIRED` without modifying the session.
- `200` with `{ data: InstantExamSession }`, `status: "submitted"`, and `result`:

```json
{
  "score": 1,
  "totalMarks": 2,
  "percent": 50,
  "correctCount": 1,
  "totalCount": 2,
  "timeSpentSeconds": 42,
  "answers": [
    {
      "questionId": "65f...",
      "selectedIndexes": [1],
      "correctIndexes": [1],
      "correct": true,
      "marksAwarded": 1,
      "explanation": "Speed is distance divided by time."
    }
  ]
}
```

`result.answers` includes one entry per session question (unanswered have empty `selectedIndexes`); review fields appear only after submission.

## SHUNNO AI

### `POST /api/v1/ai/chat`

Public. Body (strict):

```json
{
  "messages": [
    { "role": "user", "content": "Explain photosynthesis in Bangla." }
  ]
}
```

- `messages`: 1–20 entries, each `{ role: "user" | "assistant", content: 1–4000 chars }`; the last message must be from `user` (otherwise `400 VALIDATION_ERROR`).
- Server calls Gemini using `GEMINI_AI_MODEL`; if that fails, tries `GEMINI_AI_FALLBACK_MODEL` (when different); both failing returns `502 AI_UPSTREAM_ERROR`. Missing key returns `503 AI_NOT_CONFIGURED`.
- In-memory rate limit: 30 requests/minute per IP → `429 RATE_LIMITED`.
- Response: `{ "data": { "reply": "...", "model": "gemini-3.5-flash-lite", "fallbackUsed": false } }`.

## Protected Admin endpoints (`/api/v1/admin/*`, role `admin`)

### Dashboards

- `GET /api/v1/admin/dashboard` → `{ data: { state: object | null, updatedAt: string | null } }` for `X-User-Id`.
- `PUT /api/v1/admin/dashboard` — body `{ state }` (strict envelope; allowed keys: optional `version`, record `settings`, arrays `questions`, `academicNodes`, `exams`, `attempts`, `submissions`, `students`, `materials`, `reports`, `announcements`, `team`, `auditLogs`, `activities`, `alerts`, `registrations`, `participation`, `engagement`, `difficultyMix`; array items are opaque). Returns `200 { data: { updatedAt } }`; 512kb limit.

### `GET /api/v1/admin/overview`

DB-backed overview (redacted — no answers/explanations):

```json
{
  "data": {
    "counts": {
      "questions": { "total": 0, "published": 0, "draft": 0, "review": 0, "archived": 0, "active": 0, "inactive": 0 },
      "subjects": 0, "chapters": 0, "classes": 0, "students": 0, "admins": 0,
      "examSessions": { "total": 0, "submitted": 0, "active": 0 }
    },
    "difficultyMix": { "easy": 0, "medium": 0, "hard": 0 },
    "recentQuestions": [
      { "id": "65f...", "question": "...", "subjectName": "Physics", "chapterName": "Motion", "difficulty": "easy", "status": "published", "updatedAt": "..." }
    ],
    "recentSubmissions": [
      { "sessionId": "65f...", "ownerName": "Student Name", "submittedAt": "...", "percent": 80, "score": 4, "totalMarks": 5, "correctCount": 4, "totalCount": 5 }
    ],
    "topSubjects": [
      { "id": "65f...", "name": "Physics", "code": "PHY", "questionCount": 10 }
    ]
  }
}
```

### Question CRUD

- `GET /api/v1/admin/questions` — query (strict): `page`, `limit`, `classId`, `subjectId`, `chapterId`, `status` (`active` | `inactive` | `draft` | `review` | `published` | `archived`), `type`, `difficulty`, `q` (max 100; searches question/code/tags). Sorted by `updatedAt` desc. Returns paginated `AdminQuestion` including `correctIndexes`, `explanation`, `status`, `tags`, `examSources`, optional `code`/`createdBy`/`createdAt`/`updatedAt`.
- `POST /api/v1/admin/questions` — strict body:
  - `classId`, `subjectId` (required ObjectIds, must exist); `chapterId` optional ObjectId or `null`/empty (must belong to subject when provided; stored `null` when absent);
  - `type` default `mcq`; `question` 5–3000 chars; `options` 2–6 strings (1–500 chars each); `correctIndexes` 1–6 integers 0–5 (deduplicated/sorted, validated against options and type — multiple-choice allows multiple, others require one); `explanation` 10–5000 chars; `difficulty` default `medium`; `marks` integer 1–100 default 1; `status` optional; `code` optional max 60; `tags` optional up to 20 strings (1–40 chars, default `[]`); `examSources` optional up to 50 strings (1–120 chars, default `[]`; omitted in MongoDB when empty and `$unset` on update when cleared).
  - Rejects duplicate question content (`dedupeKey`) and invalid answer shapes with `400 VALIDATION_ERROR`. Creates the question, returns `201 { data: AdminQuestion }`, and creates `question_created` notifications for all admins.
- `GET /api/v1/admin/questions/:id` — single question or `404`; `400` malformed id.
- `PUT`/`PATCH /api/v1/admin/questions/:id` — same strict input validation; updates class/subject/chapter denormalized names and timestamps; returns `200 { data: AdminQuestion }`.
- `DELETE /api/v1/admin/questions/:id` — deletes; returns `200 { data: { id, deleted: true } }` or `404`.

### Admin academics

- `GET /api/v1/admin/academics` → `{ data: { classes: [...], subjects: [...], chapters: [...] } }` — all nodes regardless of status, sorted by name, with ObjectIds serialized as strings.
- `POST /api/v1/admin/academics` — custom creation (strict):
  - `{ "kind": "subject", "classId": "<ObjectId>", "name": "2–160 chars" }`
  - `{ "kind": "chapter", "subjectId": "<ObjectId>", "name": "2–160 chars" }`
  - Parent must exist (`400 VALIDATION_ERROR` otherwise). Case-insensitive duplicate name in the same parent returns the existing item with `200`; new items get an auto-generated unique uppercase code and return `201` with the serialized document. Subjects are created `status: "active"` with denormalized class fields; chapters inherit class and subject denormalized fields.
- `POST /api/v1/admin/academics/classes` — `{ name, code (uppercase 2–60), level }`.
- `POST /api/v1/admin/academics/subjects` — `{ classId, name, code }`.
- `POST /api/v1/admin/academics/chapters` — `{ subjectId, name, code }`.
  Manual creation rejects duplicate codes with `409 DUPLICATE_ACADEMIC_NODE`; returns `201`.

### Profile

- `GET /api/v1/admin/profile` → `{ data: ProfileView }`.
- `PUT /api/v1/admin/profile` — strict body: `name` (1–120 required), `image` (http/https URL max 2048 or `null`, optional), `classId` (ObjectId or `null`/empty, optional; must exist in `classes`), `institution` (max 200 default `""`), `phone` (max 30 default `""`), `bio` (max 500 default `""`). Email and role are not editable (unknown fields rejected). Returns `200 { data: ProfileView }` and creates a `profile_updated` notification.

`ProfileView`: `{ userId, role, name, email, image, classId, className, classCode, institution, phone, bio, updatedAt }`. GET returns derived defaults when no profile document exists yet.

### Notifications

- `GET /api/v1/admin/notifications?filter=all|unread` (strict query; default `all`) → `{ data: NotificationView[], meta: { total, unreadCount } }`; latest 100 sorted by `createdAt` desc, scoped to the authenticated admin.
- `PUT /api/v1/admin/notifications` — body `{ "action": "mark-all-read" }`; marks all own unread notifications read; returns `{ data: { modifiedCount } }`.
- `PATCH /api/v1/admin/notifications/:id` — marks one own notification read; returns `{ data: NotificationView }`; `404` when missing/not owned.
- `DELETE /api/v1/admin/notifications/:id` — deletes one own notification; returns `{ data: { id, deleted: true } }`; `404` otherwise.

`NotificationView`: `{ id, type, title: { en, bn }, body: { en, bn }, href, read, readAt, createdAt }`.

### `GET /api/v1/admin/search?q=`

Strict `q` 1–100 chars. Returns:

```json
{
  "data": { "query": "...", "questions": [], "subjects": [], "chapters": [], "students": [] },
  "meta": { "query": "...", "counts": { "questions": 0, "subjects": 0, "chapters": 0, "students": 0 } }
}
```

Questions include id/question/subject/chapter/difficulty/status; subjects/chapters include name/code/parent names; students include id/name/email.

## Protected Student endpoints (`/api/v1/student/*`, role `student`)

### Dashboard workspace

- `GET /api/v1/student/dashboard` → `{ data: { state: object | null, updatedAt: string | null } }`.
- `PUT /api/v1/student/dashboard` — body `{ state }` (strict; allowed keys: record `profile`; arrays `courses`, `questions`, `materials`, `tests`, `exams`, `results`, `attempts`, `notifications`, `activities`, `performance`, and string arrays `bookmarkedQuestionIds`, `bookmarkedMaterialIds`, `registeredExamIds`). Returns `{ data: { updatedAt } }`; 512kb limit.

### `GET /api/v1/student/exams`

Returns the same options shape as `GET /api/v1/exams/instant/options`.

### `POST /api/v1/student/exams`

Creates an instant exam owned by the signed-in student (same strict body as public `POST /api/v1/exams/instant`). Returns `201 { data: InstantExamSession }` with `ownerId`/`ownerRole` persisted server-side.

### `GET /api/v1/student/exams/:id`

Returns the owned session; `403 FORBIDDEN` for another user's session; `404` missing.

### `PUT /api/v1/student/exams/:id`

Submits the owned attempt (same strict body as public submit) and returns `200 { data: InstantExamSession }` with result. On submission, creates a student `exam_result` notification (deduped per session) and `exam_submission` notifications for all admins; notification failures are logged and do not fail the submission. Another user's session returns `403 FORBIDDEN`.

### `GET /api/v1/student/stats`

Aggregates the signed-in student's submitted owned exam sessions:

```json
{
  "data": {
    "overview": {
      "examsTaken": 0, "averagePercent": 0, "bestPercent": 0,
      "totalQuestions": 0, "correctAnswers": 0, "accuracyPercent": 0,
      "totalTimeSeconds": 0, "totalScore": 0, "totalMarks": 0
    },
    "recentAttempts": [
      { "sessionId": "65f...", "submittedAt": "...", "percent": 80, "score": 4, "totalMarks": 5, "correctCount": 4, "totalCount": 5, "timeSpentSeconds": 120, "subjectName": "Physics", "chapterNames": ["Motion"] }
    ],
    "bySubject": [
      { "subjectName": "Physics", "attempts": 1, "correctCount": 4, "totalCount": 5, "accuracyPercent": 80 }
    ],
    "ranking": {
      "rank": 1, "totalStudents": 1, "averagePercent": 80,
      "leaderboard": [
        { "rank": 1, "displayName": "Student", "averagePercent": 80, "examsTaken": 1, "isCurrentUser": true }
      ]
    }
  }
}
```

`rank` is `null` when the student has no submitted owned attempts. Leaderboard aggregates submitted owned student sessions with profile names (fallback display name).

### Profile, notifications and search

- `GET/PUT /api/v1/student/profile` — same contract as admin profile.
- `GET/PUT/PATCH/DELETE /api/v1/student/notifications` — same contract as admin notifications, scoped to the authenticated student.
- `GET /api/v1/student/search?q=` — strict `q` 1–100; returns:

```json
{
  "data": {
    "query": "...",
    "questions": [ /* redacted: id, question, subjectId/Name, chapterId/Name, classId/Name, difficulty, marks */ ],
    "subjects": [ /* id, name, code, className, classId, questionCount */ ],
    "chapters": [ /* id, name, code, subjectName, subjectId, className, questionCount */ ],
    "exams": [ /* own submitted: sessionId, submittedAt, percent, score, totalMarks, correctCount, totalCount, subjectName, chapterNames */ ],
    "notifications": [ /* own: id, type, title{en,bn}, body{en,bn}, href, read, createdAt */ ]
  },
  "meta": { "query": "...", "counts": { "questions": 0, "subjects": 0, "chapters": 0, "exams": 0, "notifications": 0 } }
}
```

Subject/chapter `questionCount` reflects published question counts. Questions never expose answers/explanations. Exam and notification sections only include the signed-in student's own data.

## Notes & PDF endpoints (`/api/v1/notes*`, internal auth required)

All `/api/v1/notes*` routes require the internal bearer/user headers. Any authenticated role may browse published notes and fetch files; admin-only routes under `/api/v1/admin/notes*` require `admin`. Non-admins cannot see `draft` notes (a draft detail/file returns `404`). DTOs never expose `storagePath`.

- `GET /api/v1/notes` — strict query `q` (max 100; searches title/description/tags/filename), `classId`, `subjectId`, `chapterId`, `status` (`all` | `published` | `draft`; defaults to published for non-admins), `page` (default 1), `limit` (1–50, default 12). Returns `{ data: NoteDto[], meta: { pagination, summary: { total, published, drafts, downloads, totalSizeBytes } } }`.
- `GET /api/v1/notes/options` — `{ data: { classes, subjects, chapters } }` filter options with published note counts.
- `GET /api/v1/notes/:id` — `{ data: NoteDto }` or `404`.
- `GET /api/v1/notes/:id/file` — streams `application/pdf` inline (`Content-Disposition: inline`) or as an attachment when `?download=1` (increments `downloads`); `Cache-Control: private, no-store`; `404 FILE_NOT_FOUND` when the object is missing from storage.
- `GET /api/v1/admin/notes` — admin list with all statuses and full summary.
- `POST /api/v1/admin/notes` — binary PDF body (`Content-Type: application/pdf` or `application/octet-stream`, max 20 MB) plus a base64url JSON `X-Note-Meta` header: `titleEn` (2–160 required), optional `titleBn`, `description` (max 1000), optional `classId`/`subjectId`/`chapterId` (verified), `status` (`published` default | `draft`), `tags` (up to 10), optional `fileName`. Validates `%PDF-` magic bytes and stores the PDF in Supabase Storage plus metadata in MongoDB `notes`; returns `201 { data: NoteDto }`.
- `GET /api/v1/admin/notes/:id` — admin detail (including drafts).
- `PATCH`/`PUT /api/v1/admin/notes/:id` — update metadata (`titleEn`, `titleBn`, `description`, `classId`, `subjectId`, `chapterId`, `status`, `tags`; at least one field; strict). Returns `{ data: NoteDto }`.
- `PUT /api/v1/admin/notes/:id/file` — replace the PDF (binary body, optional base64url `X-Note-Filename`); returns `{ data: NoteDto }`.
- `DELETE /api/v1/admin/notes/:id` — deletes the document and storage object; returns `{ data: { id, deleted: true } }`.

`NoteDto`: `{ id, title: { en, bn }, description, classId, className, subjectId, subjectName, chapterId, chapterName, status, tags, fileName, mimeType: "application/pdf", fileSizeBytes, downloads, uploadedByName, createdAt, updatedAt }`.

## Web same-origin proxy endpoints (`web/`)

- `/api/backend/[...path]` — protected BFF; requires Better Auth session + role; allowlists `(admin|student)/<segment>(/<24-hex-id>)?`; forwards internal auth; 600,000-byte body cap; `401`/`403`/`404`/`413`/`500 AUTH_UNAVAILABLE`/`500 AUTH_NOT_CONFIGURED`/`502 UPSTREAM_UNAVAILABLE`.
- `/api/profile` — authenticated GET/PUT profile proxy (20,000-byte cap), syncs Better Auth user name/image after successful PUT.
- `/api/profile/image` — authenticated multipart upload (`file`); JPEG/PNG/WebP/GIF/AVIF up to 5 MB; returns `{ data: { url } }`; errors: `401 UNAUTHORIZED`, `400 VALIDATION_ERROR`, `413 PAYLOAD_TOO_LARGE`, `503 IMAGE_UPLOAD_NOT_CONFIGURED`, `502 IMAGE_UPLOAD_FAILED`. Uses server-only `IMGBB_API_KEY`.
- `/api/exams/[...path]` — allowlisted proxy for `instant`, `instant/options`, `instant/suggestions`, `instant/:id`, `instant/:id/submit`; GET/POST only (`405 METHOD_NOT_ALLOWED`); 100,000-byte body cap; attaches internal auth headers when a session exists; `502 UPSTREAM_UNAVAILABLE`.
- `/api/ai/chat` — POST proxy to `/api/v1/ai/chat`; 120,000-byte body cap; forwards client IP and request id; `502 UPSTREAM_UNAVAILABLE`.
- `/api/notes`, `/api/notes/options`, `/api/notes/[id]`, `/api/notes/[id]/file` — authenticated notes proxies (session required; forwards the user's role to the Notes API).
- `/api/admin/notes`, `/api/admin/notes/[id]`, `/api/admin/notes/[id]/file` — admin-only notes management proxies (role check before forwarding binary PDF/meta requests).

## Environment (`api/`)

`api/src/config/env.ts` validates:

| Variable | Required | Default | Notes |
| --- | --- | --- | --- |
| `NODE_ENV` | No | `development` | `development` \| `test` \| `production` |
| `PORT` | No | `5000` | 1–65535 |
| `CLIENT_ORIGIN` | No | `http://localhost:3000` | Comma-separated http(s) origins |
| `LOG_LEVEL` | No | `info` | `debug` \| `info` \| `warn` \| `error` \| `silent` |
| `MONGODB_URI` | For DB routes | — | Optional at boot; health endpoints work without it |
| `DB_NAME` | No | `shunno` | Database name |
| `API_INTERNAL_TOKEN` | For protected routes | — | Minimum 32 chars; must match `web/.env`; empty treated as unset |
| `GEMINI_API_KEY` | For AI | — | Minimum 10 chars; empty treated as unset |
| `GEMINI_AI_MODEL` | No | `gemini-3.5-flash-lite` | Primary Gemini model |
| `GEMINI_AI_FALLBACK_MODEL` | No | `gemini-3.6-flash` | Fallback Gemini model |
| `SUPABASE_URL` | For Notes storage | — | Supabase project URL |
| `SUPABASE_PUBLISHABLE_KEY` | No | — | Optional publishable key (validated if set) |
| `SUPABASE_SECRET_KEY` | For Notes storage | — | Server-only secret key; never expose |
| `SUPABASE_BUCKET_NAME` | For Notes storage | — | Storage bucket for PDF notes |

`web/.env.example` additionally documents `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_API_URL`, `API_URL`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `MONGODB_URI`, `DB_NAME`, `API_INTERNAL_TOKEN`, `IMGBB_API_KEY`.

## Index creation

Run `npm run indexes` in `api/` with `MONGODB_URI`/`DB_NAME` configured. `api/src/config/indexes.ts` creates indexes for `classes`, `subjects`, `chapters`, `questions` (including sparse unique `dedupeKey`), `profiles`, `exam_sessions`, `notifications` and `notes` (see `docs/database-design.md`). Audit duplicate codes/keys before running unique indexes on populated data.

## Known limitations and pending work

- Public academic, practice, public instant-exam and AI endpoints are intentionally unauthenticated. Protected admin/student APIs require the internal BFF boundary; there is no separate end-user API token.
- Only SHUNNO AI has an in-memory per-IP rate limit; anonymous exam creation/submission and BFF endpoints have no additional rate limiting yet.
- Instant `exam_sessions` have no TTL/cleanup job yet.
- Admin-authored/scheduled exams, question versioning/review workflows, audit logs and account lifecycle endpoints are not implemented. Notes/PDF endpoints are implemented; only the auxiliary workspace pages that still render seeded snapshots remain pending.
- Unit tests use fake collections; runtime smoke coverage was run against local MongoDB/MongoDB-backed dev servers on 2026-12-25. CI/staging verification is pending.
- Live ImgBB upload success could not be verified in the current environment (provider returned HTTP 400 code 103 forbidden); validation/auth/error handling were verified.
