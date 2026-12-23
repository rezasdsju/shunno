# SHUNNO — API Documentation

**Status:** Implemented in `api/` (Express.js + TypeScript + MongoDB). The API provides public read academic endpoints, public server-scored instant exam endpoints, liveness/readiness endpoints, and role-protected dashboard workspace endpoints under `/api/v1`. Request IDs, validation, and a consistent error envelope apply across the API.

## Base URL

- Local development: `http://localhost:5000`
- Base URL is configurable with `PORT`; allowed browser origins are configured with `CLIENT_ORIGIN` (comma-separated list, default `http://localhost:3000`).

## Conventions

### Request ID

Every response includes `X-Request-Id`. A client-provided `X-Request-Id` is echoed only when it is 1–128 characters matching `[A-Za-z0-9._:-]`; otherwise the API generates a UUID. Error responses include the same value in `error.requestId`.

### Success envelopes

- List endpoints return `{ "data": [...], "meta": { ... } }`.
- Detail and session endpoints return `{ "data": { ... } }`.
- Health endpoints return `{ "data": { ... } }`.
- `GET /` retains the compatibility shape `{ "message": "SHUNNO API is running" }`.

`meta` for paginated lists:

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

Common status/code pairs:

| Status | Code | Meaning |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Invalid query/path/body input, unknown query/body field, or duplicate/out-of-scope answer |
| 400 | `INSUFFICIENT_QUESTIONS` | Requested instant-exam question count exceeds available published answerable questions; `details` has `{ available, requested }` |
| 400 | `BAD_REQUEST` | Malformed JSON body or other body-parser client error |
| 401 | `UNAUTHORIZED` | Missing/invalid internal bearer token or missing/invalid user context headers |
| 403 | `FORBIDDEN` | Authenticated internal user role does not match the dashboard route |
| 404 | `NOT_FOUND` | Unknown route or resource not found |
| 410 | `EXAM_EXPIRED` | Instant exam submission attempted after `expiresAt` plus the 30-second grace window |
| 413 | `PAYLOAD_TOO_LARGE` | JSON body exceeds the route body limit (100kb default, 512kb on dashboard paths) |
| 500 | `INTERNAL_SERVER_ERROR` | Unexpected server failure (details are not exposed) |
| 503 | `DATABASE_NOT_CONFIGURED` | `MONGODB_URI` is not configured for a database-dependent route |
| 503 | `AUTH_NOT_CONFIGURED` | `API_INTERNAL_TOKEN` is not configured on the API |
| 503 | `SERVICE_UNAVAILABLE` | Readiness check timed out or database ping failed |

### Security and transport behavior

- Helmet security headers are applied; `X-Powered-By` is disabled.
- CORS credentials are enabled only for origins in `CLIENT_ORIGIN`; unknown origins receive no `Access-Control-Allow-Origin` header. Allowed request headers include `Content-Type`, `Authorization`, `X-Request-Id`, and `Idempotency-Key`; `X-Request-Id` is exposed. The web BFF sends `X-User-Id`, `X-User-Role`, and `X-User-Email` server-to-server (CORS does not block server-side calls).
- JSON request bodies are limited to `100kb` by default and `512kb` only on the exact `/api/v1/admin/dashboard` and `/api/v1/student/dashboard` paths. The web BFF additionally caps forwarded bodies at 600,000 bytes.
- Request logs are structured JSON and controlled by `LOG_LEVEL` (`debug`, `info`, `warn`, `error`, `silent`).

### Internal dashboard authentication

The two dashboard routes are server-to-server endpoints behind the web BFF. They require:

```http
Authorization: Bearer <API_INTERNAL_TOKEN>
X-User-Id: <better-auth-user-id>
X-User-Role: admin | student
X-User-Email: <optional email>
```

- The bearer token is compared in constant time to the configured `API_INTERNAL_TOKEN` (minimum 32 characters). If the API has no token configured, it responds `503 AUTH_NOT_CONFIGURED`.
- `X-User-Id` must be non-empty and at most 128 characters; `X-User-Role` must be `admin` or `student`; otherwise `401 UNAUTHORIZED`.
- Each dashboard route enforces its matching role (`403 FORBIDDEN` on mismatch). Never expose `API_INTERNAL_TOKEN` to browsers or public clients.

## Public endpoints

### `GET /`

API status message; requires no database.

```json
{ "message": "SHUNNO API is running" }
```

### `GET /health`

Liveness check; does not require MongoDB.

```json
{
  "data": {
    "status": "ok",
    "service": "shunno-api",
    "timestamp": "2026-12-23T00:00:00.000Z"
  }
}
```

### `GET /health/ready`

Checks that MongoDB is configured and answers a `ping` within 2.5 seconds.

- Ready: `200` with `data: { status: "ready", service: "shunno-api", checks: { database: "up" }, timestamp }`
- Not configured: `503` with `error.code = "DATABASE_NOT_CONFIGURED"`
- Ping failure/timeout: `503` with `error.code = "SERVICE_UNAVAILABLE"`

