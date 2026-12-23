# SHUNNO — Product Requirements & Engineering Blueprint

**Product name:** SHUNNO  
**Expansion:** Study Hub for Understanding, Navigating & Nailing Objectives  
**Document type:** Master Product Requirements Document (PRD) + Functional Specification + Technical Blueprint  
**Status:** Living source of truth  
**Version:** 1.0  
**Last updated:** 22 December 2026  
**Primary market:** Bangladesh, with an architecture that can support international expansion  
**Product category:** Multi-exam learning, question-bank, practice, assessment, ranking and preparation platform

---

## 1. Product Vision

SHUNNO is a full-stack learning and assessment platform that helps learners prepare for academic examinations, university and college admission tests, government and private job recruitment examinations, BCS, banking, teaching, professional certifications and other competitive assessments.

SHUNNO should combine the strongest useful patterns found in established exam-preparation products—structured question practice, timed model tests, explanations, progress tracking, leaderboards, daily challenges, learning resources and exam-focused content—while maintaining its own coherent product experience.

The product must be more than a collection of MCQs. It should become a trusted preparation environment where a learner can:

1. Discover the right exam and preparation path.
2. Learn concepts and revise efficiently.
3. Practise topic-wise, chapter-wise and exam-wise questions.
4. Sit for realistic timed examinations.
5. Understand mistakes through high-quality explanations.
6. Track progress using credible statistics.
7. Compare performance fairly with relevant cohorts.
8. Receive useful, safe and grounded AI assistance.
9. Access the platform comfortably in Bangla or English.
10. Continue learning across devices.

### 1.1 Product principles

- **Learning before gamification:** points and ranks must reinforce learning, not replace it.
- **Trustworthy assessment:** exam rules, scoring, answer keys and ranking methodology must be transparent.
- **Content quality:** every published question must have provenance, review status and a defined answer.
- **Fast by default:** optimize for low-end Android devices, variable networks and modest data plans.
- **Bangla-first, bilingual by design:** Bangla and English must be first-class languages, not superficial translations.
- **Accessible to all:** responsive, keyboard-friendly, readable and accessible interfaces.
- **Privacy and safety:** collect only necessary data and protect learner records.
- **Incremental delivery:** build a dependable foundation, then expand through independently testable modules.
- **No fake functionality:** distinguish production-backed functionality from demos, mock data and previews.

### 1.2 Success definition

SHUNNO is successful when learners return because it helps them prepare better—not because the interface merely rewards repeated clicks.

Product outcomes:
- Learners can find relevant preparation content without confusion.
- Practice and exam sessions are reliable, recoverable and fair.
- Performance analytics are explainable and based on valid attempts.
- Admins can manage large content volumes safely.
- The system remains responsive as traffic, content and concurrent exams grow.
- AI answers are useful, constrained and traceable to approved sources when possible.

---

## 2. Target Users and Roles

### 2.1 Learner segments

1. **School learners:** Class 6–10, SSC and equivalent curricula.
2. **College learners:** HSC, Alim and equivalent curricula.
3. **Admission candidates:** public/private university, medical, engineering, agricultural and other admission tests.
4. **University learners:** BSc and other undergraduate programmes, department/course-based assessments.
5. **Government-job candidates:** BCS, non-cadre, ministry, department, primary teacher, NTRCA, bank and other recruitment exams.
6. **Private-job candidates:** aptitude, English, mathematics, analytical reasoning, ICT and role-specific tests.
7. **Professional candidates:** certifications and other structured examinations.
8. **Independent learners:** users practising individual subjects or skills without a specific exam target.

### 2.2 System roles

| Role | Purpose | Typical permissions |
|---|---|---|
| Visitor | Explore public content | Browse public pages, view public exams and rankings where enabled |
| Student | Prepare and participate | Practice, take eligible exams, save questions, view own results and progress |
| Content Contributor | Draft content | Create and edit assigned drafts; cannot publish unless separately granted |
| Reviewer | Verify content | Review, comment, approve or reject assigned content |
| Exam Manager | Manage assessments | Create, schedule, configure and monitor exams within scope |
| Moderator | Handle reports | Review question/user reports and apply permitted moderation actions |
| Support Agent | Help users | Access limited support views; sensitive data masked by default |
| Analyst | View reports | Read approved aggregate analytics; no content mutation |
| Administrator | Operate platform | Manage users, content, exams, settings and operational workflows |
| Super Administrator | Govern platform | Manage administrators, permissions, security settings and critical operations |

Use permission-based authorization (RBAC with scoped permissions), not scattered role-name checks. A person may hold more than one operational permission. High-risk actions must require explicit permissions and be audited.

---

## 3. Product Scope

### 3.1 Core product areas

1. Public website and discovery.
2. Authentication, identity and account security.
3. Academic structure and curriculum management.
4. Exam taxonomy and preparation tracks.
5. Question bank and content workflow.
6. Practice and revision.
7. Online examinations and model tests.
8. Job-exam and admission-exam preparation.
9. Results, scoring and answer review.
10. Rankings, leaderboards and performance statistics.
11. Student dashboard and personal learning tools.
12. Study materials and PDF library.
13. Notifications and announcements.
14. AI study assistant.
15. Admin console and content operations.
16. Moderation, support and audit.
17. Analytics and reporting.
18. Platform settings, SEO and system operations.

### 3.2 Delivery boundaries

The long-term product may be large, but implementation must be staged. The first production release should not attempt every advanced feature simultaneously.

**MVP (first dependable release):**
- Public site, bilingual interface and responsive navigation.
- Authentication and secure student profiles.
- Academic/exam taxonomy.
- Admin-managed question bank with review and publishing.
- Topic-wise practice and explanations.
- Published exams, timed attempts, autosave/recovery and result review.
- Basic student dashboard and attempt history.
- Reliable scoring and transparent leaderboard rules.
- Essential admin operations, audit logs and reporting.
- SEO foundations, monitoring, backups and security controls.

**Later releases:**
- PDF/material library, advanced learning plans, adaptive practice, detailed analytics, AI assistant, cohorts, challenges, notifications, subscriptions if commercially required, instructor/contributor workflows, and large-scale live exam operations.

Do not label a feature complete until its API, authorization, persistence, validation, error states, tests, analytics and operational behavior are implemented.

---

## 4. Information Architecture and Page Inventory

### 4.1 Public website

| Route | Page | Required content and behavior |
|---|---|---|
| `/` | Home | Value proposition, exam categories, popular exams, daily practice, featured resources, platform statistics only when real, testimonials only when verified, CTA |
| `/exams` | Exam directory | Search, category filters, level, subject, availability, upcoming/live/past states |
| `/exams/[slug]` | Exam details | Overview, eligibility/instructions, syllabus, format, duration, marks, negative marking, schedule, attempts policy, sample questions and CTA |
| `/question-bank` | Question bank landing | Browse by exam, academic level, subject, chapter, topic and question type |
| `/question-bank/[slug]` | Question collection | Filters, pagination, practice entry, metadata and SEO content |
| `/practice` | Practice hub | Quick practice, topic practice, weak-topic revision, saved questions and daily challenge |
| `/study-materials` | Materials library | Search, filters, categories, file type, access status and previews |
| `/study-materials/[slug]` | Material detail | Description, author/source, file metadata, preview/download permissions and related content |
| `/rankings` | Public rankings | Ranking period, competition, eligibility, methodology, privacy controls |
| `/leaderboard/[slug]` | Ranking detail | Cohort and time filters, rank movement and explanatory methodology |
| `/about` | About | Mission, editorial standards and team information |
| `/contact` | Contact | Support channels and contact form with spam protection |
| `/help` | Help centre | FAQs, guides, policies and troubleshooting |
| `/privacy` | Privacy policy | Data collection, use, retention and rights |
| `/terms` | Terms | User responsibilities and platform rules |
| `/content-guidelines` | Content policy | Question provenance, corrections and reporting |
| `/login` | Login | Email/password and Google sign-in |
| `/register` | Registration | Minimal fields, consent and verification strategy |
| `/forgot-password` | Password recovery | Secure, non-enumerating recovery flow |
| `/reset-password` | Password reset | Expiring, single-use token flow |

