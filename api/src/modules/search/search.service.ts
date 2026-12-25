import { z } from 'zod';
import { getDatabase } from '../../config/database.js';
import { PUBLIC_QUESTION_STATUSES } from '../academic/questions/question.mapper.js';
import { NOTIFICATIONS_COLLECTION } from '../notifications/notification.service.js';
import { escapeRegExp, parseWithSchema } from '../../shared/validation.js';

const RESULT_LIMIT = 5;

const searchQuerySchema = z
  .object({
    q: z.string().trim().min(1).max(100),
  })
  .strict();

type SearchDatabase = {
  collection(name: string): SearchCollection;
};

type FindCursor = {
  sort(sort: Record<string, 1 | -1>): {
    limit(count: number): {
      toArray(): Promise<Array<Record<string, unknown>>>;
    };
  };
};

type SearchCollection = {
  find(filter: Record<string, unknown>): FindCursor;
  countDocuments(filter: Record<string, unknown>): Promise<number>;
};

export type SearchDependencies = {
  getDatabase?: () => Promise<SearchDatabase>;
};

export type AdminSearchQuestion = {
  id: string;
  question: string;
  subjectName: string;
  chapterName: string | null;
  className: string;
  difficulty: string;
  status: string;
  code: string | null;
  updatedAt: string | null;
};

export type AdminSearchSubject = {
  id: string;
  name: string;
  code: string;
  className: string;
  classId: string;
};

export type AdminSearchChapter = {
  id: string;
  name: string;
  code: string;
  subjectName: string;
  subjectId: string;
  className: string;
};

export type AdminSearchStudent = {
  id: string;
  name: string;
  email: string;
};

export type AdminSearchResult = {
  query: string;
  questions: AdminSearchQuestion[];
  subjects: AdminSearchSubject[];
  chapters: AdminSearchChapter[];
  students: AdminSearchStudent[];
};

export type AdminSearchResponse = {
  data: AdminSearchResult;
  meta: {
    query: string;
    counts: {
      questions: number;
      subjects: number;
      chapters: number;
      students: number;
    };
  };
};

export type StudentSearchQuestion = {
  id: string;
  question: string;
  subjectId: string;
  subjectName: string;
  chapterId: string | null;
  chapterName: string | null;
  classId: string;
  className: string;
  difficulty: string;
  marks: number;
};

export type StudentSearchSubject = {
  id: string;
  name: string;
  code: string;
  className: string;
  classId: string;
  questionCount: number;
};

export type StudentSearchChapter = {
  id: string;
  name: string;
  code: string;
  subjectName: string;
  subjectId: string;
  className: string;
  questionCount: number;
};

export type StudentSearchExam = {
  sessionId: string;
  submittedAt: string;
  percent: number;
  score: number;
  totalMarks: number;
  correctCount: number;
  totalCount: number;
  subjectName: string | null;
  chapterNames: string[];
};

export type StudentSearchNotification = {
  id: string;
  type: string;
  title: { en: string; bn: string };
  body: { en: string; bn: string };
  href: string | null;
  read: boolean;
  createdAt: string;
};

export type StudentSearchResult = {
  query: string;
  questions: StudentSearchQuestion[];
  subjects: StudentSearchSubject[];
  chapters: StudentSearchChapter[];
  exams: StudentSearchExam[];
  notifications: StudentSearchNotification[];
};

export type StudentSearchResponse = {
  data: StudentSearchResult;
  meta: {
    query: string;
    counts: {
      questions: number;
      subjects: number;
      chapters: number;
      exams: number;
      notifications: number;
    };
  };
};

async function defaultGetDatabase(): Promise<SearchDatabase> {
  return (await getDatabase()) as unknown as SearchDatabase;
}

function idString(value: unknown): string {
  return value === null || value === undefined ? '' : String(value);
}

function nullableString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function isoString(value: unknown): string | null {
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  return null;
}

function localizedText(value: unknown): { en: string; bn: string } {
  if (typeof value === 'object' && value !== null) {
    const record = value as Record<string, unknown>;
    return {
      en: typeof record.en === 'string' ? record.en : '',
      bn: typeof record.bn === 'string' ? record.bn : '',
    };
  }
  return { en: '', bn: '' };
}

function buildRegex(query: string): RegExp {
  return new RegExp(escapeRegExp(query), 'i');
}

async function findLimited(
  collection: SearchCollection,
  filter: Record<string, unknown>,
  sort: Record<string, 1 | -1>,
  limit = RESULT_LIMIT,
): Promise<Array<Record<string, unknown>>> {
  return collection.find(filter).sort(sort).limit(limit).toArray();
}