### `GET /api/v1/classes`

Returns active classes sorted by name, then id.

Query parameters:

| Param | Type | Notes |
| --- | --- | --- |
| `page`, `limit` | integer | Pagination as above |
| `level` | `primary` \| `secondary` \| `higher_secondary` | Optional |
| `q` | string (max 100) | Case-insensitive search over `name` and `code` |

Public item shape: `{ id, name, code, level }`.

### `GET /api/v1/subjects`

Returns active subjects sorted by name, then id.

Query parameters: `page`, `limit`, `classId` (24-char ObjectId hex), and `q` (max 100; searches `name` and `code`).

Public item shape: `{ id, name, code, classId, className, classCode }`.

### `GET /api/v1/chapters`

Returns active chapters sorted by name, then id.

Query parameters: `page`, `limit`, `classId`, `subjectId` (24-char ObjectId hex), and `q` (max 100; searches `name` and `code`).

Public item shape: `{ id, name, code, classId, className, classCode, subjectId, subjectName, subjectCode }`.

### `GET /api/v1/questions`

Returns public questions with status `active` or `published`, sorted by `question`, then id. Draft, review, inactive, and archived questions are never returned.

Query parameters:

| Param | Type | Notes |
| --- | --- | --- |
| `page`, `limit` | integer | Pagination as above |
| `classId`, `subjectId`, `chapterId` | 24-char ObjectId hex | Optional filters |
| `type` | `mcq` \| `single_choice` \| `multiple_choice` \| `true_false` | Optional |
| `difficulty` | `easy` \| `medium` \| `hard` | Optional |
| `q` | string (max 100) | Case-insensitive, regex-escaped search over `question` |

Public item shape (allowlist DTO):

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

`correctAnswer` and `explanation` are excluded by both the MongoDB query projection and the DTO mapper, so they cannot leak in public payloads. `status` and internal fields are also omitted.

### `GET /api/v1/questions/:id`

Returns one public question by 24-char ObjectId hex.

- `200`: `{ "data": PublicQuestion }`
- `400`: `VALIDATION_ERROR` for malformed id
- `404`: `NOT_FOUND` when the question is missing or not in `active`/`published` status

## Instant examination endpoints

Instant exams are public and server-authoritative. Only published (`active`/`published`) questions that have at least one resolvable correct option index are eligible. Question order is shuffled when a session is created. Active sessions snapshot public question DTOs (no answer key); scored review details are returned only once submitted.

### `GET /api/v1/exams/instant/options`

Returns available subjects and chapters sorted by name, each with a count of published, answerable questions.

```json
{
  "data": {
    "subjects": [
      { "id": "65f...", "name": "Physics", "questionCount": 5 }
    ],
    "chapters": [
      {
        "id": "65f...",
        "name": "Motion",
        "subjectId": "65f...",
        "subjectName": "Physics",
        "questionCount": 5
      }
    ]
  }
}
```

### `POST /api/v1/exams/instant`

Creates a timed exam session.

Request body (strict):

```json
{
  "scope": { "type": "subject", "subjectId": "65f..." },
  "questionCount": 5,
  "durationMinutes": 10
}
```

- `scope` is either `{ "type": "subject", "subjectId": "<ObjectId>" }` or `{ "type": "chapters", "chapterIds": ["<ObjectId>", "..."] }` (1–50 chapter ids; duplicates are removed).
- `questionCount` is an integer from `1` to `50`.
- `durationMinutes` is optional, integer `1`–`300`; when omitted it defaults to `questionCount` (one minute per question).
- Responses:
  - `201`: `{ "data": InstantExamSession }` with `status: "active"`.
  - `400 VALIDATION_ERROR` for invalid input/unknown fields.
  - `400 INSUFFICIENT_QUESTIONS` when fewer than `questionCount` answerable questions match the scope (`details: { available, requested }`).

Session view (active):

```json
{
  "id": "65f...",
  "status": "active",
  "durationMinutes": 10,
  "durationSeconds": 600,
  "startedAt": "2026-12-23T00:00:00.000Z",
  "expiresAt": "2026-12-23T00:10:00.000Z",
  "serverTime": "2026-12-23T00:00:00.000Z",
  "questions": [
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
  ]
}
```

Active session questions use the public question DTO and never include `correctAnswer`, `explanation`, or `answerKey`. The internal answer key stays in `exam_sessions.answerKey` server-side only.

### `GET /api/v1/exams/instant/:id`

Returns a session by 24-char ObjectId hex.

- `200`: `{ "data": InstantExamSession }` (`status: "active"` while in progress, or `status: "submitted"` with `result` after submission).
- `400 VALIDATION_ERROR` for malformed id.
- `404 NOT_FOUND` when the session does not exist.

### `POST /api/v1/exams/instant/:id/submit`

Submits answers and scores them on the server.

Request body (strict):

```json
{
  "answers": [
    { "questionId": "65f...", "selectedIndexes": [1] }
  ]
}
```

