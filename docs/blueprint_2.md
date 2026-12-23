# SHUNNO --- Product Requirements & Technical Blueprint

**Document type:** Master Product Requirements Document (PRD) and
implementation blueprint\
**Product:** SHUNNO --- Study Hub for Understanding, Navigating &
Nailing Objectives\
**Status:** Proposed target-state specification\
**Version:** 1.0\
**Date:** 22 December 2026\
**Primary market:** Bangladesh, with architecture designed for future
regional expansion

------------------------------------------------------------------------

## 1. Executive Summary

SHUNNO is a full-stack, bilingual (Bangla and English) learning,
question-bank, examination, and preparation platform. It serves school
and college students, university-admission candidates, BCS and other
government-job candidates, bank-job candidates, and people preparing for
professional or competitive examinations.

The product should combine the strengths of established exam-preparation
experiences---large structured question banks, topic-wise practice,
timed model tests, live competitions, explanations, progress tracking,
and community learning---while building a trustworthy, measurable,
accessible, and scalable platform of its own.

The product is not merely a collection of MCQ pages. Its core promise
is:

> Help each learner understand what to study, practise effectively,
> measure progress honestly, and prepare confidently for a specific
> examination goal.

SHUNNO should be built incrementally. The target vision in this document
is intentionally broad, but features are classified by priority and
release phase so the team can ship a reliable product before attempting
every advanced capability.

### 1.1 Product principles

1.  **Learning outcomes before feature count.** Every major feature
    should improve learning, preparation, assessment, or learner
    confidence.
2.  **Trustworthy assessment.** Scoring, answer keys, explanations,
    rankings, and statistics must be auditable and clearly defined.
3.  **Bangladesh-first, bilingual by design.** Bangla and English are
    first-class languages throughout the experience.
4.  **Mobile-first and low-bandwidth aware.** The experience must work
    well on common mobile devices and variable network conditions.
5.  **Fast by default.** Performance, accessibility, and SEO are product
    requirements, not final-stage polish.
6.  **Secure by design.** Authentication, authorization, privacy, exam
    integrity, and operational controls must be designed into each
    domain.
7.  **Incremental architecture.** Build modularly, avoid premature
    microservices, and extract services only when operational evidence
    justifies it.
8.  **Transparent AI.** AI assists learning; it does not silently invent
    official answers, rankings, or exam outcomes.
9.  **No dark patterns.** Monetization and engagement mechanics must not
    mislead, shame, or exploit learners.
10. **Evidence-based product decisions.** Instrument features and use
    real learner behaviour and outcomes to prioritize improvements.

### 1.2 Success definition

SHUNNO is successful when learners can reliably:

-   Find a relevant exam and understand its format.
-   Study a syllabus in a structured way.
-   Practise questions by subject, chapter, topic, difficulty, and exam.
-   Take realistic timed tests.
-   Understand why an answer is correct or incorrect.
-   See progress and identify weak areas.
-   Compare performance using fair, contextual statistics.
-   Participate in scheduled live tests without unfair ranking
    manipulation.
-   Access the platform in Bangla or English on mobile and desktop.
-   Trust that their account, personal information, and results are
    handled responsibly.

------------------------------------------------------------------------

## 2. Current Project Baseline

This section records the state described in the supplied project notes.
It is a baseline, not a claim that every deployed feature has been
independently tested.

### 2.1 Existing technology and structure

The project currently has separate `api/` and `web/` packages.

**Web foundation** - Next.js App Router, TypeScript, Tailwind CSS, and
shadcn/ui. - Better Auth configured for email/password and Google
OAuth. - MongoDB connection and auth adapter configured. -
Bangla/English message files and language provider. - Light/dark theme
support, with dark theme as the default. - Public home page and
responsive site navigation. - Admin console preview at `/admin`. -
Student dashboard at `/dashboard/student`. - Public examinations page at
`/examinations`, including an Instant Exam flow using local seed data. -
Admin and student preview workflows currently use seed/mock data and
browser localStorage in the described implementation.

**API foundation** - Express.js and TypeScript in `api/`. - MongoDB
connection helper. - Academic retrieval modules for classes, subjects,
chapters, and questions. - Root health-style endpoint. - API test,
typecheck, and build scripts.

**Documented limitations and pending work** - End-to-end API runtime
verification and frontend-to-API integration remain pending. - Academic
CRUD, validation, indexes, seed strategy, and migrations are
incomplete. - The admin and student experiences are primarily frontend
previews backed by mock data/localStorage. - Full backend authorization
for admin/student routes is pending. - Exam publishing, persisted
attempts, official scoring, and real ranking are pending. - Public
Question Bank, Study Materials, and Practice pages and their backend
integrations are pending. - Password reset, email verification,
profile/account management, and API-side authentication are pending. -
pnpm workspace setup is not initialized. - A documented TypeScript
import-extension issue exists in `subject.routes.ts` and should be
verified/fixed.

### 2.2 Baseline rule

Before expanding the product, create a verified implementation
inventory. For every feature, record: `implemented`,
`partially implemented`, `mock-only`, `not implemented`, or
`verified in production`. Do not treat a route or UI screen as a
completed production capability until its API, authorization,
persistence, validation, error handling, tests, and monitoring are
complete.

------------------------------------------------------------------------

## 3. Product Scope and Audiences

### 3.1 Primary learner segments

  -----------------------------------------------------------------------
  Segment                 Main goals              Typical needs
  ----------------------- ----------------------- -----------------------
  SSC/HSC learners        Understand school       Syllabus, chapter
                          subjects and prepare    practice, model tests,
                          for board exams         explanations

  University admission    Prepare for unit- and   Previous questions,
  candidates              institution-specific    timed mocks, topic
                          tests                   analytics

  BCS candidates          Prepare across a broad  Subject plans, large
                          and long syllabus       question bank,
                                                  revision, mock exams

  Government-job          Prepare for             Exam-specific practice,
  candidates              role-specific           notices, timed tests
                          recruitment tests       

  Bank-job candidates     Prepare for             Sectional tests, speed
                          quantitative, verbal,   and accuracy analysis
                          analytical, and general 
                          topics                  

  Other competitive       Prepare for             Configurable exam
  candidates              professional or         tracks and question
                          specialized assessments collections
  -----------------------------------------------------------------------

### 3.2 Other users

-   **Administrators:** manage platform configuration, users, roles,
    content, exams, reports, and operations.
-   **Academic content managers:** curate syllabus structures,
    questions, explanations, and answer keys.
-   **Moderators:** review reports, comments, and community content.
-   **Teachers/mentors (future):** create learning plans, collections,
    and learner groups.
-   **Organizations (future):** manage cohorts, institutional tests, and
    reports.
-   **Support staff:** investigate account, payment, and exam-session
    issues with limited permissions.

### 3.3 In-scope product areas

1.  Public website and discovery.
2.  Authentication and account management.
3.  Academic catalogue and syllabus.
4.  Question bank and question practice.
5.  Practice tests and revision.
6.  Exam catalogue and online examinations.
7.  Live and scheduled competitions.
8.  Student dashboard and learning analytics.
9.  Results, ranking, and statistics.
10. Study materials and PDF library.
11. AI learning assistant.
12. Notifications and announcements.
13. Community and moderation (phased).
14. Administration and content operations.
15. Subscription, payment, and entitlements (phased).
16. Platform operations, analytics, security, and support.

### 3.4 Out of scope for the initial MVP

-   Native iOS/Android applications; build a responsive web/PWA
    experience first.
-   Unsupervised AI-generated official answer keys.
-   High-stakes remote proctoring with invasive surveillance.
-   Microservices before there is a demonstrated scaling or
    team-ownership need.
-   A public social network with unrestricted messaging.
-   Cryptocurrency, speculative rewards, or gambling-like mechanics.
-   Automated claims that a learner will pass or obtain a job.