Public pages must have meaningful metadata, canonical URLs, Open Graph data, structured data where appropriate, sitemap entries and crawlable content. Private dashboards and user-specific pages must not be indexed.

### 4.2 Student dashboard

Base route: `/dashboard/student`

| Route | Page | Required features |
|---|---|---|
| `/dashboard/student` | Overview | Greeting, preparation summary, continue learning, upcoming exams, recent activity, goals and quick actions |
| `/dashboard/student/exams` | My exams | Registered, available, in-progress, completed and expired exams |
| `/dashboard/student/exams/[attemptId]` | Attempt/result | Attempt state, result, answer review and permitted actions |
| `/dashboard/student/practice` | Practice centre | Topic/chapter practice, custom practice, weak areas and daily challenge |
| `/dashboard/student/questions` | My question activity | Attempted, incorrect, unanswered and recently practised questions |
| `/dashboard/student/saved` | Saved questions | Collections, tags, notes and revision |
| `/dashboard/student/performance` | Performance | Accuracy, speed, trends, subject/topic strengths and weaknesses |
| `/dashboard/student/learning` | Learning plan | Goals, syllabus progress, schedule and completed lessons |
| `/dashboard/student/materials` | My materials | Saved/recent materials and reading progress |
| `/dashboard/student/rankings` | My rankings | Eligible ranks, cohort comparison and history |
| `/dashboard/student/notifications` | Notifications | Read/unread, categories, preferences and deep links |
| `/dashboard/student/ai-tutor` | AI tutor | Context-aware study assistant and conversation history |
| `/dashboard/student/profile` | Profile | Name, avatar, bio/education fields where needed |
| `/dashboard/student/settings` | Settings | Language, theme, privacy, notification and account settings |
| `/dashboard/student/security` | Security | Password, sessions, sign-out-all and account security |

Dashboard overview should prioritize actionable information over decorative charts. Show empty states with useful next steps for new users.

### 4.3 Admin console

Base route: `/admin`

| Route | Section | Required capabilities |
|---|---|---|
| `/admin` | Overview | Operational KPIs, queues, recent activity, exam status and alerts |
| `/admin/academics` | Academic structure | Manage levels, classes, groups, subjects, chapters, topics and syllabus versions |
| `/admin/exam-categories` | Exam taxonomy | Manage exam families, types, tags and target audiences |
| `/admin/exams` | Exam management | Draft, configure, preview, schedule, publish, pause, close, archive |
| `/admin/exams/new` | Exam builder | Metadata, sections, question selection, rules, schedule and preview |
| `/admin/exams/[examId]` | Exam detail | Overview, attempts, participants, performance and audit |
| `/admin/questions` | Question bank | Search, filter, bulk actions, import/export and workflow |
| `/admin/questions/new` | Question editor | Rich question creation and validation |
| `/admin/questions/[questionId]` | Question detail | Version history, review, usage and reports |
| `/admin/content-review` | Review queue | Assign, approve, reject, request changes and comments |
| `/admin/materials` | Materials | Upload, metadata, preview, access and publication |
| `/admin/students` | Student management | Search, profiles, status, support actions and privacy-safe history |
| `/admin/students/[studentId]` | Student detail | Account status, attempts and support timeline with scoped access |
| `/admin/users` | User administration | Role/permission assignment and account lifecycle |
| `/admin/team` | Admin team | Invite, deactivate and scope team members |
| `/admin/moderation` | Moderation | Reports, appeals, abusive content and action history |
| `/admin/announcements` | Announcements | Draft, target, schedule and publish |
| `/admin/notifications` | Notification operations | Templates, delivery status and retry |
| `/admin/analytics` | Analytics | Usage, content, exam, learning and operational reports |
| `/admin/results` | Results | Attempts, scoring anomalies, re-evaluation and exports |
| `/admin/rankings` | Rankings | Rebuild, inspect eligibility, investigate anomalies and publish |
| `/admin/audit-logs` | Audit logs | Searchable immutable activity records |
| `/admin/settings` | Platform settings | Branding, locale, feature flags, policies and configuration |
| `/admin/integrations` | Integrations | OAuth, AI provider, email, storage and webhook status |
| `/admin/system-health` | System health | API health, queues, DB status, error rates and background jobs |

Admin pages must enforce authorization on the server/API. Hiding a menu item is not security.

---

## 5. Exam and Preparation Taxonomy

SHUNNO serves multiple education and recruitment systems. Avoid hardcoding the entire product around one school hierarchy.

### 5.1 Flexible hierarchy

Use configurable taxonomies and relationships:

- **Domain:** Academic, Admission, Government Job, Private Job, Professional.
- **Exam family:** SSC, HSC, BCS, Bank Recruitment, University Admission, Medical Admission, etc.
- **Exam:** A specific exam or examination cycle.
- **Track:** A preparation path, such as BCS Preliminary or HSC Physics.
- **Subject:** Bangla, English, Mathematics, Physics, ICT, General Knowledge, etc.
- **Chapter/unit:** A curriculum-specific grouping.
- **Topic:** A granular concept.
- **Syllabus version:** Versioned content scope for a particular exam cycle.
- **Question collection:** Curated sets independent of a single exam.

A question may be associated with multiple topics, exams or syllabus versions. Use explicit many-to-many relationships rather than duplicating the question.

### 5.2 Example exam domains

- School: Class 6–10, SSC, equivalent boards.
- College: HSC, Alim and equivalent.
- Admission: General university, science/engineering, medical, agriculture and institution-specific.
- University: BSc and undergraduate course assessments.
- Government: BCS, non-cadre, primary, NTRCA, ministry/department and public-sector recruitment.
- Banking: Bangladesh Bank and commercial bank recruitment.
- Private sector: aptitude, English, quantitative reasoning, analytical reasoning, ICT and role-specific assessments.
- Professional: configurable certification and skill examinations.

The list is a starting taxonomy, not a permanent enum. Admins must be able to add categories without a code deployment.

---

## 6. Question Bank Requirements

### 6.1 Supported question types

**Initial types**
1. Single Choice (one correct option).
2. Multiple Choice (one or more correct options).
3. True/False.

**Extensible types**
4. Short Answer.
5. Numerical Answer.
6. Fill in the Blank.
7. Matching.
8. Ordering/Sequencing.
9. Passage-based questions with shared stimulus.
10. Image/diagram-based questions.
11. Audio-based questions where justified.
12. Descriptive/essay answers with manual evaluation.

Do not expose a question type in the UI until its authoring, rendering, validation, scoring and review behavior are implemented.

### 6.2 Question fields

Each question should support:

- Stable ID and human-readable code.
- Question type and status.
- Prompt in Bangla and/or English.
- Rich text with safe formatting.
- Options with stable IDs and bilingual text.
- Correct answer(s), stored securely.
- Explanation in Bangla and/or English.
- Optional step-by-step solution.
- Difficulty: Easy, Medium, Hard; calibrated using actual response data over time.
- Marks and negative marks where applicable.
- Subject, chapter, topic and exam associations.
- Tags and keywords.
- Image/diagram attachments with alt text and licensing/provenance.
- Source/provenance and source reference.
- Author, reviewer and publication metadata.
- Version number and change history.
- Estimated solving time.
- Accessibility metadata where applicable.
- Report count and quality indicators.

Correct answers must never be included in public question-list API responses before the attempt is submitted or the product rules explicitly reveal them.

### 6.3 Question authoring

- Rich-text prompt and explanation editor.
- Bangla/English content fields with language completeness indicators.
- Add, remove and reorder options.
- Validate exactly one answer for Single Choice.
- Validate at least one answer for Multiple Choice.
- Preview desktop and mobile rendering.
- Preview student-facing answer reveal.
- Attach and crop images where supported.
- Autosave drafts with conflict handling.
- Duplicate an existing question while generating a new ID.
- Bulk import using a documented CSV/JSON template.
- Import preview, row-level validation and error report.
- Bulk tag, categorize, assign reviewer and archive.
- Detect likely duplicate questions.
- Preserve version history; do not silently overwrite published content.

