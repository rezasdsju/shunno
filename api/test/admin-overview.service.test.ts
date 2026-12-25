import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ObjectId } from 'mongodb';
import {
  getAdminOverview,
  type AdminOverviewCollection,
  type AdminOverviewDatabase,
  type AdminOverviewDependencies,
} from '../src/modules/admin-overview/admin-overview.service.js';

function matchesFilter(
  document: Record<string, unknown>,
  filter: Record<string, unknown>,
): boolean {
  return Object.entries(filter).every(([key, expected]) => {
    const actual = document[key];
    if (
      expected &&
      typeof expected === 'object' &&
      !Array.isArray(expected) &&
      '$in' in expected
    ) {
      const values = (expected as { $in: unknown[] }).$in;
      return values.some((value) => String(value) === String(actual));
    }
    if (key === '_id') {
      return String(actual) === String(expected);
    }
    return actual === expected;
  });
}

function sortableValue(value: unknown): number | string {
  if (value instanceof Date) {
    return value.getTime();
  }
  if (typeof value === 'number') {
    return value;
  }
  return String(value ?? '');
}

function createCollection(
  docs: Array<Record<string, unknown>>,
  options: { aggregateResult?: Array<Record<string, unknown>> } = {},
): AdminOverviewCollection {
  return {
    async countDocuments(filter) {
      return docs.filter((document) => matchesFilter(document, filter)).length;
    },
    find(filter) {
      const matched = docs.filter((document) =>
        matchesFilter(document, filter),
      );
      const cursor = {
        sort(sort: Record<string, 1 | -1>) {
          matched.sort((left, right) => {
            for (const [key, direction] of Object.entries(sort)) {
              const leftValue = sortableValue(left[key]);
              const rightValue = sortableValue(right[key]);
              if (leftValue < rightValue) {
                return -1 * direction;
              }
              if (leftValue > rightValue) {
                return 1 * direction;
              }
            }
            return 0;
          });
          return cursor;
        },
        limit(count: number) {
          matched.splice(count);
          return cursor;
        },
        async toArray() {
          return matched;
        },
      };
      return cursor;
    },
    aggregate() {
      return {
        toArray: async () => options.aggregateResult ?? [],
      };
    },
  };
}

function createDatabase(
  collections: Record<string, AdminOverviewCollection>,
): AdminOverviewDatabase {
  return {
    collection(name: string) {
      const collection = collections[name];
      if (!collection) {
        throw new Error(`Unexpected collection: ${name}`);
      }
      return collection;
    },
  };
}

function createDependencies(
  collections: Record<string, AdminOverviewCollection>,
): AdminOverviewDependencies {
  return {
    getDatabase: async () => createDatabase(collections),
  };
}