- `answers` may contain up to 50 entries; each `questionId` must belong to the session and appear at most once; `selectedIndexes` are integers `0`–`50` with at most 20 entries (deduplicated/sorted server-side) and must be within that question's option range. Invalid/duplicate/out-of-range entries return `400 VALIDATION_ERROR`.
- Unanswered questions simply score zero; omit them from `answers`.
- Scoring is exact-set per question: selected indexes must match the stored correct indexes exactly (order-independent after sorting); correct questions earn their `marks`, otherwise `0`.
- `percent` = `score / totalMarks * 100` rounded to 2 decimal places (0 when total marks is 0). `timeSpentSeconds` is the elapsed time clamped to `[0, durationSeconds]`.
- Submission is idempotent: repeating submit for an already submitted session returns the stored result without recomputing (`200`), even with a different/empty body payload that still passes validation.
- If the current time is more than `expiresAt + 30 seconds`, returns `410 EXAM_EXPIRED` and does not modify the session.
- Returns `200` with `{ "data": InstantExamSession }`, `status: "submitted"`, and `result`:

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

The submitted `result.answers` array includes review fields (`correctIndexes`, `correct`, `marksAwarded`, optional `explanation`) and a per-question entry for every session question (with empty `selectedIndexes` when unanswered). These keys appear only after submission.

## Protected dashboard endpoints

All routes below require the internal auth headers described above and respond with `401`/`403`/`503 AUTH_NOT_CONFIGURED` on auth failures.

### `GET /api/v1/admin/dashboard`

Admin role only. Returns the admin workspace snapshot for `X-User-Id`:

```json
{
  "data": {
    "state": null,
    "updatedAt": null
  }
}
```

When saved, `state` is the stored workspace object and `updatedAt` is an ISO timestamp.

### `PUT /api/v1/admin/dashboard`

Admin role only. Body must be `{ "state": <admin workspace object> }` (strict envelope; unknown top-level fields rejected). The admin state must contain only the allowed workspace keys (`version` optional, `questions`, `academicNodes`, `exams`, `attempts`, `submissions`, `students`, `materials`, `reports`, `announcements`, `team`, `auditLogs`, `settings`, `activities`, `alerts`, `registrations`, `participation`, `engagement`, `difficultyMix`) with the expected array/record types. Saves/upserts per user and returns `200`:

```json
{ "data": { "updatedAt": "2026-12-23T00:00:00.000Z" } }
```

Body limit on this exact path is `512kb`.

### `GET /api/v1/student/dashboard`

Student role only. Returns `{ "data": { "state": <student workspace object> | null, "updatedAt": string | null } }` for `X-User-Id`.

### `PUT /api/v1/student/dashboard`

Student role only. Body must be `{ "state": <student workspace object> }`. The student state schema allows `profile` (record) and arrays for `courses`, `questions`, `materials`, `tests`, `exams`, `results`, `attempts`, `notifications`, `activities`, `performance`, `bookmarkedQuestionIds`, `bookmarkedMaterialIds`, and `registeredExamIds`, with no unknown keys. Returns `{ "data": { "updatedAt": string } }`; body limit on this exact path is `512kb`.

## Environment

`api/src/config/env.ts` validates:

| Variable | Required | Default | Notes |
| --- | --- | --- | --- |
| `NODE_ENV` | No | `development` | `development` \| `test` \| `production` |
| `PORT` | No | `5000` | 1–65535 |
| `CLIENT_ORIGIN` | No | `http://localhost:3000` | Comma-separated valid http(s) origins |
| `LOG_LEVEL` | No | `info` | `debug` \| `info` \| `warn` \| `error` \| `silent` |
| `MONGODB_URI` | For database routes | — | Leave unset to run `/` and `/health` without DB |
| `DB_NAME` | No | `shunno` | Database name |
| `API_INTERNAL_TOKEN` | For dashboard routes | — | Minimum 32 characters; must match `web/.env`; empty is treated as unset |

## Index creation

Run `npm run indexes` in `api/` with `MONGODB_URI` and `DB_NAME` configured. The script currently creates only the academic indexes listed in [database-design.md](database-design.md); dashboard and exam-session collections rely on their `_id` keys and do not yet have custom/TTL indexes. Audit existing data for duplicate values before applying unique indexes to a populated database.

## Known limitations and pending work

- Public endpoints remain unauthenticated by design; only dashboard routes use internal token + role auth. There is no end-user API authentication, rate limiting, or audit logging.
- There are no write/admin domain endpoints for question authoring, admin exam management, materials, students, announcements, or settings; dashboards persist a workspace snapshot only.
- Instant `exam_sessions` have no TTL/cleanup job yet and are not tied to a user account.
- Database-backed endpoints are covered by unit tests with fake collections and were smoke-tested against a locally configured MongoDB on 2026-12-23; CI and staging verification are pending.
- The web app calls public question/exam endpoints through `web/src/lib/api/client.ts` and dashboard APIs only through the BFF `/api/backend/*`.
