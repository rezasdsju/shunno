import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ObjectId } from 'mongodb';
import {
  searchAdmin,
  searchStudent,
  type SearchDependencies,
} from '../src/modules/search/search.service.js';
import { AppError } from '../src/shared/errors.js';

type FindCall = {
  filter: Record<string, unknown>;
  sort?: Record<string, 1 | -1>;
  limit?: number;
};

function createFakeCollection(
  docs: Array<Record<string, unknown>>,
  options: {
    count?: (
      filter: Record<string, unknown>,
      docs: Array<Record<string, unknown>>,
    ) => number;
  } = {},
) {
  const calls: {
    find: FindCall[];
    count: Array<Record<string, unknown>>;
  } = { find: [], count: [] };

  const collection = {
    find(filter: Record<string, unknown>) {
      const call: FindCall = { filter };
      calls.find.push(call);
      const cursor = {
        sort(sort: Record<string, 1 | -1>) {
          call.sort = sort;
          return cursor;
        },
        limit(limit: number) {
          call.limit = limit;
          return cursor;
        },
        async toArray() {
          return docs;
        },
      };
      return cursor;
    },
    async countDocuments(filter: Record<string, unknown>) {
      calls.count.push(filter);
      return options.count ? options.count(filter, docs) : docs.length;
    },
  };

  return { collection, calls };
}

function createFakeDatabase(
  collections: Record<string, ReturnType<typeof createFakeCollection>>,
) {
  return {
    collection(name: string) {
      const entry = collections[name];
      if (!entry) {
        throw new Error(`Unexpected collection: ${name}`);
      }
      return entry.collection;
    },
  };
}

function isValidationError(error: unknown): boolean {
  return error instanceof AppError && error.code === 'VALIDATION_ERROR';
}

describe('searchAdmin', () => {
  const questionId = new ObjectId('507f1f77bcf86cd799439101');
  const subjectId = new ObjectId('507f1f77bcf86cd799439102');
  const chapterId = new ObjectId('507f1f77bcf86cd799439103');
  const classId = new ObjectId('507f1f77bcf86cd799439104');
  const studentId = new ObjectId('507f1f77bcf86cd799439105');

  function createCollections() {
    const questions = createFakeCollection([
      {
        _id: questionId,
        question: 'What does C++ (basic) refer to?',
        subjectName: 'ICT',
        chapterName: null,
        className: 'Class 9',
        difficulty: 'easy',
        status: 'published',
        code: 'ICT-001',
        updatedAt: new Date('2026-12-24T10:00:00.000Z'),
        correctAnswer: 'A programming language',
        explanation: 'C++ is a compiled programming language.',
        tags: ['programming'],
      },
    ]);
    const subjects = createFakeCollection([
      {
        _id: subjectId,
        name: 'ICT',
        code: 'ICT',
        className: 'Class 9',
        classId,
      },
    ]);
    const chapters = createFakeCollection([
      {
        _id: chapterId,
        name: 'Programming Basics',
        code: 'PROGRAMMING_BASICS',
        subjectName: 'ICT',
        subjectId,
        className: 'Class 9',
      },
    ]);
    const users = createFakeCollection([
      {
        _id: studentId,
        name: 'Rahim Uddin',
        email: 'rahim@example.com',
        role: 'student',
      },
    ]);

    return {
      questions,
      subjects,
      chapters,
      user: users,
      database: createFakeDatabase({
        questions,
        subjects,
        chapters,
        user: users,
      }),
    };
  }

  it('returns mapped questions, subjects, chapters and students with counts', async () => {
    const collections = createCollections();
    const dependencies: SearchDependencies = {
      getDatabase: async () => collections.database as never,
    };

    const result = await searchAdmin({ q: 'C++ (basic)' }, dependencies);

    assert.equal(result.data.query, 'C++ (basic)');
    assert.deepEqual(result.meta, {
      query: 'C++ (basic)',
      counts: { questions: 1, subjects: 1, chapters: 1, students: 1 },
    });

    const question = result.data.questions[0]!;
    assert.equal(question.id, questionId.toHexString());
    assert.equal(question.question, 'What does C++ (basic) refer to?');
    assert.equal(question.chapterName, null);
    assert.equal(question.code, 'ICT-001');
    assert.equal(question.updatedAt, '2026-12-24T10:00:00.000Z');
    assert.equal('correctAnswer' in question, false);
    assert.equal('explanation' in question, false);

    assert.deepEqual(result.data.subjects[0], {
      id: subjectId.toHexString(),
      name: 'ICT',
      code: 'ICT',
      className: 'Class 9',
      classId: classId.toHexString(),
    });
    assert.deepEqual(result.data.chapters[0], {
      id: chapterId.toHexString(),
      name: 'Programming Basics',
      code: 'PROGRAMMING_BASICS',
      subjectName: 'ICT',
      subjectId: subjectId.toHexString(),
      className: 'Class 9',
    });
    assert.deepEqual(result.data.students[0], {
      id: studentId.toHexString(),
      name: 'Rahim Uddin',
      email: 'rahim@example.com',
    });
  });

  it('escapes the search query, limits results and restricts students by role', async () => {
    const collections = createCollections();
    const result = await searchAdmin(
      { q: 'C++ (basic)' },
      { getDatabase: async () => collections.database as never },
    );
    assert.equal(result.meta.query, 'C++ (basic)');

    const questionCall = collections.questions.calls.find[0]!;
    assert.deepEqual(questionCall.sort, { updatedAt: -1, _id: -1 });
    assert.equal(questionCall.limit, 5);
    const patterns = (questionCall.filter.$or ?? []) as Array<
      Record<string, RegExp>
    >;
    const questionPattern = patterns.find((entry) => entry.question)?.question;
    assert.ok(questionPattern instanceof RegExp);
    assert.equal(questionPattern.test('What does C++ (basic) refer to?'), true);
    assert.equal(questionPattern.test('C++ basics only'), false);
    assert.equal(questionPattern.flags.includes('i'), true);

    const userCall = collections.user.calls.find[0]!;
    assert.equal(userCall.filter.role, 'student');
    assert.equal(userCall.limit, 5);
    assert.deepEqual(userCall.sort, { createdAt: -1 });
  });

  it('rejects missing, blank, oversized and unknown query parameters before touching the database', async () => {
    const failingDatabase = async (): Promise<never> => {
      throw new Error('database should not be queried');
    };
    const dependencies: SearchDependencies = {
      getDatabase: failingDatabase,
    };

    await assert.rejects(() => searchAdmin({}, dependencies), isValidationError);
    await assert.rejects(
      () => searchAdmin({ q: '   ' }, dependencies),
      isValidationError,
    );
    await assert.rejects(
      () => searchAdmin({ q: 'x'.repeat(101) }, dependencies),
      isValidationError,
    );
    await assert.rejects(
      () => searchAdmin({ q: 'math', page: '1' }, dependencies),
      isValidationError,
    );
  });
});