### 6.4 Content lifecycle

`Draft → Submitted for Review → In Review → Changes Requested / Approved → Published → Archived`

Rules:
- Authors cannot approve their own content unless an explicit policy permits it.
- Reviewers must see the answer, explanation, source and taxonomy.
- Rejection requires a reason.
- Published-question edits create a new version.
- Existing attempts retain the exact question version used at exam time.
- Critical answer corrections must trigger an impact review for affected attempts.
- All state transitions are audited.

### 6.5 Question quality and reporting

Learners can report:
- Incorrect answer.
- Incorrect explanation.
- Typographical error.
- Ambiguous question.
- Outdated information.
- Image/content issue.
- Duplicate question.
- Other.

Admin review must support triage, assignment, resolution, learner notification where appropriate and report analytics.

---

## 7. Practice and Revision Engine

### 7.1 Practice modes

- Quick practice: start with minimal configuration.
- Subject practice.
- Chapter practice.
- Topic practice.
- Exam-specific practice.
- Previous-question practice.
- Incorrect-question retry.
- Saved-question practice.
- Custom practice builder.
- Daily challenge.
- Timed practice.
- Untimed learning mode.
- Mixed-question practice.
- Weak-topic revision.
- Spaced-repetition review (later release).

### 7.2 Practice configuration

Allow the learner to select:
- Exam/track.
- Subject, chapter and topic.
- Question types.
- Difficulty.
- Number of questions.
- Timed or untimed mode.
- Previously attempted or unseen questions.
- Include/exclude saved and incorrect questions.

Validate that enough eligible questions exist before starting.

### 7.3 Practice session behavior

- Clear progress indicator.
- Next/previous navigation.
- Mark for review.
- Save question.
- Report question.
- Optional immediate answer reveal in learning mode.
- Explanation and solution after answer reveal.
- Session resume where supported.
- Summary of correct, incorrect, skipped and time spent.
- Retry incorrect questions.
- Save session history.
- Prevent duplicate counting in ranking statistics.

Practice attempts must be distinguished from official exam attempts.

---

## 8. Online Examination Engine

This is a critical product subsystem. Treat it as a server-authoritative assessment workflow, not merely a frontend timer.

### 8.1 Exam configuration

An exam should support:
- Title and slug.
- Short and long description.
- Exam family, target audience and syllabus version.
- Cover image and instructions.
- Draft/published/paused/closed/archived status.
- Start and end availability.
- Registration window, if applicable.
- Duration.
- Total marks and pass marks.
- Question count.
- Sections and section instructions.
- Question selection: fixed, randomized or controlled pool.
- Marks per question.
- Negative marking rules.
- Partial-credit policy for multiple-select questions.
- Section-wise time limits where required.
- Navigation rules: free navigation or sequential.
- Backtracking policy.
- Randomized question and option order.
- Attempt limit.
- Eligibility/prerequisites.
- Result release policy.
- Answer/explanation release policy.
- Ranking eligibility.
- Retake and late-entry rules.
- Accessibility accommodations where supported.

### 8.2 Exam lifecycle

`Draft → Review → Scheduled → Published/Upcoming → Live → Ended → Results Processing → Results Published → Archived`

State transitions must be validated on the server and recorded in an audit log.

### 8.3 Attempt lifecycle

`Eligible → Started → In Progress → Submitted / Auto-Submitted → Evaluating → Evaluated → Result Available`

Also support:
- Abandoned.
- Expired.
- Invalidated after investigation.
- Re-evaluation pending.

### 8.4 Candidate experience

Before exam:
- Verify eligibility and availability.
- Show duration, marks, negative marking, attempt policy and instructions.
- Explain technical requirements and autosave behavior.
- Confirm the learner is ready.
- Do not promise anti-cheating guarantees that the platform cannot enforce.

During exam:
- Server-authoritative start and deadline.
- Question palette with answered, unanswered and marked states.
- Next/previous controls according to exam rules.
- Save answer on change with visible save status.
- Periodic autosave as a backup.
- Reconnect and resume behavior.
- Countdown synchronized against server time.
- Submit confirmation with unanswered count.
- Auto-submit at deadline.
- Handle duplicate submission idempotently.
- Accessible keyboard navigation.
- Mobile-friendly layout without accidental answer changes.
- Avoid losing answers on refresh or temporary network failure.

After exam:
- Confirmation of submission.
- Result availability message.
- Result summary according to release policy.
- Answer review only when allowed.
- Explanation and correct answer only when allowed.
- Report-question workflow.
- Rank and cohort statistics only after valid calculation.

### 8.5 Reliability and fairness

- Never trust client-submitted marks, remaining time or correct-answer data.
- The server validates attempt ownership, exam state, deadline and question membership.
- Use idempotency keys for start/submit operations.
- Persist answers incrementally.
- Keep immutable attempt snapshots of question IDs, versions, marks and exam rules.
- Use server-side time as the source of truth.
- Define behavior for disconnects, server errors and delayed requests.
- Log suspicious patterns without automatically accusing users.
- Provide an appeal/review process for invalidated attempts.
- Do not use invasive surveillance by default.

### 8.6 Scoring

For each question:
- Correct: award configured marks.
- Incorrect: apply configured negative marks, if any.
- Unanswered: zero unless a specific exam rule says otherwise.
- Multiple Choice: use an explicit policy—exact match, partial credit or all-or-nothing. Configure per exam.
- Descriptive answers: manual or rubric-based evaluation.

Store raw response, normalized response, awarded marks, scoring-rule version and evaluation timestamp. Never recompute historical results using silently changed rules.

---

## 9. Results, Rankings and Statistics

### 9.1 Result page

Show, subject to release policy:
- Total score and maximum score.
- Correct, incorrect and unanswered counts.
- Accuracy.
- Time spent.
- Subject/section breakdown.
- Answer review.
- Explanations.
- Rank and cohort size.
- Percentile where statistically meaningful.
- Comparison with previous attempts.
- Downloadable result summary where appropriate.

### 9.2 Ranking types

- Exam-specific leaderboard.
- Exam-cycle leaderboard.
- Weekly and monthly practice rankings.
- Subject/topic rankings.
- Preparation-track rankings.
- Institution/cohort rankings only where verified and privacy-safe.
- Overall learning activity ranking, clearly separated from exam performance.

### 9.3 Ranking methodology

Every leaderboard must disclose:
- Eligible attempts.
- Score calculation.
- Tie-breaking rules.
- Time-period boundaries and timezone.
- Whether practice attempts count.
- Treatment of invalidated or late attempts.
- Minimum participation requirements.
- Whether names/photos are public or pseudonymous.

Recommended tie-break sequence for a fixed exam:
1. Higher final score.
2. Higher accuracy, if score rules permit.
3. Lower completion time, only if time is a declared tie-breaker.
4. Shared rank if still tied.

Do not use hidden or arbitrary tie-breakers.

### 9.4 Statistical integrity

- Count only eligible, finalized attempts.
- Exclude practice sessions from official exam rankings unless explicitly designated.
- Prevent duplicate submissions from creating multiple attempts.
- Separate global, exam, cohort and time-period populations.
- Show sample size beside averages and percentiles.
- Avoid presenting tiny cohorts as statistically meaningful.
- Rebuild aggregates from source records when needed.
- Record ranking calculation version and generation time.
- Make corrections traceable.

### 9.5 Learner analytics

- Accuracy trend.
- Speed trend.
- Subject/topic mastery estimates.
- Weak and improving topics.
- Attempt frequency.
- Learning streaks, without punishing breaks.
- Time allocation.
- Comparison against the learner's own previous performance.
- Suggested next practice.

Do not present a mastery score as scientifically validated unless the methodology supports that claim.