describe('admin overview service', () => {
  const classA = new ObjectId('507f1f77bcf86cd799439301');
  const classB = new ObjectId('507f1f77bcf86cd799439302');
  const subjectA = new ObjectId('507f1f77bcf86cd799439311');
  const subjectB = new ObjectId('507f1f77bcf86cd799439312');
  const subjectC = new ObjectId('507f1f77bcf86cd799439313');
  const unknownSubject = new ObjectId('507f1f77bcf86cd799439319');
  const q1 = new ObjectId('507f1f77bcf86cd799439321');
  const q2 = new ObjectId('507f1f77bcf86cd799439322');
  const q3 = new ObjectId('507f1f77bcf86cd799439323');
  const q4 = new ObjectId('507f1f77bcf86cd799439324');
  const q5 = new ObjectId('507f1f77bcf86cd799439325');
  const s1 = new ObjectId('507f1f77bcf86cd799439331');
  const s2 = new ObjectId('507f1f77bcf86cd799439332');
  const s3 = new ObjectId('507f1f77bcf86cd799439333');

  const questionDocs = [
    {
      _id: q1,
      question: 'Latest question',
      subjectName: 'Mathematics',
      chapterName: 'Algebra',
      difficulty: 'easy',
      status: 'published',
      updatedAt: new Date('2026-12-24T10:00:00.000Z'),
      correctAnswer: 'A',
      explanation: 'Secret explanation',
    },
    {
      _id: q2,
      question: 'Second question',
      subjectName: 'Mathematics',
      chapterName: null,
      difficulty: 'medium',
      status: 'active',
      updatedAt: new Date('2026-12-23T10:00:00.000Z'),
    },
    {
      _id: q3,
      question: 'Third question',
      subjectName: 'English',
      chapterName: 'Grammar',
      difficulty: 'hard',
      status: 'published',
      updatedAt: new Date('2026-12-22T10:00:00.000Z'),
    },
    {
      _id: q4,
      question: 'Draft question',
      subjectName: 'Physics',
      chapterName: null,
      difficulty: 'easy',
      status: 'draft',
      updatedAt: new Date('2026-12-21T10:00:00.000Z'),
    },
    {
      _id: q5,
      question: 'Archived question',
      subjectName: 'Physics',
      chapterName: null,
      difficulty: 'medium',
      status: 'archived',
      updatedAt: new Date('2026-12-20T10:00:00.000Z'),
    },
  ];

  const sessionDocs = [
    {
      _id: s1,
      ownerId: 'student-1',
      status: 'submitted',
      submittedAt: new Date('2026-12-24T12:00:00.000Z'),
      result: {
        score: 4,
        totalMarks: 5,
        percent: 80,
        correctCount: 4,
        totalCount: 5,
      },
    },
    {
      _id: s2,
      ownerId: 'student-2',
      status: 'active',
      startedAt: new Date('2026-12-25T09:00:00.000Z'),
    },
    {
      _id: s3,
      ownerId: 'unknown-user',
      status: 'submitted',
      submittedAt: new Date('2026-12-20T12:00:00.000Z'),
      result: {
        score: 0,
        totalMarks: 5,
        percent: 0,
        correctCount: 0,
        totalCount: 5,
      },
    },
  ];

  function createCollections() {
    return {
      questions: createCollection(questionDocs, {
        aggregateResult: [
          { _id: subjectA, count: 2 },
          { _id: subjectB, count: 1 },
          { _id: unknownSubject, count: 1 },
        ],
      }),
      subjects: createCollection([
        { _id: subjectA, name: 'Mathematics', code: 'MATH' },
        { _id: subjectB, name: 'English', code: 'ENG' },
        { _id: subjectC, name: 'Physics', code: 'PHY' },
      ]),
      chapters: createCollection([
        { _id: new ObjectId(), name: 'Algebra' },
        { _id: new ObjectId(), name: 'Geometry' },
        { _id: new ObjectId(), name: 'Grammar' },
        { _id: new ObjectId(), name: 'Mechanics' },
      ]),
      classes: createCollection([
        { _id: classA, name: 'Class 9' },
        { _id: classB, name: 'Class 10' },
      ]),
      user: createCollection([
        { _id: 'student-1', role: 'student', name: 'Rahim Uddin' },
        { _id: 'student-2', role: 'student', name: 'Karim' },
        { _id: 'student-3', role: 'student', name: 'Jamil' },
        { _id: 'admin-1', role: 'admin', name: 'Admin One' },
        { _id: 'admin-2', role: 'admin', name: 'Admin Two' },
      ]),
      exam_sessions: createCollection(sessionDocs),
      profiles: createCollection([
        { _id: 'student-1', name: 'Rahim Uddin' },
        { _id: 'student-2', name: 'Karim' },
      ]),
    };
  }

  it('aggregates question, academic, user and examination counts', async () => {
    const overview = await getAdminOverview(
      createDependencies(createCollections()),
    );

    assert.deepEqual(overview.counts.questions, {
      total: 5,
      published: 2,
      draft: 1,
      review: 0,
      archived: 1,
      active: 1,
      inactive: 0,
    });
    assert.deepEqual(overview.difficultyMix, {
      easy: 1,
      medium: 1,
      hard: 1,
    });
    assert.equal(overview.counts.subjects, 3);
    assert.equal(overview.counts.chapters, 4);
    assert.equal(overview.counts.classes, 2);
    assert.equal(overview.counts.students, 3);
    assert.equal(overview.counts.admins, 2);
    assert.deepEqual(overview.counts.examSessions, {
      total: 3,
      submitted: 2,
      active: 1,
    });
  });

  it('maps recent questions without leaking answer keys or explanations', async () => {
    const overview = await getAdminOverview(
      createDependencies(createCollections()),
    );

    assert.equal(overview.recentQuestions.length, 5);
    assert.deepEqual(overview.recentQuestions[0], {
      id: q1.toHexString(),
      question: 'Latest question',
      subjectName: 'Mathematics',
      chapterName: 'Algebra',
      difficulty: 'easy',
      status: 'published',
      updatedAt: '2026-12-24T10:00:00.000Z',
    });
    assert.equal(overview.recentQuestions[1]?.chapterName, null);
    assert.equal('correctAnswer' in overview.recentQuestions[0]!, false);
    assert.equal('explanation' in overview.recentQuestions[0]!, false);
  });

  it('maps recent submissions, resolves owner names and skips unknown subjects', async () => {
    const overview = await getAdminOverview(
      createDependencies(createCollections()),
    );

    assert.deepEqual(overview.recentSubmissions, [
      {
        sessionId: s1.toHexString(),
        ownerName: 'Rahim Uddin',
        submittedAt: '2026-12-24T12:00:00.000Z',
        percent: 80,
        score: 4,
        totalMarks: 5,
        correctCount: 4,
        totalCount: 5,
      },
      {
        sessionId: s3.toHexString(),
        ownerName: null,
        submittedAt: '2026-12-20T12:00:00.000Z',
        percent: 0,
        score: 0,
        totalMarks: 5,
        correctCount: 0,
        totalCount: 5,
      },
    ]);

    assert.deepEqual(overview.topSubjects, [
      {
        id: subjectA.toHexString(),
        name: 'Mathematics',
        code: 'MATH',
        questionCount: 2,
      },
      {
        id: subjectB.toHexString(),
        name: 'English',
        code: 'ENG',
        questionCount: 1,
      },
    ]);
  });

  it('returns empty collections without errors for a fresh database', async () => {
    const empty = () => createCollection([]);
    const overview = await getAdminOverview(
      createDependencies({
        questions: createCollection([], { aggregateResult: [] }),
        subjects: empty(),
        chapters: empty(),
        classes: empty(),
        user: empty(),
        exam_sessions: empty(),
        profiles: empty(),
      }),
    );

    assert.equal(overview.counts.questions.total, 0);
    assert.deepEqual(overview.difficultyMix, { easy: 0, medium: 0, hard: 0 });
    assert.deepEqual(overview.recentQuestions, []);
    assert.deepEqual(overview.recentSubmissions, []);
    assert.deepEqual(overview.topSubjects, []);
  });
});