export async function searchAdmin(
  rawQuery: unknown,
  dependencies: SearchDependencies = {},
): Promise<AdminSearchResponse> {
  const query = parseWithSchema(searchQuerySchema, rawQuery);
  const getDb = dependencies.getDatabase ?? defaultGetDatabase;
  const database = await getDb();
  const regex = buildRegex(query.q);

  const questionsCollection = database.collection('questions');
  const subjectsCollection = database.collection('subjects');
  const chaptersCollection = database.collection('chapters');
  const usersCollection = database.collection('user');

  const [questionDocs, subjectDocs, chapterDocs, studentDocs] =
    await Promise.all([
      findLimited(
        questionsCollection,
        {
          $or: [
            { question: regex },
            { code: regex },
            { tags: regex },
            { subjectName: regex },
            { chapterName: regex },
            { className: regex },
          ],
        },
        { updatedAt: -1, _id: -1 },
      ),
      findLimited(
        subjectsCollection,
        { $or: [{ name: regex }, { code: regex }, { className: regex }] },
        { name: 1 },
      ),
      findLimited(
        chaptersCollection,
        {
          $or: [
            { name: regex },
            { code: regex },
            { subjectName: regex },
            { className: regex },
          ],
        },
        { name: 1 },
      ),
      findLimited(
        usersCollection,
        {
          role: 'student',
          $or: [{ name: regex }, { email: regex }],
        },
        { createdAt: -1 },
      ),
    ]);

  const questions: AdminSearchQuestion[] = questionDocs.map((doc) => ({
    id: idString(doc._id),
    question: idString(doc.question),
    subjectName: idString(doc.subjectName),
    chapterName: nullableString(doc.chapterName),
    className: idString(doc.className),
    difficulty: idString(doc.difficulty),
    status: idString(doc.status),
    code: nullableString(doc.code),
    updatedAt: isoString(doc.updatedAt),
  }));

  const subjects: AdminSearchSubject[] = subjectDocs.map((doc) => ({
    id: idString(doc._id),
    name: idString(doc.name),
    code: idString(doc.code),
    className: idString(doc.className),
    classId: idString(doc.classId),
  }));

  const chapters: AdminSearchChapter[] = chapterDocs.map((doc) => ({
    id: idString(doc._id),
    name: idString(doc.name),
    code: idString(doc.code),
    subjectName: idString(doc.subjectName),
    subjectId: idString(doc.subjectId),
    className: idString(doc.className),
  }));

  const students: AdminSearchStudent[] = studentDocs.map((doc) => ({
    id: idString(doc._id),
    name: idString(doc.name),
    email: idString(doc.email),
  }));

  return {
    data: {
      query: query.q,
      questions,
      subjects,
      chapters,
      students,
    },
    meta: {
      query: query.q,
      counts: {
        questions: questions.length,
        subjects: subjects.length,
        chapters: chapters.length,
        students: students.length,
      },
    },
  };
}