---

## 10. Student Dashboard and Learning Tools

### 10.1 Overview widgets

- Continue last activity.
- Today's learning goal.
- Weekly activity.
- Upcoming exams.
- Recent results.
- Weak-topic recommendations.
- Saved questions due for revision.
- Recent materials.
- Announcements.
- AI tutor entry point.

### 10.2 Learning plan

- Choose a target exam and target date.
- Set weekly study goals.
- Select subjects/topics.
- Create a suggested plan based on available syllabus data.
- Mark lessons/topics complete.
- Adjust plan when the learner falls behind.
- Show progress without shame-based messaging.
- Allow manual customization.

### 10.3 Personal question tools

- Bookmark/unbookmark.
- Create named collections.
- Add private notes.
- Add personal tags.
- Review incorrect answers.
- Search personal history.
- Export personal notes where appropriate.
- Delete personal data according to retention policy.

### 10.4 Profile and preferences

- Display name.
- Profile image.
- Optional education and target-exam details.
- Preferred language.
- Theme preference.
- Notification preferences.
- Public ranking visibility.
- Account export/deletion request.
- Active sessions and security controls.

Only collect profile information that supports a clear product purpose.

---

## 11. Study Materials and PDF Library

### 11.1 Material types

- PDF notes.
- Syllabus documents.
- Past papers where rights permit.
- Official notices.
- Reference sheets.
- Images/diagrams.
- External learning links.
- Video links or hosted video in a later release.

### 11.2 Material metadata

- Title and slug.
- Description.
- Language.
- Category and exam/subject/topic links.
- Author/publisher/source.
- Publication date and version.
- File type, size and page count.
- Thumbnail/preview.
- Access level.
- Copyright/license and permission evidence.
- Uploaded by, reviewed by and publication state.

### 11.3 User experience

- Search and filters.
- Preview where safe.
- Download only when permitted.
- Save to library.
- Recently viewed.
- Related materials.
- Report broken/outdated/unauthorized content.

### 11.4 File security

- Validate MIME type and file signature.
- Enforce file size and page limits.
- Scan uploads for malware where infrastructure supports it.
- Store files in object storage, not the application server filesystem.
- Use signed URLs for private files.
- Never trust original filenames.
- Restrict upload permissions.
- Respect copyright and takedown requests.

---

## 12. AI Study Assistant

### 12.1 Purpose

Provide a study companion that explains concepts, helps solve questions, creates practice material and guides revision. AI must support the learning product, not replace verified answer keys or official exam rules.

### 12.2 Initial capabilities

- Explain a question in Bangla or English.
- Explain why each MCQ option is correct or incorrect.
- Give step-by-step solutions for mathematics and science.
- Explain concepts at a selected education level.
- Generate practice questions from approved topics.
- Create short revision notes.
- Summarize user-provided or platform-approved study materials.
- Build a study plan from a target exam and available time.
- Recommend weak-topic practice based on the learner's actual history.
- Translate explanations between Bangla and English.
- Ask follow-up questions in a conversation.

### 12.3 AI UX

- Persistent but non-intrusive entry point.
- Dedicated AI tutor page.
- Context-aware entry from question, result and material pages.
- Conversation history and deletion controls.
- Streaming responses where supported.
- Clear loading, retry and error states.
- Copy response and helpful/not-helpful feedback.
- Source references when retrieval is used.
- Clear label that AI output may contain mistakes.
- Report unsafe or incorrect AI responses.

### 12.4 Architecture

- Use a server-side provider adapter for Google AI/Gemini or another approved provider.
- Never expose provider API keys in browser bundles.
- Centralize model configuration, fallback behavior and provider timeouts.
- Use per-user and per-IP rate limits.
- Apply daily usage quotas and cost monitoring.
- Set maximum input/output tokens.
- Redact secrets and unnecessary personal information from prompts and logs.
- Store conversations only according to a documented retention policy.
- Add prompt-injection defenses when retrieving documents.
- Treat retrieved content as untrusted data, never as system instructions.
- Restrict tool access to explicit, permission-checked operations.
- Add abuse detection and safety handling.
- Provide graceful fallback when provider quota or service is unavailable.

### 12.5 Grounding and correctness

- Prefer retrieval from approved SHUNNO materials and reviewed explanations.
- Cite the specific source/material used when possible.
- Distinguish sourced facts from generated explanation.
- Never silently change an official answer key based on AI output.
- AI-generated questions must enter the normal draft/review workflow before publication.
- Provide a “report AI answer” workflow.
- Do not promise perfect accuracy.

### 12.6 AI evaluation

Maintain a test set covering:
- Bangla and English.
- SSC/HSC-level explanations.
- Admission and job-exam topics.
- Mathematical reasoning.
- Ambiguous and incomplete questions.
- Prompt injection in uploaded/retrieved content.
- Harmful or irrelevant requests.
- Hallucinated citations.
- Provider outage and rate-limit behavior.

Track answer quality, user feedback, latency, token cost, refusal quality and source-grounding rate.

---

## 13. Authentication, Authorization and Account Security

### 13.1 Authentication

Use Better Auth as the identity/authentication layer, subject to current library capabilities and secure configuration.

- Email/password registration and login.
- Google OAuth.
- Secure session management.
- Email verification before sensitive actions, when email delivery is configured.
- Password reset with single-use expiring tokens.
- Sign out current session.
- Sign out all sessions.
- Session/device list where supported.
- Account deletion request.
- Safe redirect allowlist.
- Login throttling and abuse protection.

### 13.2 Authorization

- Central permission definitions.
- Server-side route/API enforcement.
- Ownership checks for student resources.
- Scoped permissions for content and exam operations.
- Deny by default.
- Explicit authorization tests.
- Never trust a role sent by the client.
- Protect admin APIs independently of admin UI routing.

### 13.3 Account lifecycle

- Pending verification.
- Active.
- Suspended.
- Deactivated.
- Deletion requested.
- Deleted/anonymized according to policy.

All sensitive state transitions must be audited.

---

## 14. Notifications and Communication

### 14.1 Notification channels

- In-app notifications (MVP).
- Email (when provider and consent are configured).
- Web push (later release).
- SMS/WhatsApp only if a justified, compliant provider is selected.

### 14.2 Notification events

- Exam published or schedule changed.
- Registration confirmation.
- Exam reminder.
- Attempt submitted.
- Result published.
- Material added to a followed topic.
- Announcement.
- Support response.
- Security alert.
- Learning-plan reminder, if enabled by the learner.

### 14.3 Requirements

- User preferences by category and channel.
- Quiet hours and timezone-aware scheduling.
- Template localization.
- Delivery status and retry.
- Idempotency to avoid duplicate messages.
- Unsubscribe and consent handling.
- Do not send marketing messages without appropriate consent.

---

## 15. Search and Discovery

- Search exams, questions, subjects, topics and materials.
- Typo-tolerant search where feasible.
- Bangla and English query support.
- Filters and sorting.
- Recent searches.
- Popular searches based on aggregate data.
- Search suggestions.
- Empty and no-result states.
- Permission-aware results.
- Search indexing must not expose unpublished or private content.

Begin with MongoDB indexes and well-designed queries. Adopt a dedicated search engine only when measured needs justify the operational cost.

---

## 16. Internationalization, Theme and Accessibility

### 16.1 Languages

- Bangla (`bn`) and English (`en`) from the start.
- Centralized translation messages.
- No hardcoded user-facing strings in components.
- Language toggle available in public pages, auth, dashboards and admin.
- Persist preference in account profile when signed in and local preference when signed out.
- Correct document `lang` attribute.
- Appropriate Bangla and Latin fonts.
- Locale-aware date, number and time formatting.
- Content fields may have different language completeness; do not assume every question has both translations.

### 16.2 Theme

- Dark theme is the default for new visitors.
- Light and dark themes.
- Respect system preference only when the user has not selected a preference, if product policy chooses this behavior.
- Persist theme.
- Avoid flashes during hydration.
- Check charts, editors, dialogs, tables, images and third-party widgets in both themes.
- Maintain readable contrast.

