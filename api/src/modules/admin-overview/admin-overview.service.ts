import { getDatabase } from '../../config/database.js';
import { PUBLIC_QUESTION_STATUSES } from '../academic/questions/question.mapper.js';

export type AdminOverview = {
  counts: {
    questions: {
      total: number;
      published: number;
      draft: number;
      review: number;
      archived: number;
      active: number;
      inactive: number;
    };
    subjects: number;
    chapters: number;
    classes: number;
    students: number;
    admins: number;
    examSessions: {
      total: number;
      submitted: number;
      active: number;
    };
  };
  difficultyMix: {
    easy: number;
    medium: number;
    hard: number;
  };
  recentQuestions: Array<{
    id: string;
    question: string;
    subjectName: string;
    chapterName: string | null;
    difficulty: string;
    status: string;
    updatedAt: string | null;
  }>;
  recentSubmissions: Array<{
    sessionId: string;
    ownerName: string | null;
    submittedAt: string;
    percent: number;
    score: number;
    totalMarks: number;
    correctCount: number;
    totalCount: number;
  }>;
  topSubjects: Array<{
    id: string;
    name: string;
    code: string;
    questionCount: number;
  }>;
};

export type AdminOverviewCollection = {
  countDocuments(filter: Record<string, unknown>): Promise<number>;
  find(
    filter: Record<string, unknown>,
    options?: Record<string, unknown>,
  ): {
    toArray(): Promise<Array<Record<string, unknown>>>;
    sort(sort: Record<string, 1 | -1>): {
      limit(
        count: number,
      ): { toArray(): Promise<Array<Record<string, unknown>>> };
    };
  };
  aggregate(
    pipeline: Array<Record<string, unknown>>,
  ): { toArray(): Promise<Array<Record<string, unknown>>> };
};

export type AdminOverviewDatabase = {
  collection(name: string): AdminOverviewCollection;
};

export type AdminOverviewDependencies = {
  getDatabase?: () => Promise<AdminOverviewDatabase>;
};

async function defaultGetDatabase(): Promise<AdminOverviewDatabase> {
  return (await getDatabase()) as unknown as AdminOverviewDatabase;
}

