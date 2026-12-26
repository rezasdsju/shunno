import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { AdminQuestion } from '../src/modules/academic/questions/question.mapper.js';
import type { InstantExamSessionView } from '../src/modules/examinations/instant-exam.service.js';
import {
  notifyExamSubmitted,
  notifyProfileUpdated,
  notifyQuestionCreated,
} from '../src/modules/notifications/notification.events.js';
import type {
  CreateNotificationInput,
  NotificationView,
} from '../src/modules/notifications/notification.service.js';

function createRecorder() {
  const created: CreateNotificationInput[] = [];
  const create = async (
    input: CreateNotificationInput,
  ): Promise<NotificationView> => {
    created.push(input);
    return {
      id: `notification-${created.length}`,
      type: input.type,
      title: input.title,
      body: input.body,
      href: input.href ?? null,
      read: false,
      readAt: null,
      createdAt: '2026-12-25T10:00:00.000Z',
    };
  };
  const listAdmins = async () => ['admin-1', 'admin-2'];
  return { created, create, listAdmins };
}

function createSession(): InstantExamSessionView {
  return {
    id: 'session-123',
    status: 'submitted',
    durationMinutes: 5,
    durationSeconds: 300,
    startedAt: '2026-12-25T09:50:00.000Z',
    expiresAt: '2026-12-25T09:55:00.000Z',
    serverTime: '2026-12-25T10:00:00.000Z',
    questions: [],
    result: {
      score: 4,
      totalMarks: 5,
      percent: 80,
      correctCount: 4,
      totalCount: 5,
      timeSpentSeconds: 120,
      answers: [],
    },
  };
}

function createQuestion(overrides: Partial<AdminQuestion> = {}): AdminQuestion {
  return {
    id: 'question-1',
    classId: 'class-1',
    className: 'Government Job',
    subjectId: 'subject-1',
    subjectName: 'English',
    chapterId: null,
    chapterName: null,
    type: 'mcq',
    question: 'What does the idiom mean?',
    options: ['A', 'B', 'C', 'D'],
    difficulty: 'medium',
    marks: 1,
    examSources: [],
    correctIndexes: [0],
    explanation: 'An explanation.',
    status: 'published',
    tags: [],
    ...overrides,
  };
}

describe('notification events', () => {
  it('creates a result notification for the student and submission alerts for every admin', async () => {
    const recorder = createRecorder();
    const session = createSession();

    await notifyExamSubmitted(
      { userId: 'student-1', role: 'student' },
      session.id,
      session,
      {
        createNotification: recorder.create,
        listAdminUserIds: recorder.listAdmins,
      },
    );

    assert.equal(recorder.created.length, 3);
    const studentNotification = recorder.created[0]!;
    assert.equal(studentNotification.userId, 'student-1');
    assert.equal(studentNotification.role, 'student');
    assert.equal(studentNotification.type, 'exam_result');
    assert.equal(
      studentNotification.dedupeKey,
      `exam-submitted:${session.id}`,
    );
    assert.equal(studentNotification.href, '/dashboard/student/results');
    assert.match(studentNotification.body.en, /4\/5/);
    assert.match(studentNotification.body.bn, /80%/);
    assert.ok(studentNotification.body.bn.length > 0);

    const adminOne = recorder.created[1]!;
    const adminTwo = recorder.created[2]!;
    assert.deepEqual(
      recorder.created.slice(1).map((item) => item.userId),
      ['admin-1', 'admin-2'],
    );
    assert.equal(adminOne.role, 'admin');
    assert.equal(adminOne.type, 'exam_submission');
    assert.equal(
      adminOne.dedupeKey,
      `student-exam-submitted:${session.id}`,
    );
    assert.equal(adminOne.href, '/admin/results');
    assert.equal(adminTwo.userId, 'admin-2');
  });

  it('does nothing when an exam has no result yet', async () => {
    const recorder = createRecorder();
    await notifyExamSubmitted(
      { userId: 'student-1', role: 'student' },
      'session-123',
      { ...createSession(), result: undefined },
      {
        createNotification: recorder.create,
        listAdminUserIds: recorder.listAdmins,
      },
    );
    assert.equal(recorder.created.length, 0);
  });

  it('creates a profile update notification addressed to the active role', async () => {
    const recorder = createRecorder();
    await notifyProfileUpdated(
      { userId: 'student-1', role: 'student' },
      'Rahim Uddin',
      { createNotification: recorder.create },
    );
    await notifyProfileUpdated(
      { userId: 'admin-1', role: 'admin' },
      'Admin User',
      { createNotification: recorder.create },
    );

    assert.equal(recorder.created.length, 2);
    assert.equal(recorder.created[0]?.type, 'profile_updated');
    assert.equal(
      recorder.created[0]?.href,
      '/dashboard/student/profile',
    );
    assert.match(recorder.created[0]?.body.en ?? '', /Rahim Uddin/);
    assert.equal(recorder.created[1]?.role, 'admin');
    assert.equal(recorder.created[1]?.href, '/admin/profile');
  });

  it('creates question-created alerts for admins with optional chapter context', async () => {
    const recorder = createRecorder();
    await notifyQuestionCreated(createQuestion(), {
      createNotification: recorder.create,
      listAdminUserIds: recorder.listAdmins,
    });
    await notifyQuestionCreated(
      createQuestion({
        id: 'question-2',
        chapterId: 'chapter-1',
        chapterName: 'Idioms and Phrases',
        subjectId: 'subject-1',
      }),
      {
        createNotification: recorder.create,
        listAdminUserIds: recorder.listAdmins,
      },
    );

    assert.equal(recorder.created.length, 4);
    const first = recorder.created[0]!;
    assert.equal(first.type, 'question_created');
    assert.equal(first.dedupeKey, 'question-created:question-1');
    assert.equal(first.href, '/admin/questions/question-1');
    assert.match(first.body.en, /English/);
    assert.doesNotMatch(first.body.en, /Idioms/);

    const withChapter = recorder.created[2]!;
    assert.equal(withChapter.dedupeKey, 'question-created:question-2');
    assert.match(withChapter.body.en, /English \(Idioms and Phrases\)/);
  });

  it('swallows notification failures so primary actions still succeed', async () => {
    let calls = 0;
    const failingCreate = async (): Promise<NotificationView> => {
      calls += 1;
      throw new Error('database unavailable');
    };

    await notifyProfileUpdated(
      { userId: 'student-1', role: 'student' },
      'Rahim Uddin',
      { createNotification: failingCreate },
    );
    await notifyQuestionCreated(createQuestion(), {
      createNotification: failingCreate,
      listAdminUserIds: async () => {
        throw new Error('users unavailable');
      },
    });
    await notifyExamSubmitted(
      { userId: 'student-1', role: 'student' },
      'session-123',
      createSession(),
      {
        createNotification: failingCreate,
        listAdminUserIds: async () => ['admin-1'],
      },
    );

    assert.ok(calls >= 3);
  });
});