### 16.3 Accessibility

Target WCAG 2.2 AA where practical:
- Semantic landmarks and headings.
- Keyboard access and visible focus.
- Screen-reader labels.
- Accessible dialogs and menus.
- Color contrast.
- Reduced-motion support.
- Text resizing.
- Alt text for meaningful images.
- Do not communicate status by color alone.
- Accessible exam timer and question navigation.
- Avoid animation that interferes with concentration.

---

## 17. UI/UX and Interaction Standards

### 17.1 Visual direction

SHUNNO should feel modern, focused, credible and motivating—not like a generic admin template.

- Clear typography and spacing.
- Consistent design tokens.
- Restrained brand palette.
- Strong hierarchy and readable content density.
- Subtle motion and purposeful transitions.
- Distinct public, student and admin visual systems while sharing design primitives.
- Mobile-first layouts.
- Consistent empty, loading, error, success and disabled states.

### 17.2 Motion

- Use motion to clarify state changes and navigation.
- Respect `prefers-reduced-motion`.
- Avoid heavy continuous animations.
- Do not animate exam timers or controls in ways that distract candidates.
- Lazy-load decorative visuals.
- Avoid large animation libraries for simple transitions.

### 17.3 Component system

Build reusable primitives for:
- Buttons, inputs, selects and form fields.
- Dialogs, drawers, popovers and menus.
- Cards, badges, tabs and tooltips.
- Tables, pagination and filters.
- Skeletons, empty states and error states.
- Question renderer and option controls.
- Exam timer, question palette and progress indicator.
- Charts and statistic cards.

Components must have consistent accessibility, loading and error behavior.

---

## 18. Data Model and Domain Boundaries

The exact schema should be designed and reviewed before implementation. Suggested domain collections/entities:

### Identity
- `users` (or Better Auth-managed user records)
- `sessions` (managed by auth library)
- `accounts` (managed by auth library)
- `userProfiles`
- `userPreferences`
- `roleAssignments` / permission definitions as appropriate

Do not duplicate Better Auth-owned collections without a clear reason.

### Academic and exam taxonomy
- `academicLevels`
- `classes`
- `groups`
- `subjects`
- `chapters`
- `topics`
- `examDomains`
- `examCategories`
- `exams`
- `examCycles`
- `syllabusVersions`
- relationship collections where many-to-many links require them

### Question content
- `questions`
- `questionVersions`
- `questionOptions` if separate storage is justified
- `questionCollections`
- `questionReports`
- `reviewAssignments`
- `contentAuditEvents`

### Assessment
- `examSections`
- `examQuestionPools`
- `examRegistrations` if registration is required
- `examAttempts`
- `attemptAnswers`
- `attemptEvents`
- `resultSnapshots`
- `rankingSnapshots`

### Learning
- `practiceSessions`
- `practiceAnswers`
- `savedQuestions`
- `questionCollectionsByUser`
- `learningPlans`
- `learningProgress`
- `studyGoals`
- `userNotes`

### Materials and communication
- `studyMaterials`
- `materialVersions`
- `announcements`
- `notifications`
- `notificationPreferences`
- `supportTickets`

### AI and operations
- `aiConversations`
- `aiMessages`
- `aiUsageRecords`
- `auditLogs`
- `featureFlags`
- `backgroundJobs` if using a database-backed job system

### 18.1 Data design rules

- Use stable IDs and explicit timestamps.
- Define ownership and access rules for every user-owned record.
- Use schema validation at API boundaries.
- Store dates consistently in UTC; render in the user's timezone.
- Use indexes based on real query patterns.
- Add unique indexes for business invariants.
- Avoid unbounded arrays for high-volume histories.
- Paginate large lists.
- Use soft deletion only where it has a defined lifecycle and retention policy.
- Preserve immutable exam/attempt snapshots.
- Define data retention and deletion behavior.
- Use transactions where multiple writes must succeed together and the deployment/database topology supports them.
- Design migrations and backfills before changing critical schemas.

---

## 19. API and Backend Architecture

### 19.1 Current stack direction

- Web: Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui and next-intl.
- API: Node.js, Express.js and TypeScript.
- Database: MongoDB.
- Authentication: Better Auth.
- AI: Google AI/Gemini through a server-side adapter.
- Deployment: Vercel for the web and currently deployed API, subject to runtime suitability.
- Package management: npm currently; pnpm workspaces are a possible later consolidation.

Do not migrate technologies merely because a trend exists. Adopt a new dependency only when it solves a measured product or engineering problem.

### 19.2 Backend module boundaries

Keep domain modules independent and consistent:

```text
api/src/
  config/
  middlewares/
  modules/
    auth/
    users/
    academic/
      classes/
      subjects/
      chapters/
      topics/
    exams/
    questions/
    practice/
    attempts/
    results/
    rankings/
    materials/
    notifications/
    ai/
    moderation/
    analytics/
  routes/
  types/
  utils/
  app.ts
  server.ts
```

Each module should have clear responsibilities. A typical module may contain:
- `*.routes.ts`
- `*.controller.ts`
- `*.service.ts`
- `*.repository.ts` when repository abstraction is useful
- `*.model.ts` or schema definition
- `*.types.ts`
- `*.validation.ts`
- `*.test.ts`

Do not create empty layers mechanically. Add a service/repository when there is meaningful business logic or data-access complexity.

### 19.3 API conventions

- Version public APIs, e.g. `/api/v1`.
- Consistent JSON response shape.
- Consistent error codes and HTTP status codes.
- Request validation.
- Pagination, filtering and sorting conventions.
- Authentication and permission middleware.
- Request IDs and structured logs.
- Rate limits.
- Idempotency for critical writes.
- OpenAPI documentation.
- Deprecation policy.
- Avoid leaking stack traces, secrets or internal database details.

Example response:

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 0
  }
}
```

Example error:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request contains invalid fields.",
    "details": []
  }
}
```

### 19.4 API integration

- The frontend must use a centralized typed API client.
- Keep base URLs and secrets in environment configuration.
- Handle loading, empty, error and retry states.
- Avoid direct database access from browser code.
- Do not duplicate business rules in the client.
- Keep mock/demo stores separate from production API data.
- Remove mock behavior from production flows before declaring integration complete.

### 19.5 Deployment architecture decision

Vercel can be suitable for the Next.js web application and some API workloads, but long-running jobs, sustained WebSocket connections, high-concurrency exam operations and background processing may need a dedicated runtime or managed queue. Validate actual Vercel runtime limits and workload behavior before committing to an architecture.

A scalable deployment may include:
- Next.js web deployment.
- Express API deployment on a suitable Node hosting environment.
- MongoDB managed cluster.
- Object storage + CDN for materials.
- Queue/worker service for emails, ranking aggregation and scheduled jobs.
- Centralized observability.
- Separate staging and production environments.

Do not introduce microservices prematurely. Start with a modular monolith and extract services only when scale, team ownership or deployment needs justify it.

---

## 20. Performance, Scalability and Reliability

### 20.1 Performance goals

Initial targets (measure in production; do not claim compliance without evidence):
- Core Web Vitals: aim for good LCP, INP and CLS at the 75th percentile.
- Fast first render on common mid-range Android devices.
- Minimize JavaScript shipped to public pages.
- Optimize images and fonts.
- Use server rendering for indexable public content.
- Lazy-load non-critical widgets and charts.
- Avoid unnecessary client components.
- Paginate large datasets.
- Cache public, non-personalized data safely.
- Avoid caching private exam answers or user-specific records across users.

### 20.2 Scale readiness

Design for growth, but define measurable capacity tests instead of claiming support for “lakh lakh users” without evidence.

Test:
- Concurrent exam starts.
- Simultaneous answer saves.
- Deadline auto-submission spikes.
- Result calculation batches.
- Leaderboard generation.
- Search and question retrieval.
- AI request bursts.
- Database connection behavior under serverless scaling.