------------------------------------------------------------------------

## 4. Product Information Architecture

### 4.1 Public navigation

Recommended desktop navigation:

-   Home
-   Exams
-   Question Bank
-   Practice
-   Study Materials
-   Live Tests
-   Rankings
-   Pricing (only when paid plans exist)
-   About
-   Help
-   Language switch
-   Theme switch
-   Login / Register or account menu

On small screens, use a compact menu and a clear primary action. Avoid
overcrowding the header.

### 4.2 Authenticated learner navigation

-   Overview
-   My Learning
-   Exam Preparation
-   Question Bank
-   Practice
-   Exams
-   Live Tests
-   Study Materials
-   Results & Performance
-   Saved Questions
-   Notifications
-   Profile & Settings

### 4.3 Admin navigation

-   Overview
-   Academic Structure
-   Questions
-   Exams
-   Live Events
-   Study Materials
-   Users & Students
-   Roles & Permissions
-   Results & Attempts
-   Rankings & Integrity
-   Reports & Moderation
-   Announcements
-   Analytics
-   Billing & Plans (when enabled)
-   Audit Logs
-   System Settings
-   Operations / Health

Navigation must be permission-aware. Hiding a link is not authorization;
every protected API action must independently enforce permissions.

------------------------------------------------------------------------

## 5. Detailed Functional Requirements

Priority labels: - **P0 --- Foundation:** required for a safe, usable
first production release. - **P1 --- Core growth:** high-value
capabilities after the foundation is stable. - **P2 --- Advanced:**
differentiating capabilities for later releases. - **P3 ---
Optional/future:** only build when validated by user demand and
operational readiness.

### 5.1 Public home page

**Purpose:** explain SHUNNO quickly and route visitors to relevant
preparation journeys.

Requirements: - P0: responsive hero with concise value proposition and
primary calls to action. - P0: entry points for SSC/HSC, admission, BCS,
government jobs, bank jobs, and other tracks. - P0: featured exams and
popular practice categories backed by real data when available. - P0:
clear explanation of how question practice and exams work. - P1: learner
success stories only when genuine, permissioned, and verifiable. - P1:
platform statistics with definitions and update timestamps; never
fabricate user or question counts. - P1: recent articles, preparation
guides, and announcements. - P2: personalized discovery for signed-in
users. - P2: seasonal campaign pages for major admission and recruitment
cycles.

Acceptance criteria: - The main purpose and next action are
understandable without scrolling. - All displayed counts and claims come
from verified data. - Page has unique metadata, canonical URL, semantic
headings, and optimized images. - Core content remains useful when
animation is disabled or JavaScript is delayed.

### 5.2 Authentication and account lifecycle

**P0 requirements** - Email/password registration and login. - Google
sign-in. - Server-side session validation. - Secure sign-out and session
revocation. - Duplicate-account and invalid-credential handling that
does not leak sensitive account existence information unnecessarily. -
Password hashing and secure session-cookie configuration through the
chosen auth framework. - Server-side role and permission checks. - Basic
profile: display name and profile picture. - Account settings and
active-session visibility where supported. - Rate limits for
authentication endpoints.

**P1 requirements** - Email verification. - Password reset with
short-lived, single-use tokens. - Change email with re-verification. -
Account export and account deletion request workflow. - Login/security
notifications. - Optional multi-factor authentication.

**P2 requirements** - Passkeys/WebAuthn. - Organization-managed accounts
and cohort invitations.

Rules: - Never store plaintext passwords or secrets. - Do not put auth
tokens in localStorage. - OAuth secrets and auth secrets must be
server-only environment variables. - Production callback URLs must be
exact and HTTPS. - Account deletion must define retention exceptions for
financial, fraud, and legal records.

### 5.3 Roles and permissions

Initial roles: - `student` - `content_editor` - `exam_manager` -
`moderator` - `support_agent` - `admin` - `super_admin`

Use permission-based authorization rather than relying only on role
names.

Example permissions: - `question.read`, `question.create`,
`question.update`, `question.publish`, `question.archive` - `exam.read`,
`exam.create`, `exam.update`, `exam.publish`, `exam.cancel` -
`attempt.read_own`, `attempt.read_all`, `attempt.review` - `user.read`,
`user.suspend`, `user.restore` - `report.review`,
`announcement.publish` - `settings.read`, `settings.update`,
`audit.read`

Requirements: - P0: deny by default. - P0: authorize every server-side
operation. - P0: prevent users from granting themselves roles. - P0: log
sensitive administrative actions. - P1: scoped permissions by content
domain or organization. - P1: optional two-person approval for
high-impact actions such as mass result changes.

### 5.4 Academic catalogue and syllabus

Hierarchy should support configurable structures rather than hard-code
only one school system.

Suggested entities: - Education system / curriculum - Exam track - Class
/ level - Group / stream - Subject - Paper - Chapter - Topic - Learning
outcome - Syllabus version

Requirements: - P0: create, edit, publish, archive, and reorder academic
nodes. - P0: support Bangla and English names, slugs, descriptions, and
aliases. - P0: define parent-child relationships and prevent invalid
cycles. - P0: support active/inactive and draft/published states. - P1:
associate questions, materials, and exams with multiple relevant
syllabus nodes. - P1: track syllabus versions and effective dates. - P2:
map equivalent topics across curricula or exam tracks. - P2: allow
learner-specific syllabus completion plans.

Data rules: - Stable IDs must not depend on display names. - Slugs must
be unique within a defined scope. - Deleting a node with dependent
content should normally be blocked or converted to archive. - Historical
attempts must preserve the content/version context used at attempt time.

### 5.5 Question bank

This is a core domain and should be designed carefully.

#### Question types

Confirmed initial types: - Single Choice - Multiple Choice - True/False

Possible later types: - Short answer - Numeric answer with tolerance -
Matching - Ordering - Fill in the blank - Passage/case-based groups -
Image- or diagram-based questions

Do not implement a question type until its authoring, rendering,
validation, scoring, accessibility, and review behaviour are specified.

#### Question fields

Recommended model: - ID and stable public identifier - Question type -
Prompt in Bangla and/or English - Options with stable option IDs and
localized text - Correct answer(s), stored privately - Explanation in
both languages where available - Subject, chapter, topic, and syllabus
references - Exam track and source exam references - Difficulty label
and optional calibrated difficulty - Tags and learning outcomes - Marks
and negative marks where applicable - Estimated time - Source/provenance
and copyright/permission status - Author, reviewer, and approval
history - Draft/pending review/published/archived status - Version
number and timestamps - Media references and alt text - Report count and
quality status

#### Learner capabilities

**P0** - Browse and search published questions. - Filter by exam track,
class, subject, chapter, topic, type, and difficulty. - Practise one
question at a time. - Submit an answer and receive feedback according to
the selected practice mode. - View explanation when permitted. -
Save/bookmark a question. - Report an issue. - Navigate next/previous
question. - See answered/unanswered state in a session.

**P1** - Topic-wise and mixed practice. - Incorrect-only practice. -
Unattempted-only practice. - Saved-question practice. - Custom question
sets. - Timed practice. - Confidence marking and self-assessment. -
Spaced-repetition queue. - Question history and personal notes.

**P2** - Adaptive question selection. - Mastery estimation by topic. -
Similar-question recommendations. - Shared teacher/mentor collections.

#### Question quality workflow

1.  Draft created.
2.  Automated validation.
3.  Editorial review.
4.  Subject-matter review for high-impact content.
5.  Approval and publication.
6.  Learner feedback monitoring.
7.  Correction/versioning or archival.