export async function searchStudent(
  userId: string,
  rawQuery: unknown,
  dependencies: SearchDependencies = {},
): Promise<StudentSearchResponse> {
  const query = parseWithSchema(searchQuerySchema, rawQuery);
  const getDb = dependencies.getDatabase ?? defaultGetDatabase;
  const database = await getDb();
  const regex = buildRegex(query.q);

  const questionsCollection = database.collection('questions');
  const subjectsCollection = database.collection('subjects');
  const chaptersCollection = database.collection('chapters');
  const sessionsCollection = database.collection('exam_sessions');
  const notificationsCollection = database.collection(
    NOTIFICATIONS_COLLECTION,
  );

  const [questionDocs, subjectDocs, chapterDocs, sessionDocs, notificationDocs] =
    await Promise.all([
      findLimited(
        questionsCollection,
        {
          status: { $in: [...PUBLIC_QUESTION_STATUSES] },
          $or: [
            { question: regex },
            { tags: regex },
            { subjectName: regex },
            { chapterName: regex },
            { className: regex },
          ],
        },
        { updatedAt: -1, _id: -1 },
      ),
      findLimited(
        subjectsCollection,
        { $or: [{ name: regex }, { code: regex }, { className: regex }] },
        { name: 1 },
      ),
      findLimited(
        chaptersCollection,
        {
          $or: [
            { name: regex },
            { code: regex },
            { subjectName: regex },
            { className: regex },
          ],
        },
        { name: 1 },
      ),
      findLimited(
        sessionsCollection,
        {
          ownerId: userId,
          status: 'submitted',
          $or: [
            { 'questions.question': regex },
            { 'questions.subjectName': regex },
            { 'questions.chapterName': regex },
          ],
        },
        { submittedAt: -1, _id: -1 },
      ),
      findLimited(
        notificationsCollection,
        {
          userId,
          role: 'student',
          $or: [
            { 'title.en': regex },
            { 'title.bn': regex },
            { 'body.en': regex },
            { 'body.bn': regex },
          ],
        },
        { createdAt: -1, _id: -1 },
      ),
    ]);

  const [subjectDocsWithCounts, chapterDocsWithCounts] = await Promise.all([
    Promise.all(
      subjectDocs.map(async (doc) => ({
        doc,
        count: await questionsCollection.countDocuments({
          status: { $in: [...PUBLIC_QUESTION_STATUSES] },
          subjectId: doc._id,
        }),
      })),
    ),
    Promise.all(
      chapterDocs.map(async (doc) => ({
        doc,
        count: await questionsCollection.countDocuments({
          status: { $in: [...PUBLIC_QUESTION_STATUSES] },
          chapterId: doc._id,
        }),
      })),
    ),
  ]);

  const questions: StudentSearchQuestion[] = questionDocs.map((doc) => ({
    id: idString(doc._id),
    question: idString(doc.question),
    subjectId: idString(doc.subjectId),
    subjectName: idString(doc.subjectName),
    chapterId: doc.chapterId ? idString(doc.chapterId) : null,
    chapterName: nullableString(doc.chapterName),
    classId: idString(doc.classId),
    className: idString(doc.className),
    difficulty: idString(doc.difficulty),
    marks: typeof doc.marks === 'number' ? doc.marks : 1,
  }));

  const subjects: StudentSearchSubject[] = subjectDocsWithCounts.map(
    ({ doc, count }) => ({
      id: idString(doc._id),
      name: idString(doc.name),
      code: idString(doc.code),
      className: idString(doc.className),
      classId: idString(doc.classId),
      questionCount: count,
    }),
  );

  const chapters: StudentSearchChapter[] = chapterDocsWithCounts.map(
    ({ doc, count }) => ({
      id: idString(doc._id),
      name: idString(doc.name),
      code: idString(doc.code),
      subjectName: idString(doc.subjectName),
      subjectId: idString(doc.subjectId),
      className: idString(doc.className),
      questionCount: count,
    }),
  );

  const exams: StudentSearchExam[] = sessionDocs.map((doc) => {
    const embeddedQuestions = Array.isArray(doc.questions)
      ? (doc.questions as Array<Record<string, unknown>>)
      : [];
    const subjectNames = new Set<string>();
    const chapterNames = new Set<string>();
    for (const item of embeddedQuestions) {
      if (typeof item.subjectName === 'string' && item.subjectName) {
        subjectNames.add(item.subjectName);
      }
      if (typeof item.chapterName === 'string' && item.chapterName) {
        chapterNames.add(item.chapterName);
      }
    }
    const result =
      typeof doc.result === 'object' && doc.result !== null
        ? (doc.result as Record<string, unknown>)
        : {};
    const submittedAt = isoString(doc.submittedAt) ?? isoString(doc.startedAt);

    return {
      sessionId: idString(doc._id),
      submittedAt: submittedAt ?? new Date(0).toISOString(),
      percent: typeof result.percent === 'number' ? result.percent : 0,
      score: typeof result.score === 'number' ? result.score : 0,
      totalMarks: typeof result.totalMarks === 'number' ? result.totalMarks : 0,
      correctCount:
        typeof result.correctCount === 'number' ? result.correctCount : 0,
      totalCount: typeof result.totalCount === 'number' ? result.totalCount : 0,
      subjectName:
        subjectNames.size > 0 ? [...subjectNames].join(', ') : null,
      chapterNames: [...chapterNames],
    };
  });

  const notifications: StudentSearchNotification[] = notificationDocs.map(
    (doc) => ({
      id: idString(doc._id),
      type: idString(doc.type),
      title: localizedText(doc.title),
      body: localizedText(doc.body),
      href: nullableString(doc.href),
      read: Boolean(doc.read),
      createdAt: isoString(doc.createdAt) ?? new Date(0).toISOString(),
    }),
  );

  return {
    data: {
      query: query.q,
      questions,
      subjects,
      chapters,
      exams,
      notifications,
    },
    meta: {
      query: query.q,
      counts: {
        questions: questions.length,
        subjects: subjects.length,
        chapters: chapters.length,
        exams: exams.length,
        notifications: notifications.length,
      },
    },
  };
}