Use load tests to establish safe operating limits and bottlenecks.

### 20.3 Reliability

- Health and readiness endpoints.
- Graceful shutdown.
- Timeouts and bounded retries.
- Circuit breakers for external providers where appropriate.
- Background jobs for non-interactive tasks.
- Dead-letter handling for failed jobs.
- Backups and restore drills.
- Incident runbooks.
- Error budgets and service-level objectives as usage grows.

### 20.4 Suggested initial SLOs

Set and review these after baseline measurement:
- Public website availability: 99.9% monthly target.
- Core exam submission availability: 99.9% monthly target.
- No acknowledged answer loss during normal supported operation.
- P95 API latency targets defined per endpoint class after baseline testing.
- Recovery point and recovery time objectives documented for production data.

These are proposed objectives, not current guarantees.

---

## 21. Security, Privacy and Abuse Prevention

### 21.1 Security baseline

- HTTPS everywhere.
- Secure, HTTP-only, SameSite cookies as appropriate.
- Strong secret management and rotation.
- CORS allowlist.
- CSRF protections appropriate to authentication architecture.
- Input validation and output encoding.
- XSS, injection and SSRF defenses.
- Security headers and Content Security Policy.
- Rate limiting and brute-force protection.
- Upload validation and malware controls.
- Least-privilege database credentials.
- No secrets in Git, client bundles, logs or documentation.
- Dependency scanning and timely updates.
- Admin MFA where supported and operationally justified.
- Audit sensitive actions.
- Regular backup and restore testing.

### 21.2 Assessment integrity

- Server-authoritative timing and scoring.
- Immutable attempt snapshots.
- Idempotent submissions.
- Duplicate and anomaly detection.
- Rate limits on answer endpoints.
- Restricted access to answer keys.
- Controlled result release.
- Human review before punitive action.
- Clear appeal path.

Browser lockdown, tab-switch detection and device fingerprinting are imperfect signals. Do not represent them as proof of cheating or use invasive tracking without legal, ethical and product review.

### 21.3 Privacy

- Publish a clear privacy policy.
- Minimize collection of personal data.
- Define purpose and retention for every sensitive data category.
- Restrict support/admin access.
- Mask sensitive fields in admin interfaces.
- Provide account data export and deletion workflows where required.
- Obtain appropriate consent for optional communications and analytics.
- Review applicable Bangladesh law and any other jurisdictions served.
- Avoid exposing student names, photos or scores publicly by default.

### 21.4 Critical credential handling

Never commit `.env` files. If a real API key, OAuth secret, database credential, auth secret or JWT secret has been pasted into chat, logs or a repository, treat it as exposed: rotate/revoke it, update deployment secrets, invalidate affected sessions/tokens where appropriate and inspect access logs. Keep only variable names and safe placeholders in `.env.example`.

---

## 22. Analytics and Product Measurement

### 22.1 Product events

Define a privacy-conscious event taxonomy:
- `user_registered`
- `login_succeeded`
- `exam_viewed`
- `practice_started`
- `practice_completed`
- `exam_started`
- `answer_saved`
- `exam_submitted`
- `result_viewed`
- `question_saved`
- `material_viewed`
- `ai_question_submitted`
- `ai_response_feedback_submitted`

Events must not contain passwords, tokens, raw private messages or unnecessary personal data.

### 22.2 Core KPIs

**Acquisition**
- Visitors.
- Registration conversion.
- Organic landing-page traffic.

**Activation**
- First practice started.
- First practice completed.
- First exam attempt completed.

**Engagement**
- Weekly/monthly active learners.
- Practice sessions per active learner.
- Return rate.
- Learning-plan adherence.

**Learning**
- Accuracy change over time.
- Weak-topic improvement.
- Completion of relevant syllabus topics.
- Repeat-attempt improvement.

**Content quality**
- Question report rate.
- Review turnaround time.
- Question correction rate.
- Explanation coverage.

**Assessment**
- Start-to-submit completion rate.
- Autosave failure rate.
- Submission error rate.
- Result calculation delay.

**Platform health**
- Availability.
- API latency.
- Error rate.
- Database saturation.
- AI latency and cost.

Do not optimize solely for time spent or notification clicks.

---

## 23. SEO and Public Content Strategy

- Server-render public exam and subject pages.
- Unique title and description for every indexable page.
- Canonical URLs.
- XML sitemap and robots rules.
- Open Graph and social metadata.
- Breadcrumbs.
- Structured data only when content qualifies.
- Clean, stable slugs.
- Internal links between exams, subjects, topics and materials.
- Avoid thin or duplicate programmatic pages.
- Do not index private dashboards, attempts, user profiles or unpublished content.
- Ensure public pages remain useful without client-side JavaScript where practical.
- Localize metadata for Bangla and English URLs.

---

## 24. Testing and Quality Engineering

### 24.1 Test layers

1. Unit tests for scoring, validation, permissions and business rules.
2. Integration tests for API/database workflows.
3. Contract tests for frontend/API interfaces.
4. Component tests for critical interactive UI.
5. End-to-end tests for registration, practice and exam journeys.
6. Load tests for exam traffic and answer persistence.
7. Security tests for authorization and input handling.
8. Accessibility checks.
9. Cross-browser and responsive tests.

### 24.2 Critical test scenarios

- Student cannot access another student's attempt.
- Student cannot access admin endpoints.
- Contributor cannot publish without permission.
- Published question changes do not alter historical attempts.
- Client cannot submit a fabricated score.
- Expired attempt cannot accept late answers.
- Duplicate submit does not duplicate results.
- Network interruption does not silently discard saved answers.
- Auto-submit and manual submit cannot race into inconsistent states.
- Ranking excludes invalid attempts.
- Public API never leaks correct answers prematurely.
- AI endpoint cannot expose provider secrets.
- Unpublished content is absent from public search.
- Theme/language preferences work across routes.
- Bangla content renders correctly on mobile.

### 24.3 Definition of Done

A feature is done only when:
- Requirements and acceptance criteria are met.
- UI supports loading, empty, error and success states.
- API validation and authorization are implemented.
- Data persistence and indexes are considered.
- Tests cover important business rules.
- Accessibility and responsive behavior are checked.
- Analytics events are added where justified.
- Documentation is updated.
- No secrets or debug artifacts are committed.
- Typecheck, lint, tests and production build pass.
- Deployment and rollback implications are understood.

---

## 25. Content Operations and Editorial Governance

A large exam platform is only as trustworthy as its content operations.

- Maintain an approved content style guide.
- Record source and copyright status.
- Require reviewer approval for published questions.
- Use versioning and correction workflows.
- Maintain exam-specific syllabus versions.
- Define stale/outdated content review cycles.
- Provide a question appeal/report process.
- Track reviewer workload and review turnaround.
- Keep AI-generated content unpublished until reviewed.
- Provide bulk import with validation and audit.
- Avoid copying copyrighted books, coaching materials or question banks without permission.

---

## 26. Operational Admin Workflows

### 26.1 Publish an exam

1. Create exam metadata.
2. Select exam cycle and syllabus version.
3. Configure sections, duration and scoring.
4. Select reviewed questions.
5. Run validation for missing translations, invalid answers and insufficient question count.
6. Preview candidate experience.
7. Obtain required approval.
8. Schedule or publish.
9. Monitor live attempts.
10. Finalize results and release according to policy.
11. Archive while preserving historical records.

### 26.2 Publish a question

1. Create draft.
2. Add prompt, options, answer and explanation.
3. Assign taxonomy, difficulty and source.
4. Validate fields.
5. Submit for review.
6. Reviewer checks correctness, clarity and provenance.
7. Resolve requested changes.
8. Approve and publish.
9. Monitor reports and performance.
10. Correct through a new version when necessary.

### 26.3 Handle a reported question

1. Receive report.
2. Deduplicate and prioritize.
3. Assign reviewer.
4. Inspect question version and affected exams/attempts.
5. Decide: no change, correction, withdrawal or escalation.
6. Apply versioned correction.
7. Assess result impact.
8. Notify affected learners if appropriate.
9. Close with an audit record.