export async function getAdminOverview(
  dependencies: AdminOverviewDependencies = {},
): Promise<AdminOverview> {
  const database = await (
    dependencies.getDatabase ?? defaultGetDatabase
  )();
  const questions = database.collection('questions');
  const subjects = database.collection('subjects');
  const chapters = database.collection('chapters');
  const classes = database.collection('classes');
  const users = database.collection('user');
  const sessions = database.collection('exam_sessions');
  const profiles = database.collection('profiles');

  const publicStatusFilter = { status: { $in: [...PUBLIC_QUESTION_STATUSES] } };

  const [
    questionTotal,
    questionPublished,
    questionDraft,
    questionReview,
    questionArchived,
    questionActive,
    questionInactive,
    difficultyEasy,
    difficultyMedium,
    difficultyHard,
    subjectCount,
    chapterCount,
    classCount,
    studentCount,
    adminCount,
    sessionTotal,
    sessionSubmitted,
    sessionActive,
    recentQuestionDocs,
    recentSessionDocs,
    topSubjectDocs,
  ] = await Promise.all([
    questions.countDocuments({}),
    questions.countDocuments({ status: 'published' }),
    questions.countDocuments({ status: 'draft' }),
    questions.countDocuments({ status: 'review' }),
    questions.countDocuments({ status: 'archived' }),
    questions.countDocuments({ status: 'active' }),
    questions.countDocuments({ status: 'inactive' }),
    questions.countDocuments({ status: { $in: [...PUBLIC_QUESTION_STATUSES] }, difficulty: 'easy' }),
    questions.countDocuments({ status: { $in: [...PUBLIC_QUESTION_STATUSES] }, difficulty: 'medium' }),
    questions.countDocuments({ status: { $in: [...PUBLIC_QUESTION_STATUSES] }, difficulty: 'hard' }),
    subjects.countDocuments({}),
    chapters.countDocuments({}),
    classes.countDocuments({}),
    users.countDocuments({ role: 'student' }),
    users.countDocuments({ role: 'admin' }),
    sessions.countDocuments({}),
    sessions.countDocuments({ status: 'submitted' }),
    sessions.countDocuments({ status: 'active' }),
    questions
      .find(
        {},
        {
          projection: {
            question: 1,
            subjectName: 1,
            chapterName: 1,
            difficulty: 1,
            status: 1,
            updatedAt: 1,
          },
        },
      )
      .sort({ updatedAt: -1, _id: -1 })
      .limit(5)
      .toArray(),
    sessions
      .find(
        { status: 'submitted' },
        {
          projection: {
            ownerId: 1,
            submittedAt: 1,
            'result.percent': 1,
            'result.score': 1,
            'result.totalMarks': 1,
            'result.correctCount': 1,
            'result.totalCount': 1,
          },
        },
      )
      .sort({ submittedAt: -1, _id: -1 })
      .limit(5)
      .toArray(),
    questions
      .aggregate([
        { $match: publicStatusFilter },
        { $group: { _id: '$subjectId', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ])
      .toArray(),
  ]);

  const ownerIds = [
    ...new Set(
      recentSessionDocs
        .map((doc) => (doc.ownerId ? String(doc.ownerId) : null))
        .filter((value): value is string => Boolean(value)),
    ),
  ];
  const profileDocs =
    ownerIds.length > 0
      ? await profiles
          .find({ _id: { $in: ownerIds } } as never, {
            projection: { name: 1 },
          })
          .toArray()
      : [];
  const namesById = new Map<string, string>(
    profileDocs.map((doc): [string, string] => [
      String(doc._id),
      String(doc.name ?? ''),
    ]),
  );

  const topSubjectIds = topSubjectDocs.map((doc) => doc._id);
  const topSubjectInfo =
    topSubjectIds.length > 0
      ? await subjects
          .find(
            { _id: { $in: topSubjectIds } },
            { projection: { name: 1, code: 1 } },
          )
          .toArray()
      : [];
  const subjectById = new Map<string, Record<string, unknown>>(
    topSubjectInfo.map((doc) => [String(doc._id), doc]),
  );

  return {
    counts: {
      questions: {
        total: questionTotal,
        published: questionPublished,
        draft: questionDraft,
        review: questionReview,
        archived: questionArchived,
        active: questionActive,
        inactive: questionInactive,
      },
      subjects: subjectCount,
      chapters: chapterCount,
      classes: classCount,
      students: studentCount,
      admins: adminCount,
      examSessions: {
        total: sessionTotal,
        submitted: sessionSubmitted,
        active: sessionActive,
      },
    },
    difficultyMix: {
      easy: difficultyEasy,
      medium: difficultyMedium,
      hard: difficultyHard,
    },
    recentQuestions: recentQuestionDocs.map((doc) => ({
      id: String(doc._id),
      question: String(doc.question ?? ''),
      subjectName: String(doc.subjectName ?? ''),
      chapterName:
        typeof doc.chapterName === 'string' && doc.chapterName
          ? doc.chapterName
          : null,
      difficulty: String(doc.difficulty ?? ''),
      status: String(doc.status ?? ''),
      updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : null,
    })),
    recentSubmissions: recentSessionDocs.map((doc) => {
      const result =
        typeof doc.result === 'object' && doc.result !== null
          ? (doc.result as Record<string, unknown>)
          : {};
      const ownerId = doc.ownerId ? String(doc.ownerId) : null;
      return {
        sessionId: String(doc._id),
        ownerName: ownerId ? (namesById.get(ownerId) ?? null) : null,
        submittedAt:
          doc.submittedAt instanceof Date
            ? doc.submittedAt.toISOString()
            : new Date(0).toISOString(),
        percent: typeof result.percent === 'number' ? result.percent : 0,
        score: typeof result.score === 'number' ? result.score : 0,
        totalMarks:
          typeof result.totalMarks === 'number' ? result.totalMarks : 0,
        correctCount:
          typeof result.correctCount === 'number' ? result.correctCount : 0,
        totalCount:
          typeof result.totalCount === 'number' ? result.totalCount : 0,
      };
    }),
    topSubjects: topSubjectDocs
      .map((doc) => {
        const info = subjectById.get(String(doc._id));
        if (!info) {
          return null;
        }
        return {
          id: String(info._id),
          name: String(info.name ?? ''),
          code: String(info.code ?? ''),
          questionCount: typeof doc.count === 'number' ? doc.count : 0,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null),
  };
}