describe('searchStudent', () => {
  const userId = 'student-1';
  const classId = new ObjectId('507f1f77bcf86cd799439201');
  const subjectId = new ObjectId('507f1f77bcf86cd799439202');
  const chapterId = new ObjectId('507f1f77bcf86cd799439203');
  const questionId = new ObjectId('507f1f77bcf86cd799439204');
  const sessionId = new ObjectId('507f1f77bcf86cd799439205');
  const notificationId = new ObjectId('507f1f77bcf86cd799439206');

  function createCollections() {
    const questions = createFakeCollection(
      [
        {
          _id: questionId,
          question: 'What is speed?',
          subjectId,
          subjectName: 'Physics',
          chapterId: null,
          chapterName: null,
          classId,
          className: 'Class 9',
          difficulty: 'easy',
          marks: 1,
          status: 'published',
          correctAnswer: 'Distance divided by time',
          explanation: 'Speed equals distance over time.',
          code: 'PHY-1',
          tags: ['speed'],
        },
      ],
      {
        count: (filter) => {
          if (filter.subjectId !== undefined) {
            return String(filter.subjectId) === subjectId.toHexString() ? 3 : 0;
          }
          if (filter.chapterId !== undefined) {
            return String(filter.chapterId) === chapterId.toHexString() ? 2 : 0;
          }
          return 1;
        },
      },
    );
    const subjects = createFakeCollection([
      {
        _id: subjectId,
        name: 'Physics',
        code: 'PHY',
        className: 'Class 9',
        classId,
      },
    ]);
    const chapters = createFakeCollection([
      {
        _id: chapterId,
        name: 'Motion',
        code: 'MOTION',
        subjectName: 'Physics',
        subjectId,
        className: 'Class 9',
      },
    ]);
    const sessions = createFakeCollection([
      {
        _id: sessionId,
        ownerId: userId,
        status: 'submitted',
        submittedAt: new Date('2026-12-25T09:00:00.000Z'),
        result: {
          score: 3,
          totalMarks: 5,
          percent: 60,
          correctCount: 3,
          totalCount: 5,
        },
        questions: [
          {
            question: 'What is speed?',
            subjectName: 'Physics',
            chapterName: 'Motion',
          },
          {
            question: 'What is force?',
            subjectName: 'Physics',
            chapterName: 'Force',
          },
          {
            question: 'Another physics question',
            subjectName: 'Physics',
            chapterName: 'Motion',
          },
        ],
      },
    ]);
    const notifications = createFakeCollection([
      {
        _id: notificationId,
        userId,
        role: 'student',
        type: 'profile_updated',
        title: { en: 'Profile updated', bn: 'প্রোফাইল আপডেট' },
        body: { en: 'Saved successfully.', bn: 'সফলভাবে সংরক্ষিত।' },
        href: '/dashboard/student/profile',
        read: false,
        createdAt: new Date('2026-12-25T08:00:00.000Z'),
      },
    ]);

    return {
      questions,
      subjects,
      chapters,
      examSessions: sessions,
      notifications,
      database: createFakeDatabase({
        questions,
        subjects,
        chapters,
        exam_sessions: sessions,
        notifications,
      }),
    };
  }

  it('returns public-only questions, catalog counts, own exams and own notifications', async () => {
    const collections = createCollections();
    const result = await searchStudent(
      userId,
      { q: 'speed' },
      { getDatabase: async () => collections.database as never },
    );

    assert.equal(result.data.query, 'speed');
    assert.deepEqual(result.meta, {
      query: 'speed',
      counts: {
        questions: 1,
        subjects: 1,
        chapters: 1,
        exams: 1,
        notifications: 1,
      },
    });

    const question = result.data.questions[0]!;
    assert.deepEqual(Object.keys(question).sort(), [
      'chapterId',
      'chapterName',
      'classId',
      'className',
      'difficulty',
      'id',
      'marks',
      'question',
      'subjectId',
      'subjectName',
    ]);
    assert.equal(question.chapterId, null);
    assert.equal(question.chapterName, null);
    assert.equal(question.marks, 1);
    assert.equal('correctAnswer' in question, false);
    assert.equal('explanation' in question, false);

    assert.deepEqual(result.data.subjects[0], {
      id: subjectId.toHexString(),
      name: 'Physics',
      code: 'PHY',
      className: 'Class 9',
      classId: classId.toHexString(),
      questionCount: 3,
    });
    assert.deepEqual(result.data.chapters[0], {
      id: chapterId.toHexString(),
      name: 'Motion',
      code: 'MOTION',
      subjectName: 'Physics',
      subjectId: subjectId.toHexString(),
      className: 'Class 9',
      questionCount: 2,
    });

    assert.deepEqual(result.data.exams[0], {
      sessionId: sessionId.toHexString(),
      submittedAt: '2026-12-25T09:00:00.000Z',
      percent: 60,
      score: 3,
      totalMarks: 5,
      correctCount: 3,
      totalCount: 5,
      subjectName: 'Physics',
      chapterNames: ['Motion', 'Force'],
    });

    assert.deepEqual(result.data.notifications[0], {
      id: notificationId.toHexString(),
      type: 'profile_updated',
      title: { en: 'Profile updated', bn: 'প্রোফাইল আপডেট' },
      body: { en: 'Saved successfully.', bn: 'সফলভাবে সংরক্ষিত।' },
      href: '/dashboard/student/profile',
      read: false,
      createdAt: '2026-12-25T08:00:00.000Z',
    });
  });

  it('scopes questions to public statuses and exams/notifications to the authenticated student', async () => {
    const collections = createCollections();
    await searchStudent(
      userId,
      { q: 'speed' },
      { getDatabase: async () => collections.database as never },
    );

    const questionCall = collections.questions.calls.find[0]!;
    assert.deepEqual(questionCall.filter.status, {
      $in: ['active', 'published'],
    });
    assert.equal(questionCall.limit, 5);
    assert.deepEqual(questionCall.sort, { updatedAt: -1, _id: -1 });

    const questionPattern = (
      (questionCall.filter.$or ?? []) as Array<Record<string, RegExp>>
    ).find((entry) => entry.question)?.question;
    assert.ok(questionPattern instanceof RegExp);
    assert.equal(questionPattern.test('What is SPEED?'), true);

    const sessionCall = collections.examSessions.calls.find[0]!;
    assert.equal(sessionCall.filter.ownerId, userId);
    assert.equal(sessionCall.filter.status, 'submitted');
    assert.equal(sessionCall.limit, 5);
    assert.deepEqual(sessionCall.sort, { submittedAt: -1, _id: -1 });

    const notificationCall = collections.notifications.calls.find[0]!;
    assert.equal(notificationCall.filter.userId, userId);
    assert.equal(notificationCall.filter.role, 'student');
    assert.equal(notificationCall.limit, 5);
    assert.deepEqual(notificationCall.sort, { createdAt: -1, _id: -1 });

    const subjectCountFilter = collections.questions.calls.count.find(
      (filter) => filter.subjectId !== undefined,
    )!;
    assert.deepEqual(subjectCountFilter, {
      status: { $in: ['active', 'published'] },
      subjectId,
    });
    const chapterCountFilter = collections.questions.calls.count.find(
      (filter) => filter.chapterId !== undefined,
    )!;
    assert.deepEqual(chapterCountFilter, {
      status: { $in: ['active', 'published'] },
      chapterId,
    });
  });

  it('rejects invalid student search queries before querying the database', async () => {
    const dependencies: SearchDependencies = {
      getDatabase: async () => {
        throw new Error('database should not be queried');
      },
    };

    await assert.rejects(
      () => searchStudent(userId, {}, dependencies),
      isValidationError,
    );
    await assert.rejects(
      () => searchStudent(userId, { q: '' }, dependencies),
      isValidationError,
    );
    await assert.rejects(
      () => searchStudent(userId, { q: 'math', unknown: 'yes' }, dependencies),
      isValidationError,
    );
  });
});