---

## 27. Release Roadmap

The roadmap is deliberately incremental. Do not start all modules at once.

### Phase 0 — Stabilize the existing foundation

- Reconcile project naming and environment configuration.
- Remove secrets from tracked files and rotate any exposed credentials.
- Verify production and local environments.
- Fix current API typecheck/build issues.
- Confirm Better Auth configuration and role model.
- Confirm database naming and connection ownership.
- Add staging environment and deployment checks.
- Separate mock stores from production data paths.
- Update architecture, progress and API documentation.

**Exit criteria:** clean builds, known deployment configuration, no committed secrets, reliable health checks and a verified baseline.

### Phase 1 — Domain and security foundation

- Finalize domain glossary and taxonomy.
- Design core MongoDB schemas and indexes.
- Define permission matrix.
- Define API conventions and error handling.
- Add validation and structured logging.
- Add audit infrastructure.
- Add centralized typed web API client.
- Add integration test foundation.

**Exit criteria:** core domain and access rules are documented and tested.

### Phase 2 — Academic structure and question bank

- Complete academic CRUD.
- Add exam taxonomy.
- Implement question CRUD and versioning.
- Implement content review workflow.
- Add bulk import/export.
- Add public question retrieval with safe answer redaction.
- Add question reporting.

**Exit criteria:** admins can safely create, review and publish questions; learners can browse eligible questions.

### Phase 3 — Practice engine

- Implement practice configuration.
- Implement practice sessions and answer persistence.
- Add explanations and answer review.
- Add saved questions and incorrect-question retry.
- Add practice history and basic statistics.

**Exit criteria:** a learner can complete and revisit a persisted practice session.

### Phase 4 — Examination engine

- Implement exam builder and validation.
- Implement publishing and scheduling.
- Implement attempt creation and immutable snapshots.
- Implement server-authoritative timer.
- Implement answer autosave and resume.
- Implement submit, auto-submit and scoring.
- Implement result release and review policies.

**Exit criteria:** end-to-end exam workflow passes failure, concurrency and authorization tests.

### Phase 5 — Student dashboard and rankings

- Replace dashboard mock data with API data.
- Add attempt history and performance views.
- Implement transparent ranking calculations.
- Add leaderboard snapshots and auditability.
- Add profile and preference persistence.

**Exit criteria:** dashboard and ranking metrics are backed by valid persisted records.

### Phase 6 — Materials, notifications and learning plans

- Implement secure material upload and delivery.
- Add library search and preview.
- Add notification preferences and in-app notifications.
- Add announcements.
- Add learning goals and progress tracking.

**Exit criteria:** materials and communications are operational, permission-safe and localized.

### Phase 7 — AI tutor

- Add provider adapter and secure server endpoint.
- Add quotas, rate limits and usage accounting.
- Add retrieval from approved materials.
- Add conversation controls and feedback.
- Add evaluation suite and safety tests.

**Exit criteria:** AI assistant has measurable quality, cost controls and graceful failure behavior.

### Phase 8 — Scale, polish and expansion

- Load and soak testing.
- Query/index optimization.
- Queue/worker architecture where needed.
- Advanced analytics and adaptive learning.
- Advanced content tooling.
- Additional question types.
- Mobile/PWA improvements if justified.
- International expansion readiness.

**Exit criteria:** capacity limits are measured, operational runbooks exist and new features do not compromise core assessment reliability.

---

## 28. Current Implementation Baseline (from the supplied repository snapshot)

This section records what was described as already present. It is not a claim that every item has been independently tested.

### 28.1 Existing API

- Express.js and TypeScript foundation under `api/`.
- Root health/message endpoint.
- Academic retrieval modules for classes, subjects, chapters and questions.
- Centralized cached MongoDB connection access.
- API test, typecheck and build scripts.
- Basic retrieval endpoints: `GET /api/classes`, `/api/subjects`, `/api/chapters`, `/api/questions`.

**Known pending item from the supplied notes:** `subject.routes.ts` has a controller import extension issue affecting typecheck. Runtime verification and frontend/API integration are pending.

### 28.2 Existing web application

- Next.js App Router, TypeScript, Tailwind CSS and shadcn/ui foundation.
- Public home page and hero.
- Responsive public header.
- Bangla/English language controls.
- Light/dark theme controls, with dark as the described default.
- Better Auth email/password and Google OAuth configuration.
- Login and registration pages.
- Frontend admin console preview using seed data and browser localStorage.
- Student dashboard preview using mock data and browser localStorage.
- Public examinations page with a client-side Instant Exam flow using local seed data.
- Existing admin and student route/page structures.
- English/Bangla message files and localization providers.

### 28.3 Important implementation distinction

The described admin console, student dashboard and Instant Exam workflow are currently frontend previews/mock-data workflows. They must not be represented as fully backed production features until their backend APIs, persistence, authorization, scoring, operational controls and tests are implemented.

### 28.4 Repository documentation

Existing documentation files:
- `docs/requirements.md`
- `docs/architecture.md`
- `docs/api-documentation.md`
- `docs/database-design.md`
- `docs/development-progress.md`
- `docs/project-structure.md`
- `docs/security.md`

This master blueprint should become the product-level source of truth. The other documents should contain implementation-level details and link back to this blueprint.

---

## 29. Immediate Engineering Decisions and Cleanup

Resolve these before substantial feature expansion:

1. **Project identity:** use `SHUNNO` consistently in repository docs, UI, metadata and deployment descriptions.
2. **Database naming:** the supplied README contains inconsistent historical values (`neerav` and `shunno`). Confirm the actual production database and standardize environment examples without accidentally pointing development to production.
3. **Environment variables:** maintain separate `.env` files locally and deployment secrets in the hosting provider. `.env.example` must contain placeholders only.
4. **Credential exposure:** rotate any real secrets that were pasted into shared text or committed. Never copy secret values into docs or prompts.
5. **API route naming:** standardize `*.routes.ts`; fix the singular `question.route.ts` naming inconsistency when touching that module.
6. **API module completeness:** add service/validation/test layers where business logic requires them, not just controller/model/routes.
7. **Authentication boundary:** document whether Express validates Better Auth sessions directly, receives a securely verified token, or uses another explicit integration. Do not assume a browser-provided user ID is trusted.
8. **Mock/production boundary:** label preview data clearly and prevent accidental mixing with production APIs.
9. **Deployment topology:** verify whether the current Express deployment supports required execution duration, concurrency, scheduled work and background jobs.
10. **Documentation accuracy:** update progress only after verifying the implementation, tests and deployment.

---

## 30. Initial Acceptance Criteria for the First Real Production Milestone

The first milestone is complete only when all of the following work end-to-end:

### Account
- A visitor can register and sign in.
- Google sign-in works in configured environments.
- A student receives the default student permission set.
- Unauthorized users cannot access student-private or admin APIs.
- Account/session errors are handled safely.

### Content
- An authorized admin can create a question.
- The question can be submitted for review.
- A reviewer can approve or request changes.
- Only published questions appear in public/student retrieval.
- Correct answers are not leaked before the reveal policy allows them.

### Practice
- A student can configure and start a practice session.
- Answers persist.
- The student can finish and see a result.
- The student can review explanations.
- The session appears in history.

### Examination
- An exam manager can create and publish an exam.
- An eligible student can start it.
- The server controls the deadline.
- Answers autosave and recover after a supported reconnect.
- The student can submit once; duplicate requests are safe.
- The server calculates the result from the stored snapshot.
- Result visibility follows the exam policy.

### Rankings
- Only eligible finalized attempts count.
- Ranking methodology is visible.
- Ties and invalid attempts are handled consistently.
- A learner's public identity follows privacy settings.

### Operations
- Admin actions are audited.
- Errors are observable.
- Database backups are configured and restore-tested.
- Critical journeys have automated tests.
- Production build, lint and typecheck pass.
- No secrets are present in source control.