Requirements: - A question cannot be published without a valid answer
configuration. - Multiple-choice questions must define whether one or
several options are correct. - Explanations must not reveal private
answer data through an unprotected API. - Corrections must preserve a
version history. - Content provenance and reuse rights must be
recorded. - Imported questions must be deduplicated and reviewed before
publication. - A reported question enters a review queue based on
severity and report volume.

### 5.6 Question search and discovery

Requirements: - Search Bangla and English text. - Normalize common
Unicode and punctuation variations without changing displayed text. -
Support typo-tolerant search where feasible. - Filter and sort with
shareable query parameters. - Display result count and active filters. -
Provide empty, loading, and error states. - Avoid exposing unpublished
or restricted content through search indexes. - Add synonyms and aliases
for common exam names and topic names. - P2: semantic search, with
conventional filters remaining available.

### 5.7 Practice experience

Practice is for learning and repetition, distinct from formal exams.

Modes: - Topic practice - Subject practice - Mixed practice - Quick
practice - Incorrect answers - Saved questions - Custom practice set -
Daily challenge - Revision queue

Requirements: - P0: configurable number of questions and immediate or
end-of-session feedback. - P0: clear progress indicator and exit
confirmation when progress may be lost. - P0: record practice activity
and score where the user is signed in. - P0: allow guest practice only
if product policy permits; clearly explain persistence limitations. -
P1: session summary with accuracy, time, and topic breakdown. - P1:
retry incorrect questions. - P1: personal notes and confidence rating. -
P1: daily and weekly learning goals. - P2: adaptive practice based on
recent performance. - P2: spaced repetition with explainable scheduling.

Practice scoring must be clearly separated from official exam scoring
and public rankings.

### 5.8 Exam catalogue

Exam categories may include: - SSC and HSC - University admission -
Medical and engineering admission where appropriate - BCS - Government
recruitment - Bank recruitment - Teacher recruitment - Other
professional or competitive exams

Exam record requirements: - Name and localized descriptions - Category
and exam track - Eligibility/context notes where applicable - Syllabus
references - Sections and question distribution - Duration - Total
marks - Negative marking policy - Start/end availability - Attempt
limits - Publication status - Instructions and policy version - Result
visibility policy - Creator/reviewer history

Learner requirements: - Browse, search, and filter exams. - View exam
details, syllabus coverage, format, duration, and rules. - See
availability and registration state. - Register or start when allowed. -
Review past attempts and published results. - Save an exam for later.

### 5.9 Online examination engine

This is a high-integrity domain. The server must be authoritative for
exam configuration, attempt state, timing, and final scoring.

**P0** - Create draft exam with sections and question selection rules. -
Validate exam configuration before publishing. - Publish/unpublish
according to permission. - Start an attempt only when eligibility and
availability rules pass. - Create a server-side attempt record. -
Deliver a stable question set for the attempt. - Persist answers safely
and idempotently. - Track server-side start and deadline timestamps. -
Support navigation and answer review before final submission. - Autosave
answers with visible save state. - Submit manually or finalize at
deadline. - Calculate result on the server. - Prevent duplicate
finalization. - Show result only according to the exam's result
policy. - Keep an immutable record of the exam configuration and scoring
policy used.

**P1** - Section timing and section navigation rules. - Randomized
question and option order where appropriate. - Negative marking and
partial-credit rules. - Graceful reconnect and recovery after refresh. -
Review/objection window. - Result publication scheduling. -
Question-level and topic-level result analysis.

**P2** - Large scheduled examinations with queueing and capacity
controls. - Institution-specific exam sessions. - Advanced anomaly
signals for manual review.

#### Exam state machine

Suggested attempt states: - `created` - `in_progress` - `submitted` -
`auto_submitted` - `scored` - `under_review` - `result_published` -
`voided`

Allowed transitions must be explicit and enforced server-side. A client
must never be able to set its own score, deadline, or final state.

#### Timing and reliability rules

-   Server time is authoritative.
-   Client countdown is a display aid only.
-   Deadline checks occur on the server.
-   Autosave requests use attempt ID, question ID, answer version, and
    idempotency protection.
-   Temporary network loss must not silently discard a confirmed saved
    answer.
-   The interface should show last successful save time or equivalent
    status.
-   Define what happens if the server is unavailable near the deadline.
-   Do not promise uninterrupted operation without tested infrastructure
    and a published incident policy.

#### Scoring

Scoring policy must be versioned and visible before an attempt.

For each question, define: - Full marks - Partial marks, if supported -
Negative marks, if supported - Treatment of unanswered questions -
Treatment of invalidated questions - Rounding rules

The scoring service must be deterministic, testable, and independent of
client-submitted totals.

### 5.10 Instant Exam

The current project notes describe a client-side Instant Exam flow using
local seed data. The target production version should use server-managed
exam generation and attempt persistence.

Requirements: - Learner chooses exam track, subjects/topics, question
count, duration, and difficulty where available. - System explains the
selection rules and any limitations. - Server selects eligible published
questions. - Selection avoids accidental duplicates and respects
question eligibility. - Generated exam configuration is snapshotted. -
Attempt uses the same secure exam engine as scheduled exams. - Results
are stored and included in personal analytics. - Generated exams are
labelled as practice/mock exams, not official exams.

### 5.11 Live tests and competitions

Live tests can be a strong engagement feature but must be reliable and
fair.

**P1** - Event listing with start time, registration status, capacity,
rules, and prize/recognition details if any. - Scheduled start and
end. - Server-controlled eligibility and attempt window. - Countdown and
event status. - Real-time or near-real-time participant status where
feasible. - Final leaderboard only after scoring and integrity checks. -
Clear tie-break policy. - Event result and participant review.

**P2** - Live leaderboard with carefully defined provisional status. -
WebSocket/SSE updates where justified. - Team or cohort competitions. -
Seasonal tournaments.

Fairness rules: - Do not display a provisional rank as final. - Define
tie-breakers before the event. - Define late join, disconnect, pause,
and cancellation rules. - Monitor suspicious activity without treating
an automated signal as proof. - Provide a correction/appeal process. -
Avoid cash or gambling-like mechanics unless legal, policy, and
operational review explicitly approves them.

### 5.12 Results and answer review

Requirements: - Show score, maximum score, accuracy,
attempted/unanswered counts, and time. - Show section and topic
breakdown where supported. - Explain the scoring method. - Show correct
answer and explanation only when the exam's disclosure policy permits. -
Allow review of the learner's submitted answer. - Provide a way to
report a disputed question or result. - Preserve result versions and
correction history. - Clearly label pending, provisional, under-review,
and final results.

### 5.13 Ranking and statistics

Rankings must be meaningful, fair, and resistant to manipulation.

Possible leaderboards: - Event leaderboard - Exam-specific leaderboard -
Weekly/monthly challenge leaderboard - Cohort or institution
leaderboard - Personal percentile comparison - Friends/group leaderboard
(future, opt-in)

Requirements: - Define eligible attempts and exclusion rules. - Use
server-verified final scores only. - Publish tie-break rules. - Show the
time period and population represented. - Distinguish rank from
percentile. - Avoid comparing learners across incompatible exam versions
or scoring policies. - Exclude voided, test, staff, and fraudulent
attempts according to documented policy. - Provide privacy controls for
public display name and leaderboard participation. - Do not expose
personal data in leaderboard APIs. - Record ranking calculation version
and timestamp. - Recalculate safely when a result is corrected.

Suggested tie-break policy must be selected per exam and published
before the event. Possible order: score, then completion time if the
exam design makes time a valid tie-breaker, then a declared secondary
rule. Never invent a tie-breaker after results are known.

Statistics should include: - Personal accuracy trend - Topic mastery
estimate - Practice volume and consistency - Time per question - Attempt
history - Improvement over comparable attempts - Percentile only where
sample size and comparability are sufficient

### 5.14 Student dashboard