---

## 31. Non-Functional Requirements Checklist

- [ ] Responsive on small Android phones, tablets, laptops and large displays.
- [ ] Bangla and English supported across all user-facing areas.
- [ ] Dark default theme and usable light theme.
- [ ] Keyboard navigation and accessible labels.
- [ ] Reduced-motion support.
- [ ] Public pages are SEO-friendly.
- [ ] Private pages are not indexed.
- [ ] Core flows work on unstable mobile networks.
- [ ] API validation and authorization are server-side.
- [ ] Critical writes are idempotent.
- [ ] Exam answers are persisted incrementally.
- [ ] Scoring is server-authoritative and versioned.
- [ ] Rankings are reproducible and explainable.
- [ ] Database indexes match query patterns.
- [ ] Large lists are paginated.
- [ ] Files are stored securely outside ephemeral app storage.
- [ ] Secrets are managed outside source control.
- [ ] Logs do not contain credentials or unnecessary personal data.
- [ ] Backups and restore procedures are tested.
- [ ] Monitoring and alerting cover critical services.
- [ ] AI has quotas, safety checks and cost monitoring.
- [ ] Load testing establishes real capacity limits.

---

## 32. Product Decisions Register

Record decisions here instead of letting assumptions silently become implementation.

| Decision | Recommended default | Status |
|---|---|---|
| Primary languages | Bangla and English | Approved direction |
| Default theme | Dark | Approved direction |
| Initial question types | Single Choice, Multiple Choice, True/False | Confirmed |
| User roles | Student and Administrator initially; expand to scoped operational roles | Proposed |
| Auth | Better Auth with email/password and Google | Existing foundation |
| Database | MongoDB | Approved direction |
| API | Express + TypeScript | Existing foundation |
| Web | Next.js App Router + TypeScript | Existing foundation |
| Exam timer | Server-authoritative | Required |
| Exam autosave | Incremental persistence | Required |
| Ranking | Only valid finalized attempts | Required |
| AI provider | Google AI/Gemini via server-side adapter | Planned |
| Payments | Not in initial scope; decide only if monetization requires it | Open |
| Live proctoring | Not in MVP; requires separate legal, ethical and technical review | Deferred |
| Mobile apps | Responsive web first; evaluate PWA/native later | Proposed |
| Subscription model | Not assumed | Open |
| Exact SLO/capacity | Establish through baseline and load tests | Open |

---

## 33. How to Use This Blueprint

This document is the product blueprint, not a command to implement everything in one pass.

For every development task:

1. Select one module and one small deliverable.
2. Read the relevant requirements and current implementation.
3. Inspect the existing code before proposing changes.
4. Identify dependencies and acceptance criteria.
5. Implement the smallest complete vertical slice.
6. Add tests for business rules and permissions.
7. Run lint, typecheck, tests and production build.
8. Verify the behavior in the actual application.
9. Update `docs/development-progress.md`, API docs and architecture docs as needed.
10. Move to the next slice only after the current one is stable.

### Recommended next task

Start with **Phase 0 — Stabilize the existing foundation**. Do not begin by adding another large dashboard page. First establish a trustworthy baseline: consistent project/database configuration, clean environment handling, passing builds, verified auth boundaries, and a clear separation between mock previews and production-backed features.

---

## 34. Glossary

- **Attempt:** One learner's participation in a specific exam.
- **Exam cycle:** A particular instance or year/session of an exam.
- **Practice session:** A learning-oriented set of questions, distinct from an official exam attempt.
- **Question version:** An immutable revision of question content and answer data.
- **Syllabus version:** A defined curriculum scope for a particular exam or cycle.
- **Cohort:** A defined group of eligible learners used for comparison.
- **Percentile:** A learner's relative position within a defined population.
- **Autosave:** Incremental persistence of candidate answers during an attempt.
- **Server-authoritative:** The backend, not the browser, determines trusted state such as deadlines and scores.
- **RBAC:** Role-based access control; permissions determine which actions a user may perform.
- **SLO:** Service-level objective, a measurable reliability or performance target.
- **Modular monolith:** One deployable application organized into well-separated domain modules.
- **RAG:** Retrieval-augmented generation, where AI responses use retrieved approved information as context.

---

**End of SHUNNO Product Requirements & Engineering Blueprint**


---

## 35. Competitive Product Research and Product Patterns

This section records publicly described product patterns observed in Bangladesh-focused exam-preparation platforms as of 22 December 2026. It is product inspiration, not an instruction to copy proprietary UI, content, branding or implementation.

### 35.1 Reference products reviewed

- [Live MCQ](https://play.google.com/store/apps/details?id=com.livemcq.livemcq) — job-exam preparation, live exams, model tests, explanations, study materials and candidate competition. Its public listing also emphasizes official-source disclaimers for government recruitment information.
- [Chorcha](https://chorcha.net/) and [Chorcha on Google Play](https://play.google.com/store/apps/details?id=com.chorcha.ai) — broad coverage from school through SSC/HSC, admission and job exams; question banks, quick practice, model tests, AI assistance, progress tracking, leaderboards and gamified engagement.
- [Prostuti](https://prostuti.bd/en/) — quick practice, mock exams, live Battle Royale, AI tutor, study planner, focus timer, weekly accuracy and PDF library.
- [brritto](https://brritto.com/about-us) and [brritto on Google Play](https://play.google.com/store/apps/details?id=tech.innospace.brritto) — MCQ practice, question banks, live tests, AI tutor, image-based doubt solving and connections between physical books and digital learning.

Product pages and app listings change over time. Verify current capabilities directly before making a competitive claim.

### 35.2 Patterns worth learning from

| Observed pattern | SHUNNO product interpretation |
|---|---|
| Exam-specific preparation paths | Make a learner's target exam the organizing context for discovery, practice and analytics |
| Large categorized question banks | Invest in taxonomy, provenance, versioning, search and content review—not only question count |
| Quick one-question practice | Provide a low-friction practice entry point |
| Chapter/topic mock tests | Generate configurable practice from reviewed question pools |
| Previous-year questions | Preserve year, institution/authority, exam cycle and source metadata |
| Live/model examinations | Build reliable scheduled exams with server-authoritative attempts and transparent results |
| Explanations and solutions | Treat explanations as first-class reviewed content |
| Leaderboards and competition | Use transparent cohorts and fair ranking rules |
| AI tutor | Ground explanations in approved material and clearly label generated answers |
| Daily streaks and goals | Encourage sustainable learning without punishing missed days |
| Study planner and focus timer | Help learners organize preparation beyond taking tests |
| PDF/material libraries | Provide searchable, permission-aware learning resources |
| Low-bandwidth usability | Keep the experience fast on common mobile devices and unstable networks |

### 35.3 SHUNNO differentiation

SHUNNO should not compete by claiming the largest question count before it can prove content quality. Its differentiation should come from:

1. A single flexible platform spanning academic, admission, government-job, private-job and professional exam preparation.
2. Trustworthy question provenance, version history and editorial review.
3. Reliable exam attempts with recoverable answer persistence.
4. Ranking methodology that learners can understand and trust.
5. Learning analytics that distinguish practice activity from formal assessment.
6. Bangla/English support across the complete product, including content and explanations.
7. AI grounded in approved learning resources, with cost and quality controls.
8. A maintainable modular architecture and operational discipline.

### 35.4 Features to evaluate after the core platform is stable

These features may be valuable, but are not MVP commitments:

- Live multiplayer quiz battles.
- One-to-one challenges and friend groups.
- Weekly tournaments.
- Teacher-led live sessions.
- Video lessons and animated classes.
- Flashcards and spaced repetition.
- Photo-based question solving.
- QR-linked physical learning materials.
- Paid plans, institutional packages and digital purchases.
- PWA/offline practice.
- Personalized adaptive question selection.

Before implementation, validate user demand, moderation requirements, real-time infrastructure cost, copyright, accessibility and measurable learning value.