**Overview** - Greeting and current preparation goal. - Continue
learning. - Upcoming registered exams. - Recent activity. - Weekly
progress. - Recommended next action. - Notifications.

**My Learning** - Enrolled/preparation tracks. - Syllabus progress. -
Completed and pending topics. - Study plan. - Learning streak (optional
and non-punitive).

**Question Bank** - Recently practised. - Saved questions. - Incorrect
questions. - Recommended topics.

**Practice** - Recent sessions. - Accuracy and time trends. -
Continue/retry actions.

**Exams** - Upcoming, available, completed, and registered exams. -
Attempt history and results.

**Performance** - Subject and topic breakdown. - Strengths and
improvement areas. - Accuracy and time charts. - Comparisons only
against valid cohorts.

**Study Materials** - Saved and recently opened materials. - Continue
reading.

**Notifications** - Read/unread state and notification preferences.

**Profile** - Name, photo, language, theme, privacy, security, and
account controls.

Requirements: - P0: every metric has a definition and empty state. - P0:
do not show mock metrics in production. - P0: dashboard data is scoped
to the authenticated user. - P1: allow learners to choose a target exam
and preparation timeline. - P1: recommendations explain why they are
shown. - P2: mentor or cohort dashboards.

### 5.15 Study materials and PDF library

Requirements: - Browse by exam track, subject, chapter, type, language,
and publication date. - Material detail page with title, description,
author/source, file type, size, and access status. - Secure file
delivery with authorization where required. - PDF preview where
supported. - Bookmark and reading history. - Report incorrect, broken,
or unauthorized material. - Admin upload, metadata editing, review,
publish, archive, and replacement. - Malware scanning and file-type/size
validation. - Copyright/permission declaration and takedown workflow. -
Accessibility: provide text alternatives or accessible source files when
possible. - P1: curated collections and reading lists. - P2:
annotations, notes, and reading progress synchronization.

Do not host copyrighted books, coaching materials, or question
compilations without appropriate rights or permission.

### 5.16 AI learning assistant

Use a Google AI API through a server-side integration. Keep
provider-specific code behind an internal AI service interface so the
model can be changed without rewriting product features.

**P0 foundation** - Secure server-side API key handling. - Per-user rate
limits and usage quotas. - Input/output safety checks. - Logging that
avoids storing unnecessary sensitive conversation content. - Clear AI
disclosure and limitations. - Graceful fallback when the provider is
unavailable. - Model and prompt version tracking.

**P1 learner features** - Explain a question in Bangla or English. -
Explain why each option is right or wrong. - Simplify a difficult
concept. - Give a step-by-step learning explanation. - Generate a short
revision summary from approved content. - Create practice questions from
an approved syllabus topic, clearly labelled AI-generated. - Suggest a
next topic based on learner performance. - Translate explanations
between Bangla and English.

**P2 advanced features** - Retrieval-augmented answers from approved
SHUNNO materials. - Context-aware study assistant using the learner's
selected syllabus and history. - Guided study plan generation. - Voice
input/output only after privacy, accessibility, cost, and moderation
review.

AI safety and quality requirements: - AI answers must not be presented
as official answer keys unless verified and approved by an editor. -
When the system lacks evidence, it should say so. - For factual exam
content, cite the underlying approved SHUNNO source where possible. - Do
not expose answer keys for active protected exams. - Do not send
passwords, auth tokens, private profile fields, or unnecessary personal
data to the model. - Provide report/feedback controls. - Evaluate
quality on Bangla and English test sets. - Track hallucination, refusal,
latency, cost, and user feedback. - Set age-appropriate safeguards and
content boundaries. - Do not let AI autonomously publish questions,
alter scores, or change rankings.

### 5.17 Notifications and announcements

Channels: - In-app notifications (P0). - Email (P1). - Web push (P2,
opt-in).

Notification categories: - Account/security. - Exam registration and
schedule. - Exam result publication. - Study reminders. - Material
updates. - Platform announcements. - Moderation/support updates.

Requirements: - User preferences by category and channel. - Read/unread
state. - Deep links to relevant content. - Deduplication and delivery
retry. - Quiet hours for non-critical reminders. - Critical security
notices cannot be disabled where legally/operationally necessary. -
Avoid excessive notifications and manipulative urgency.

### 5.18 Community and learner support

**P2** - Question discussion threads. - Comments on explanations. -
Topic-based discussion rooms. - Ask-a-mentor workflow. - Report and
moderation tools. - Community guidelines and enforcement history.

Requirements: - Safe defaults for public content. - Rate limits, spam
prevention, block/report controls. - No unrestricted private messaging
in the first community release. - Moderation decisions must be
auditable. - Protect minors and personal information. - Provide a clear
appeal route for moderation actions.

### 5.19 Subscription and payments

Monetization should follow product validation, not precede core learning
quality.

Possible plans: - Free - Plus/Premium - Institution/Team

Potential entitlements: - Daily practice limits, if needed and fair. -
Premium mock exams. - Advanced analytics. - Curated study plans. -
Download/reading features where rights allow. - AI usage allowance. -
Institution management.

Requirements before launch: - Clear price, billing period, renewal,
cancellation, refund, and tax terms. - Payment provider selected after
Bangladesh market and regulatory review. - Server-side payment
verification and webhook signature validation. - Idempotent webhook
processing. - Entitlement ledger and audit trail. - Graceful handling of
pending, failed, refunded, and disputed payments. - No client-side trust
in payment success. - Do not lock a learner out of already-earned
results or personal data after subscription expiry. - Provide support
contact and transaction history.

### 5.20 Search, SEO, and content publishing

Public, indexable pages: - Home. - Exam category and public exam detail
pages. - Public syllabus pages. - Public subject/topic landing pages
where content quality is sufficient. - Public preparation guides and
articles. - Public help pages.

Requirements: - Unique title and description per indexable page. -
Canonical URLs. - XML sitemap and robots rules. - Open Graph metadata. -
Structured data only when accurate and appropriate. - Clean stable
slugs. - Server-rendered meaningful content. - Avoid indexing private
dashboards, attempt pages, account pages, internal search result
combinations, and thin duplicate pages. - Avoid exposing protected
question answers in metadata or HTML. - Use pagination and canonical
strategy consistently. - Monitor Search Console and crawl errors.

### 5.21 Internationalization

Languages: - Bangla (`bn`) - English (`en`)

Requirements: - All interface copy comes from message dictionaries or a
consistent localization layer. - Localize dates, numbers, time, and
validation messages. - Store timestamps in UTC and render in the user's
chosen timezone. - Preserve original question text and source
language. - Support mixed-language content where needed. - Use fonts
with reliable Bangla glyph coverage. - Test line wrapping, tables, math,
and long labels in both languages. - Language preference persists across
sessions. - Do not assume a translated technical term is always clearer;
allow editorial terminology choices.

### 5.22 Theme, motion, and responsive UX

Requirements: - Dark theme is the default, with Light and System
options. - Respect reduced-motion preferences. - Use animation to
communicate state or hierarchy, not as decoration that slows tasks. -
Avoid layout shifts and heavy animation libraries on critical paths. -
Consistent spacing, typography, color tokens, borders, and elevation. -
Accessible focus indicators and keyboard navigation. - Touch targets
sized for mobile use. - Responsive layouts for small phones, large
phones, tablets, laptops, and wide screens. - Forms must have labels,
validation summaries, and clear error messages. - Every major screen
must include loading, empty, error, and success states. - Exam-taking UI
should prioritize clarity and stability over visual effects.

### 5.23 Admin console

#### Overview

-   Operational summary.
-   New users and activity.
-   Published questions and exams.
-   Pending reviews.
-   Upcoming live tests.
-   Report queue.
-   System health indicators.

#### Academic management

-   CRUD for curriculum, class, subject, chapter, and topic.
-   Localization and hierarchy validation.
-   Bulk import/export with preview and validation.
-   Archive and version history.

#### Question management

-   Rich question editor.
-   Choice management.
-   Explanation editor.
-   Media attachment and alt text.
-   Taxonomy assignment.
-   Duplicate detection.
-   Preview in learner view.
-   Workflow and review comments.
-   Bulk status operations with confirmation.
-   Import validation report.

#### Exam management

-   Exam builder.
-   Sections and question selection.
-   Scoring configuration.
-   Availability and eligibility rules.
-   Preview/simulation.
-   Publish approval.
-   Cancellation and incident controls.
-   Version history.

#### Student management

-   Search and filters.
-   Account status and role.
-   Activity overview with permission controls.
-   Support actions.
-   Suspension/restoration with reason.
-   Privacy-safe data access.

#### Results and integrity

-   Attempt search.
-   Result status and scoring trace.
-   Question challenge queue.
-   Manual review with reason and audit trail.
-   Regrade/recalculate workflow.
-   Ranking recalculation.
-   Integrity signals for review, not automatic guilt.

#### Moderation

-   Report queue.
-   Severity and assignment.
-   Evidence/context.
-   Decision and reason.
-   Appeal workflow.
-   Moderator activity log.

#### Settings

-   Branding and public configuration.
-   Feature flags.
-   Localization settings.
-   Notification templates.
-   AI quotas and model settings.
-   Security policies.
-   Retention settings.
-   Maintenance banner.
-   Integrations and webhook status.

Admin requirements: - P0: server-side permissions on every action. - P0:
audit log for sensitive changes. - P0: destructive actions require
confirmation and reason. - P1: bulk actions with preview and rollback
strategy. - P1: export access is permission-controlled and logged. -
Never expose secrets in admin UI or logs.

------------------------------------------------------------------------

## 6. Non-Functional Requirements

### 6.1 Performance

Set measurable budgets and validate them on representative mobile
devices and networks.

Initial targets: - Core Web Vitals: aim for good field performance (LCP
≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1 at the 75th percentile). - Public page
server response target: p95 ≤ 500ms under the agreed normal load,
excluding external dependencies. - Common read API target: p95 ≤ 300ms
under the agreed normal load. - Search target: p95 ≤ 700ms for common
queries. - Exam answer-save target: p95 ≤ 500ms under normal load. -
Avoid loading admin/student-only code on public pages. - Use pagination,
projections, caching, and indexes appropriately. - Use image
optimization and lazy loading. - Measure bundle size and JavaScript
execution on mobile.

These are initial engineering objectives, not guarantees. Establish
baselines and revise with load-test evidence.

### 6.2 Availability and recovery

Initial production objectives: - Define an availability SLO for each
critical user journey. - Target 99.9% monthly availability for core exam
and authentication journeys only when infrastructure and operational
capacity can support it. - Define RPO/RTO with the database and hosting
setup. - Automated backups with tested restoration. - Document incident
severity, escalation, communication, and post-incident review. - Health
checks for API, database, queue, and external AI/payment dependencies. -
Graceful degradation when non-critical services fail.

### 6.3 Scalability

Design for growth without assuming that a large user count is achieved
on day one.

-   Stateless API instances where practical.
-   Database indexes based on real query patterns.
-   Cursor pagination for large datasets.
-   Queue background work such as email, imports, report generation, and
    AI tasks.
-   Cache public, stable data with explicit invalidation.
-   Avoid caching private learner data across users.
-   Load-test exam start, answer save, submit, and result publication
    separately.
-   Apply admission control and queueing for large scheduled events.
-   Define rate limits by endpoint, account, IP, and risk.
-   Keep a documented path to separate high-load components later.

### 6.4 Accessibility

Target WCAG 2.2 AA where feasible: - Keyboard operability. - Semantic
HTML and landmarks. - Visible focus. - Screen-reader labels and
announcements. - Sufficient contrast in both themes. -
Captions/transcripts for audio/video. - Alt text for meaningful
images. - Reduced motion. - Accessible charts with text summaries. - Do
not communicate status using colour alone. - Test critical journeys with
keyboard and assistive technology.

### 6.5 Browser and device support

Define and test a supported matrix covering: - Current and previous
major versions of Chrome, Edge, Firefox, and Safari. - Android Chrome
and iOS Safari. - Common small-screen Android devices. - Tablet and
desktop layouts.

Do not claim support for a browser/device combination without testing.

------------------------------------------------------------------------

## 7. Technical Architecture

### 7.1 Recommended initial architecture

Use a **modular monolith** with clear domain boundaries:

-   Next.js web application.
-   Express.js API application.
-   MongoDB database.
-   Better Auth for authentication/session management.
-   Background worker/queue when asynchronous workload requires it.
-   Object storage for uploaded media and documents.
-   Google AI provider behind an internal AI adapter.
-   Email provider behind a notification adapter.
-   Payment provider behind a billing adapter when monetization
    launches.

This is simpler to operate than premature microservices while preserving
boundaries for future extraction.

### 7.2 Domain modules

Recommended API modules:

``` text
api/src/
  config/
  middleware/
  shared/
    errors/
    validation/
    logging/
    pagination/
    permissions/
  modules/
    auth/
    users/
    roles/
    academics/
      curricula/
      classes/
      subjects/
      chapters/
      topics/
    questions/
    practice/
    exams/
    attempts/
    scoring/
    rankings/
    live-events/
    materials/
    ai/
    notifications/
    moderation/
    billing/
    analytics/
    audit/
  app.ts
  server.ts
```

A module should own its routes, controller/handler, service, data
access/model, schemas, and types as appropriate. Avoid controllers
containing business logic or routes directly querying the database.

### 7.3 Web application structure

Suggested direction:

``` text
web/src/
  app/
    (public)/
    (auth)/
    dashboard/
    admin/
    api/
  components/
    shared/
    navigation/
    question/
    practice/
    exam/
    results/
    charts/
    admin/
  features/
    academics/
    questions/
    practice/
    exams/
    live-events/
    materials/
    performance/
    ai-assistant/
  hooks/
  lib/
    api/
    auth/
    i18n/
    validation/
    analytics/
  messages/
  types/
```

Keep route components focused on composition. Put reusable domain
behaviour in feature modules and shared libraries.

### 7.4 API conventions

-   Version public APIs, e.g. `/api/v1/...`, before external clients
    depend on them.
-   Use consistent resource naming and HTTP semantics.
-   Validate path, query, and body inputs on the server.
-   Use a consistent error envelope with machine-readable code and safe
    message.
-   Use cursor pagination for large collections.
-   Use idempotency keys for important write operations.
-   Add request IDs and structured logs.
-   Document endpoints and auth requirements.
-   Never return internal stack traces to clients.
-   Apply CORS allowlists, security headers, and request size limits.
-   Add explicit timeouts for external provider calls.

Example error envelope:

``` json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please review the submitted information.",
    "requestId": "req_example"
  }
}
```

### 7.5 Data access and database design

-   Define collection ownership and indexes per module.
-   Use schema validation at application boundaries and, where
    appropriate, database level.
-   Store timestamps consistently.
-   Use stable IDs and explicit references.
-   Avoid unbounded arrays in documents.
-   Use transactions for multi-document operations that require
    atomicity and verify deployment support.
-   Use soft deletion/archive for content where history matters.
-   Keep immutable snapshots for exam configuration and scoring policy.
-   Create indexes from measured query patterns, not guesses alone.
-   Document retention and deletion policies.

Potential collections: - `users` - `sessions` / auth-owned collections -
`roles` - `curricula` - `classes` - `subjects` - `chapters` - `topics` -
`questions` - `question_versions` - `question_reports` -
`practice_sessions` - `exams` - `exam_versions` - `exam_registrations` -
`attempts` - `attempt_answers` - `results` - `ranking_snapshots` -
`live_events` - `materials` - `notifications` - `announcements` -
`ai_conversations` (only if retention is justified) -
`moderation_reports` - `audit_logs` - `subscriptions` - `payments` -
`feature_flags`

The final schema must be driven by access patterns, consistency needs,
and the chosen MongoDB deployment configuration.

### 7.6 Frontend-to-API integration

-   Use a single typed API client layer.
-   Keep server-only secrets out of browser bundles.
-   Define request/response schemas and share types safely where
    practical.
-   Handle loading, empty, error, and retry states consistently.
-   Use server components for public data where beneficial.
-   Use client components only where interaction requires them.
-   Avoid duplicating authoritative business rules in the browser.
-   Replace localStorage mock stores with API-backed data incrementally.
-   Keep only appropriate UI preferences and temporary state in browser
    storage.
-   Add integration tests for the critical learner journeys.

### 7.7 Real-time communication

Do not add WebSockets simply because a product is described as dynamic.

Use: - Standard HTTP for normal CRUD and answer persistence. -
Server-Sent Events or WebSockets for live event updates only when
product requirements justify them. - A scalable pub/sub or message
broker if multiple API instances need coordinated fan-out. -
Reconnection, heartbeat, authorization, and backpressure handling. -
Polling as a reliable fallback where acceptable.

### 7.8 File and media storage

-   Store files in object storage, not in application memory or database
    documents.
-   Use signed URLs or controlled download endpoints.
-   Validate MIME type, extension, size, and content.
-   Scan uploads for malware.
-   Generate image variants and thumbnails.
-   Store metadata and access policy in MongoDB.
-   Keep private materials private at the storage layer.
-   Maintain backup and deletion policy.

### 7.9 Observability

Use structured logs, metrics, traces, and error reporting.

Track: - Request latency and error rate. - Database latency and
connection pool pressure. - Authentication failures and suspicious
patterns. - Exam start/save/submit success rate. - Autosave delay and
failed saves. - Scoring queue delay. - AI latency, errors, token usage,
and cost. - Notification delivery failures. - Storage and bandwidth
use. - Web vitals and client-side errors.

Logs must avoid passwords, tokens, answer keys, and unnecessary personal
information.

------------------------------------------------------------------------

## 8. Security, Privacy, and Integrity

### 8.1 Security baseline

-   HTTPS everywhere in production.
-   Secure, HttpOnly, SameSite cookies as appropriate.
-   CSRF protection where the auth/session design requires it.
-   Strict CORS allowlist.
-   Security headers and Content Security Policy.
-   Input validation and output encoding.
-   Protection against NoSQL injection and unsafe query construction.
-   Rate limiting and abuse detection.
-   Dependency scanning and regular updates.
-   Secret management through deployment environment settings.
-   Least-privilege database credentials.
-   Separate development, preview, and production environments.
-   No secrets in source control, client bundles, logs, or public
    documentation.
-   Admin MFA strongly recommended before broad production
    administration.

### 8.2 Exam integrity

-   Server controls attempt timing and scoring.
-   Answer keys never appear in learner-facing payloads before permitted
    disclosure.
-   Attempt creation and submission are idempotent.
-   Record relevant audit events.
-   Detect duplicate or anomalous attempts using proportionate signals.
-   Do not rely on browser-side anti-cheat as a security boundary.
-   Do not promise that browser restrictions prevent cheating.
-   Use manual review and appeal for consequential integrity decisions.
-   Publish rules before the exam begins.

### 8.3 Privacy

-   Collect only data needed for product functionality.
-   Explain what data is collected and why.
-   Provide privacy settings and account controls.
-   Define retention for accounts, attempts, logs, AI interactions, and
    payments.
-   Restrict staff access to learner records.
-   Audit sensitive access.
-   Avoid exposing real names, email addresses, or phone numbers in
    rankings.
-   Obtain appropriate consent for optional analytics and
    communications.
-   Establish a process for data access, correction, export, and
    deletion requests.
-   Review Bangladesh legal requirements and any other jurisdictions
    before launch.

### 8.4 Minors and learner safety

Because school-age learners may use SHUNNO: - Use age-appropriate
language and interaction design. - Minimize public profile
information. - Default public visibility to privacy-protective
settings. - Provide reporting and blocking controls for community
features. - Avoid unrestricted adult-to-minor private messaging. -
Establish moderation escalation and safeguarding procedures. - Do not
use shame-based streaks, manipulative urgency, or exploitative
monetization. - Review AI assistant behaviour for age-appropriate
responses.

------------------------------------------------------------------------

## 9. Analytics and Product Measurement

### 9.1 North-star metric

Recommended north-star metric:

**Weekly Active Learners Completing Meaningful Learning Activity
(WAL-MLA)**

A meaningful activity could be a completed practice session, a completed
lesson/material unit, or a completed exam attempt. Define qualifying
events carefully and exclude accidental page views.

### 9.2 Core metrics

**Acquisition** - Organic landing visits. - Registration conversion. -
Signup source and campaign.

**Activation** - Percentage completing first meaningful practice. - Time
from registration to first practice. - First exam registration/attempt.

**Learning** - Weekly active learners. - Practice completion. - Repeat
practice rate. - Accuracy improvement on comparable question sets. -
Topic coverage and revision completion.

**Assessment** - Exam start-to-submit completion rate. - Autosave
failure rate. - Result publication delay. - Question challenge rate. -
Regrade frequency.

**Trust and quality** - Incorrect-question reports. - Confirmed content
error rate. - Support resolution time. - Account/security incidents.

**Business (when monetization exists)** - Free-to-paid conversion. -
Renewal and cancellation. - Refund and payment failure rates. - Revenue
per paying account. - Support burden by plan.

### 9.3 Event taxonomy

Examples: - `signup_completed` - `login_completed` - `goal_selected` -
`question_viewed` - `answer_submitted` - `question_bookmarked` -
`practice_started` - `practice_completed` - `exam_viewed` -
`exam_registered` - `exam_attempt_started` - `exam_answer_saved` -
`exam_attempt_submitted` - `result_viewed` - `material_opened` -
`ai_explanation_requested`

Events should include minimal contextual properties, a timestamp, and an
anonymous/user identifier according to consent and privacy policy. Never
include passwords, tokens, full answer text, or sensitive content in
analytics payloads.

------------------------------------------------------------------------

## 10. Content Operations and Governance

### 10.1 Editorial standards

Every published question should have: - Clear wording. - One unambiguous
correct answer unless the type explicitly permits multiple. - Valid
options. - Explanation or documented reason for omission. -
Subject/topic mapping. - Source and rights information. - Reviewer
identity and approval state. - Language quality review.

### 10.2 Content sourcing

-   Use original content, licensed material, public-domain material, or
    material with explicit permission.
-   Record source and permission evidence.
-   Do not assume that a question appearing online is free to reuse.
-   Create a takedown and correction process.
-   Label AI-generated draft content and require human review before
    publication.

### 10.3 Import pipeline

1.  Upload supported file.
2.  Validate file and format.
3.  Parse into a staging area.
4.  Show row-level errors and warnings.
5.  Detect likely duplicates.
6.  Preview localized rendering.
7.  Require editor review.
8.  Publish approved records.
9.  Log import summary and rollback/reference information.

------------------------------------------------------------------------

## 11. Testing and Quality Assurance

### 11.1 Required test layers

-   Unit tests for scoring, permissions, validation, ranking, and state
    transitions.
-   API integration tests with a test database.
-   Component tests for critical forms and interactions.
-   End-to-end tests for signup, practice, exam, result, and admin
    publishing.
-   Accessibility tests.
-   Localization tests in Bangla and English.
-   Security tests for authorization boundaries and common web
    vulnerabilities.
-   Load tests for exam start, answer save, submission, and result
    processing.
-   Backup restoration tests.

### 11.2 Critical end-to-end scenarios

1.  New learner registers and verifies account when verification is
    enabled.
2.  Learner selects a preparation track.
3.  Learner finds a question and practises it.
4.  Learner bookmarks and later revisits a question.
5.  Learner starts a practice session and sees a correct summary.
6.  Admin creates, reviews, and publishes a question.
7.  Admin creates and publishes an exam.
8.  Eligible learner starts an exam.
9.  Answers autosave and survive refresh/reconnect.
10. Attempt finalizes once and receives a server-calculated result.
11. Learner sees only results permitted by policy.
12. Ranking updates from eligible final results only.
13. Unauthorized user cannot access admin data or actions.
14. A content correction is versioned and audit logged.
15. A learner reports an incorrect question and the report enters
    moderation.
16. AI provider failure produces a safe, understandable fallback.

### 11.3 Release gates

A release cannot ship if: - Critical authorization tests fail. - Exam
scoring or timing tests fail. - Secrets are exposed. - A known critical
security vulnerability is unresolved. - Database backup/restore process
is unverified for a production data migration. - Core user journeys have
a blocking accessibility or localization defect. - Monitoring and
rollback procedures are absent for a high-risk release.

------------------------------------------------------------------------

## 12. Deployment and Operations

### 12.1 Environments

Maintain separate: - Local development - Shared development or
integration - Preview/staging - Production

Each environment must have separate credentials, databases, OAuth
callback configuration, and storage buckets/containers.

### 12.2 Deployment requirements

-   Reproducible builds.
-   Lockfile committed and package manager standardized.
-   Typecheck, lint, unit tests, and build in CI.
-   Environment variable validation at startup.
-   Database migrations/index changes reviewed and safely applied.
-   Preview deployments must not use production secrets or production
    learner data.
-   Production deploys should support rollback.
-   Monitor deployment health after release.

### 12.3 Operational runbooks

Create runbooks for: - API outage. - Database outage. - Exam event
overload. - Incorrect answer key. - Incorrect scoring or ranking. - AI
provider outage or cost spike. - Payment webhook failure. - Data
exposure/security incident. - Backup restoration. - Content takedown. -
User account compromise.

------------------------------------------------------------------------

## 13. Delivery Roadmap

The roadmap is dependency-driven. Do not start advanced live competition
or AI personalization before core data, auth, and exam correctness are
reliable.

### Phase 0 --- Verification and engineering foundation

Deliverables: - Audit current repository and deployed behaviour. - Fix
known build/type issues. - Verify environment configuration and secret
handling. - Standardize package manager and scripts. - Establish CI
checks. - Define API conventions, error handling, validation, logging,
and permission middleware. - Define data ownership and initial
indexes. - Set up staging and production separation. - Add monitoring
and backup/restore procedure.

Exit criteria: - Reproducible builds. - Tests run in CI. - No secrets
committed or exposed. - API health and database health are observable. -
Production data recovery process is documented and tested.

### Phase 1 --- Real accounts and academic content

Deliverables: - Complete auth lifecycle and server-side authorization. -
User profile basics. - Academic hierarchy CRUD. - Question bank CRUD and
review workflow. - Search/filter and question detail. - API-backed
public Question Bank. - Replace mock admin academic/question data with
API persistence.

Exit criteria: - A content editor can create, review, publish, and
correct a question. - A learner can browse and practise published
questions. - Unauthorized access is blocked and tested.

### Phase 2 --- Practice and learner dashboard

Deliverables: - Practice modes. - Bookmarks and question history. -
Persisted practice sessions. - Student dashboard backed by real data. -
Basic learning analytics. - Bangla/English QA.

Exit criteria: - Practice progress persists across sessions. - Dashboard
metrics match stored records. - Empty/loading/error states are complete.

### Phase 3 --- Secure examination engine

Deliverables: - Exam builder and publication workflow. - Attempt state
machine. - Server-side timing and autosave. - Scoring service and policy
versioning. - Results and answer review. - Instant Exam backed by the
production engine. - Exam audit events.

Exit criteria: - Critical exam scenarios pass automated tests. -
Refresh/reconnect does not lose confirmed answers. - Duplicate
submission cannot create duplicate results. - Scoring is reproducible.

### Phase 4 --- Rankings, live events, and materials

Deliverables: - Fair leaderboard rules and snapshots. - Scheduled live
tests. - Event capacity and reliability controls. - Study materials
library and secure storage. - Question/result challenge workflows. -
Operational dashboards.

Exit criteria: - Ranking eligibility and tie rules are published. - Load
tests pass for a defined event capacity. - Material access and rights
controls are enforced.

### Phase 5 --- AI learning assistant

Deliverables: - Server-side AI adapter. - Usage limits and cost
monitoring. - Question explanation and concept help. - Approved-source
retrieval where feasible. - Feedback and quality evaluation. -
Bangla/English evaluation set.

Exit criteria: - AI cannot change official results or publish unreviewed
content. - Provider failures are handled. - Cost and quality are
measured. - Privacy review is complete.

### Phase 6 --- Growth and monetization

Deliverables: - Subscription entitlements. - Payment integration after
provider/legal review. - Email and opt-in push notifications. - Advanced
analytics and recommendations. - Community features with moderation. -
Institution/cohort features where validated.

Exit criteria: - Billing state is server-verified and auditable. -
Cancellation/refund/support flows work. - Moderation capacity is
sufficient for launch.

------------------------------------------------------------------------

## 14. MVP Definition

The first genuine production MVP should be deliberately narrower than
the full vision.

**MVP must include** 1. Reliable registration/login and server-side
authorization. 2. Student and admin roles with protected APIs. 3.
Academic hierarchy sufficient for initial exam tracks. 4. Admin question
authoring, review, and publishing. 5. Public searchable question bank.
6. Single Choice, Multiple Choice, and True/False support. 7. Basic
practice sessions and saved questions. 8. Exam catalogue and secure
timed exam attempts. 9. Server-side answer persistence and scoring. 10.
Basic result page and personal attempt history. 11. Bangla/English
support. 12. Responsive dark/light UI. 13. Basic SEO for public content.
14. Audit logs for sensitive admin operations. 15. Monitoring, backups,
and tested restore procedure.

**MVP should not require** - Public real-time leaderboard. -
AI-generated study plans. - Social feed or chat. - Paid subscription. -
Complex proctoring. - Microservices. - Native mobile apps.

A narrow, correct exam platform is more valuable than a broad platform
whose scores, rankings, or persistence cannot be trusted.

------------------------------------------------------------------------

## 15. Key Product Decisions to Record

The product owner should maintain a decision log. Recommended initial
decisions:

  -----------------------------------------------------------------------
  Decision                Recommended direction   Why
  ----------------------- ----------------------- -----------------------
  Architecture            Modular monolith        Lower operational
                                                  complexity while
                                                  preserving domain
                                                  boundaries

  Frontend                Keep Next.js App Router Already established in
                                                  the project

  API                     Keep Express +          Existing foundation;
                          TypeScript initially    avoid unnecessary
                                                  rewrite

  Database                Keep MongoDB initially  Existing integration;
                                                  model access patterns
                                                  carefully

  Auth                    Continue Better Auth if Existing integration
                          security and            
                          operational review      
                          passes                  

  Languages               Bangla and English from Core audience
                          the beginning           requirement

  Theme                   Dark default, Light and Existing product
                          System available        direction

  Exam authority          Server-authoritative    Required for
                                                  trustworthy scoring

  Ranking                 Final verified results  Fairness and
                          only                    auditability

  AI                      Provider adapter +      Avoid provider lock-in
                          server-side Google API  and secret exposure

  Realtime                Add only for validated  Avoid premature
                          live-event needs        complexity

  Mobile                  Responsive web/PWA      Faster delivery and
                          before native apps      shared codebase

  Content rights          Provenance and          Legal and trust
                          permission required     protection
  -----------------------------------------------------------------------

Any change to these decisions should include owner, date, rationale,
impact, and migration plan.

------------------------------------------------------------------------

## 16. Risks and Mitigations

  -----------------------------------------------------------------------
  Risk                    Impact                  Mitigation
  ----------------------- ----------------------- -----------------------
  Building too many       Slow delivery and       Phase roadmap; protect
  features at once        unstable product        MVP scope

  Mock data mistaken for  Learner trust and       Feature inventory and
  production              operational failure     production acceptance
                                                  gates

  Client-authoritative    Score manipulation and  Server-side attempt and
  exam logic              unfair results          scoring services

  Weak content quality    Learner misinformation  Editorial workflow,
                                                  provenance, reporting,
                                                  versioning

  Unfair rankings         Loss of trust           Published eligibility,
                                                  tie rules, audit and
                                                  appeal

  Peak-time traffic       Exam disruption         Capacity planning, load
                                                  testing, queueing,
                                                  admission control

  AI hallucinations       Incorrect learning      Approved-source
                                                  retrieval, clear
                                                  labels, feedback and
                                                  review

  Copyright violations    Legal and reputational  Rights records and
                          risk                    takedown process

  Data exposure           Serious user harm       Least privilege, secure
                                                  defaults, monitoring,
                                                  incident response

  Overuse of animation    Poor performance and    Motion budget,
                          accessibility           reduced-motion support,
                                                  performance tests

  Uncontrolled AI costs   Financial risk          Quotas, rate limits,
                                                  caching where safe,
                                                  cost alerts

  Premature microservices Operational burden      Modular monolith until
                                                  evidence justifies
                                                  extraction
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 17. Definition of Done

A feature is not complete merely because its screen exists.

A production feature is done only when: - Requirements and acceptance
criteria are documented. - UX works on supported screen sizes. - Bangla
and English copy are reviewed. - Accessibility basics are met. -
Server-side validation and authorization exist. - Data persistence and
error handling work. - Loading, empty, error, and success states
exist. - Unit/integration/E2E tests appropriate to risk pass. -
Analytics events are documented where needed. - Logs and monitoring are
available. - Security/privacy implications are reviewed. - Documentation
and support notes are updated. - Rollback or recovery is understood for
risky changes.

------------------------------------------------------------------------

## 18. Immediate Next Actions

Recommended order for the next development cycle:

1.  **Audit reality:** inspect the current repository and production
    deployment; mark every feature as real, mock-only, partial, or
    unverified.
2.  **Secure configuration:** rotate any credential that may have been
    committed or shared, validate environment variables, and remove
    secrets from tracked files. Never paste live secrets into chat or
    source control.
3.  **Fix foundation defects:** resolve the documented TypeScript import
    issue and run API/web lint, typecheck, tests, and production builds.
4.  **Establish API standards:** validation, error envelope, request
    IDs, logging, pagination, rate limiting, and authorization
    middleware.
5.  **Complete auth and permissions:** protect all admin and student
    data on the server.
6.  **Design academic and question schemas:** include localization,
    workflow, provenance, and versioning.
7.  **Build the question publishing workflow:** draft → review → publish
    → correction/archive.
8.  **Connect the question bank UI to the API:** remove mock-only
    assumptions from the first real learner journey.
9.  **Implement persisted practice:** bookmark, history, and session
    records.
10. **Design the exam attempt state machine and scoring policy before
    building more exam UI.**
11. **Implement server-authoritative exam attempts and results.**
12. **Add observability, backup/restore tests, and load testing before
    promoting high-stakes exams.**

### 18.1 Important credential hygiene note

The supplied project notes contain an environment-variable example with
a value in a field named `JWT_SECRET`. Treat any real secret that has
appeared in a shared document, chat, repository, or screenshot as
exposed: rotate it, invalidate affected sessions/tokens if applicable,
and ensure the replacement is stored only in a secure
environment-variable manager. Do not reuse the displayed value.

------------------------------------------------------------------------

## 19. Acceptance Criteria by Core Journey

### Journey A --- Learner practises a question

-   Learner opens the question bank.
-   Learner filters by an available exam track and subject.
-   Only published questions are returned.
-   Learner answers a supported question type.
-   Feedback follows the selected practice mode.
-   Explanation is displayed only when permitted.
-   Learner can bookmark or report the question.
-   Activity is persisted for signed-in users.
-   The same question can be revisited from saved/history views.

### Journey B --- Admin publishes a question

-   Authorized editor creates a draft.
-   Required fields and answer configuration are validated.
-   Draft preview matches learner rendering.
-   Reviewer can approve or return it with a reason.
-   Publication creates a versioned record.
-   Public API returns only published content.
-   Sensitive answer data is protected according to practice/exam
    policy.
-   All material actions are audit logged.

### Journey C --- Learner takes a timed exam

-   Learner sees exam rules before starting.
-   Server verifies availability and eligibility.
-   Server creates one attempt and returns the permitted question
    payload.
-   Server deadline is authoritative.
-   Answer saves are idempotent and visibly acknowledged.
-   Refresh/reconnect restores the persisted attempt state.
-   Manual or automatic submission finalizes once.
-   Server calculates the result using the snapshotted policy.
-   Learner sees the result only when publication rules allow it.

### Journey D --- Learner understands performance

-   Dashboard metrics are based on persisted activity.
-   Each chart has a clear label and time range.
-   Topic comparisons use comparable question sets.
-   Small or insufficient samples are labelled as insufficient.
-   Recommendations explain their rationale.
-   Learner can open a suggested practice action directly.

### Journey E --- Admin handles a disputed question

-   Learner submits a report with a category and optional explanation.
-   Report enters a queue.
-   Moderator/editor reviews the question version and evidence.
-   Decision and reason are recorded.
-   If corrected, a new version is published.
-   Affected results are evaluated under a documented regrade policy.
-   Reporter receives an appropriate status update.

------------------------------------------------------------------------

## 20. Glossary

-   **Attempt:** one learner's execution of an exam.
-   **Exam version:** immutable configuration snapshot used by an
    attempt.
-   **Practice session:** a learning-focused set of questions, not
    necessarily an official assessment.
-   **Question version:** a revision of a question's prompt, options,
    answer, or explanation.
-   **Published content:** reviewed content available to its intended
    audience.
-   **Provisional result:** a result not yet cleared for final
    publication.
-   **Final result:** a result that has passed the defined scoring and
    review process.
-   **Percentile:** a learner's position relative to a defined
    comparison population; not the same as percentage score.
-   **Mastery estimate:** an approximate indicator based on observed
    performance, not a guarantee of knowledge.
-   **SLO:** service-level objective, a measurable reliability target.
-   **RPO:** maximum acceptable data-loss window.
-   **RTO:** target time to restore a service after disruption.
-   **RAG:** retrieval-augmented generation, where AI answers are
    grounded in retrieved approved sources.

------------------------------------------------------------------------

## 21. Final Product Direction

SHUNNO should become a dependable preparation system, not simply the
largest collection of features. The differentiator should be the quality
of the learning loop:

**Discover → Understand the syllabus → Practise → Review mistakes → Take
realistic exams → Measure progress → Revise intelligently.**

Build the foundation in the right order. Make content trustworthy. Make
exams technically fair. Make rankings explainable. Make Bangla and
English equally usable. Keep the interface fast and calm. Introduce AI
as a carefully governed learning aid. Scale based on measured demand and
tested capacity.

This document is the target-state blueprint. It should be maintained as
a living specification: every major feature should have an owner,
priority, acceptance criteria, dependencies, release status, and
recorded product decision. The implementation roadmap---not the total
feature list---should determine what is built next.
