import { ObjectId } from 'mongodb';
import { z } from 'zod';
import { getQuestionsCollection } from '../academic/questions/question.model.js';
import {
  PUBLIC_QUESTION_STATUSES,
  resolveCorrectOptionIndexes,
  toPublicQuestion,
  type PublicQuestion,
} from '../academic/questions/question.mapper.js';
import type { QuestionDocument } from '../academic/questions/question.types.js';
import {
  AppError,
  notFoundError,
  validationError,
} from '../../shared/errors.js';
import {
  objectIdStringSchema,
  parseWithSchema,
} from '../../shared/validation.js';
import {
  getExamSessionsCollection,
  type InstantExamAnswerKey,
  type InstantExamResult,
  type InstantExamReviewAnswer,
  type InstantExamScope,
  type InstantExamSessionDocument,
} from './instant-exam.model.js';

const MAX_QUESTION_COUNT = 50;
const MAX_DURATION_MINUTES = 300;
const SUBMIT_GRACE_MS = 30_000;

const scopeSchema = z.discriminatedUnion('type', [
  z
    .object({
      type: z.literal('subject'),
      subjectId: objectIdStringSchema,
    })
    .strict(),
  z
    .object({
      type: z.literal('chapters'),
      chapterIds: z.array(objectIdStringSchema).min(1).max(50),
    })
    .strict(),
]);

const createInstantExamBodySchema = z
  .object({
    scope: scopeSchema,
    questionCount: z.coerce
      .number()
      .int()
      .min(1)
      .max(MAX_QUESTION_COUNT),
    durationMinutes: z.coerce
      .number()
      .int()
      .min(1)
      .max(MAX_DURATION_MINUTES)
      .optional(),
  })
  .strict();

const submitInstantExamBodySchema = z
  .object({
    answers: z
      .array(
        z
          .object({
            questionId: z.string().trim().min(1).max(100),
            selectedIndexes: z
              .array(z.number().int().min(0).max(50))
              .max(20),
          })
          .strict(),
      )
      .max(MAX_QUESTION_COUNT),
  })
  .strict();

export type CreateInstantExamInput = z.infer<
  typeof createInstantExamBodySchema
>;

export type SubmitInstantExamInput = z.infer<
  typeof submitInstantExamBodySchema
>;

export type InstantExamSessionView = {
  id: string;
  status: InstantExamSessionDocument['status'];
  durationMinutes: number;
  durationSeconds: number;
  startedAt: string;
  expiresAt: string;
  serverTime: string;
  questions: PublicQuestion[];
  result?: InstantExamResult;
};

export type InstantExamOwner = {
  userId: string;
  role: 'admin' | 'student';
};

export type InstantExamSubjectOption = {
  id: string;
  name: string;
  questionCount: number;
};

export type InstantExamChapterOption = {
  id: string;
  name: string;
  subjectId: string;
  subjectName: string;
  questionCount: number;
};

export type InstantExamOptions = {
  subjects: InstantExamSubjectOption[];
  chapters: InstantExamChapterOption[];
};

export type InstantExamSuggestion = {
  chapterId: string;
  chapterName: string;
  subjectId: string;
  subjectName: string;
  classId: string;
  className: string;
  questionCount: number;
  recommendedCount: number;
};

export type InstantExamSuggestions = {
  requestedClassId: string | null;
  matchedClass: boolean;
  suggestions: InstantExamSuggestion[];
};

type QuestionSelectorCollection = {
  find(
    filter: Record<string, unknown>,
  ): { toArray(): Promise<QuestionDocument[]> };
};

type ExamSessionCollection = {
  insertOne(document: InstantExamSessionDocument): Promise<unknown>;
  findOne(
    filter: Record<string, unknown>,
  ): Promise<InstantExamSessionDocument | null>;
  updateOne(
    filter: Record<string, unknown>,
    update: Record<string, unknown>,
  ): Promise<{ modifiedCount?: number }>;
};

export type InstantExamDependencies = {
  getQuestions?: () => Promise<QuestionSelectorCollection>;
  getSessions?: () => Promise<ExamSessionCollection>;
  now?: () => Date;
  random?: () => number;
  generateId?: () => ObjectId;
};

function sortByTitle<T extends { name: string }>(items: T[]): T[] {
  return items.sort((a, b) => a.name.localeCompare(b.name));
}

function assertSessionAccess(
  session: InstantExamSessionDocument,
  owner?: InstantExamOwner,
) {
  if (session.ownerId && session.ownerId !== owner?.userId) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'You do not have access to this exam session.',
    );
  }
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const copy = [...items];

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    const current = copy[index]!;
    copy[index] = copy[swapIndex]!;
    copy[swapIndex] = current;
  }

  return copy;
}

function normalizeScope(scope: InstantExamScope): InstantExamScope {
  if (scope.type === 'chapters') {
    return {
      type: 'chapters',
      chapterIds: [...new Set(scope.chapterIds)],
    };
  }

  return scope;
}

function buildQuestionFilter(scope: InstantExamScope): Record<string, unknown> {
  const filter: Record<string, unknown> = {
    status: { $in: [...PUBLIC_QUESTION_STATUSES] },
  };

  if (scope.type === 'subject') {
    filter.subjectId = new ObjectId(scope.subjectId);
  } else {
    filter.chapterId = {
      $in: scope.chapterIds.map((chapterId) => new ObjectId(chapterId)),
    };
  }

  return filter;
}

async function loadAnswerableQuestions(
  filter: Record<string, unknown>,
  dependencies: InstantExamDependencies,
): Promise<
  Array<{
    document: QuestionDocument;
    publicQuestion: PublicQuestion;
    correctIndexes: number[];
    explanation?: string;
  }>
> {
  const getQuestions = dependencies.getQuestions ?? getQuestionsCollection;
  const collection = await getQuestions();
  const documents = await collection.find(filter).toArray();

  return documents.flatMap((document) => {
    const correctIndexes = resolveCorrectOptionIndexes(
      document.correctAnswer,
      document.options,
    );

    if (correctIndexes.length === 0) {
      return [];
    }

    const publicQuestion = toPublicQuestion(document);
    const explanation =
      typeof document.explanation === 'string' && document.explanation.trim()
        ? document.explanation.trim()
        : undefined;

    return [
      {
        document,
        publicQuestion,
        correctIndexes,
        ...(explanation ? { explanation } : {}),
      },
    ];
  });
}

function toView(
  document: InstantExamSessionDocument,
  now: Date,
): InstantExamSessionView {
  return {
    id: String(document._id),
    status: document.status,
    durationMinutes: document.durationMinutes,
    durationSeconds: document.durationSeconds,
    startedAt: new Date(document.startedAt).toISOString(),
    expiresAt: new Date(document.expiresAt).toISOString(),
    serverTime: now.toISOString(),
    questions: document.questions.map((question) => ({
      ...question,
      options: [...question.options],
      examSources: Array.isArray(question.examSources)
        ? question.examSources.filter(
            (source): source is string => typeof source === 'string',
          )
        : [],
    })),
    ...(document.result ? { result: document.result } : {}),
  };
}

function parseCreateInput(rawInput: unknown): {
  scope: InstantExamScope;
  questionCount: number;
  durationMinutes: number;
} {
  const parsed = parseWithSchema(createInstantExamBodySchema, rawInput);
  const scope = normalizeScope(parsed.scope);

  return {
    scope,
    questionCount: parsed.questionCount,
    durationMinutes: parsed.durationMinutes ?? parsed.questionCount,
  };
}

export async function createInstantExam(
  rawInput: unknown,
  dependencies: InstantExamDependencies = {},
  owner?: InstantExamOwner,
): Promise<InstantExamSessionView> {
  const input = parseCreateInput(rawInput);
  const filter = buildQuestionFilter(input.scope);
  const candidates = await loadAnswerableQuestions(filter, dependencies);

  if (candidates.length < input.questionCount) {
    throw new AppError(
      400,
      'INSUFFICIENT_QUESTIONS',
      `Only ${candidates.length} published question${candidates.length === 1 ? '' : 's'} available for this selection.`,
      { available: candidates.length, requested: input.questionCount },
    );
  }

  const random = dependencies.random ?? Math.random;
  const selected = shuffle(candidates, random).slice(0, input.questionCount);
  const now = dependencies.now?.() ?? new Date();
  const durationSeconds = input.durationMinutes * 60;
  const expiresAt = new Date(now.getTime() + durationSeconds * 1000);
  const sessionId = dependencies.generateId?.() ?? new ObjectId();
  const questions = selected.map((candidate) => candidate.publicQuestion);

  const answerKey: InstantExamAnswerKey[] = selected.map((candidate) => ({
    questionId: candidate.publicQuestion.id,
    correctIndexes: candidate.correctIndexes,
    ...(candidate.explanation ? { explanation: candidate.explanation } : {}),
  }));

  const session: InstantExamSessionDocument = {
    _id: sessionId,
    ...(owner ? { ownerId: owner.userId, ownerRole: owner.role } : {}),
    scope: input.scope,
    questionCount: input.questionCount,
    durationMinutes: input.durationMinutes,
    durationSeconds,
    startedAt: now,
    expiresAt,
    status: 'active',
    questions,
    answerKey,
  };

  const getSessions = dependencies.getSessions ?? getExamSessionsCollection;
  const sessions = await getSessions();
  await sessions.insertOne(session);

  return toView(session, now);
}

export async function getInstantExamSession(
  rawId: unknown,
  dependencies: InstantExamDependencies = {},
  owner?: InstantExamOwner,
): Promise<InstantExamSessionView> {
  const id = parseWithSchema(objectIdStringSchema, rawId);
  const getSessions = dependencies.getSessions ?? getExamSessionsCollection;
  const sessions = await getSessions();
  const session = await sessions.findOne({ _id: new ObjectId(id) });

  if (!session) {
    throw notFoundError('Exam session not found.');
  }

  assertSessionAccess(session, owner);

  return toView(session, dependencies.now?.() ?? new Date());
}

function parseSubmitInput(rawInput: unknown): SubmitInstantExamInput {
  return parseWithSchema(submitInstantExamBodySchema, rawInput);
}

export async function submitInstantExam(
  rawId: unknown,
  rawInput: unknown,
  dependencies: InstantExamDependencies = {},
  owner?: InstantExamOwner,
): Promise<InstantExamSessionView> {
  const id = parseWithSchema(objectIdStringSchema, rawId);
  const input = parseSubmitInput(rawInput);
  const now = dependencies.now?.() ?? new Date();
  const getSessions = dependencies.getSessions ?? getExamSessionsCollection;
  const sessions = await getSessions();
  const session = await sessions.findOne({ _id: new ObjectId(id) });

  if (!session) {
    throw notFoundError('Exam session not found.');
  }

  assertSessionAccess(session, owner);

  if (session.status === 'submitted' && session.result) {
    return toView(session, now);
  }

  const expiresAt = new Date(session.expiresAt);

  if (now.getTime() > expiresAt.getTime() + SUBMIT_GRACE_MS) {
    throw new AppError(
      410,
      'EXAM_EXPIRED',
      'This exam session has expired.',
    );
  }

  const questionsById = new Map(
    session.questions.map((question) => [question.id, question]),
  );
  const answersByQuestionId = new Map<string, number[]>();
  const errors: Array<{ path: string; message: string }> = [];

  input.answers.forEach((answer, index) => {
    const question = questionsById.get(answer.questionId);

    if (!question) {
      errors.push({
        path: `answers.${index}.questionId`,
        message: 'Question does not belong to this exam session.',
      });
      return;
    }

    if (answersByQuestionId.has(answer.questionId)) {
      errors.push({
        path: `answers.${index}.questionId`,
        message: 'Each question may only be answered once.',
      });
      return;
    }

    const invalidIndex = answer.selectedIndexes.find(
      (selectedIndex) =>
        selectedIndex < 0 || selectedIndex >= question.options.length,
    );

    if (invalidIndex !== undefined) {
      errors.push({
        path: `answers.${index}.selectedIndexes`,
        message: 'Selected option is out of range for this question.',
      });
      return;
    }

    answersByQuestionId.set(
      answer.questionId,
      [...new Set(answer.selectedIndexes)].sort((a, b) => a - b),
    );
  });

  if (errors.length > 0) {
    throw validationError(errors);
  }

  const answerKeyByQuestionId = new Map(
    session.answerKey.map((entry) => [entry.questionId, entry]),
  );
  const reviewAnswers: InstantExamReviewAnswer[] = session.questions.map(
    (question) => {
      const answerKey = answerKeyByQuestionId.get(question.id);
      const correctIndexes = answerKey?.correctIndexes ?? [];
      const selectedIndexes = answersByQuestionId.get(question.id) ?? [];
      const correct =
        correctIndexes.length > 0 &&
        selectedIndexes.length === correctIndexes.length &&
        selectedIndexes.every(
          (selectedIndex, index) => selectedIndex === correctIndexes[index],
        );
      const marksAwarded = correct ? question.marks : 0;

      return {
        questionId: question.id,
        selectedIndexes,
        correctIndexes: [...correctIndexes],
        correct,
        marksAwarded,
        ...(answerKey?.explanation
          ? { explanation: answerKey.explanation }
          : {}),
      };
    },
  );

  const totalMarks = session.questions.reduce(
    (sum, question) => sum + question.marks,
    0,
  );
  const score = reviewAnswers.reduce(
    (sum, answer) => sum + answer.marksAwarded,
    0,
  );
  const correctCount = reviewAnswers.filter((answer) => answer.correct).length;
  const percent =
    totalMarks > 0 ? Math.round((score / totalMarks) * 10_000) / 100 : 0;
  const timeSpentSeconds = Math.max(
    0,
    Math.min(
      session.durationSeconds,
      Math.round((now.getTime() - new Date(session.startedAt).getTime()) / 1000),
    ),
  );

  const result: InstantExamResult = {
    score,
    totalMarks,
    percent,
    correctCount,
    totalCount: session.questions.length,
    timeSpentSeconds,
    answers: reviewAnswers,
  };

  const ownershipFields =
    owner && !session.ownerId
      ? { ownerId: owner.userId, ownerRole: owner.role }
      : {};

  await sessions.updateOne(
    { _id: session._id, status: 'active' },
    {
      $set: {
        status: 'submitted',
        submittedAt: now,
        result,
        ...ownershipFields,
      },
    },
  );

  return toView(
    {
      ...session,
      ...ownershipFields,
      status: 'submitted',
      submittedAt: now,
      result,
    },
    now,
  );
}

export async function listInstantExamOptions(
  dependencies: InstantExamDependencies = {},
): Promise<InstantExamOptions> {
  const getQuestions = dependencies.getQuestions ?? getQuestionsCollection;
  const collection = await getQuestions();
  const documents = await collection
    .find({ status: { $in: [...PUBLIC_QUESTION_STATUSES] } })
    .toArray();

  const answerable = documents.filter(
    (document) =>
      resolveCorrectOptionIndexes(document.correctAnswer, document.options)
        .length > 0,
  );

  const subjects = new Map<string, InstantExamSubjectOption>();
  const chapters = new Map<string, InstantExamChapterOption>();

  for (const document of answerable) {
    const subjectId = String(document.subjectId);
    const subject = subjects.get(subjectId);

    if (subject) {
      subject.questionCount += 1;
    } else {
      subjects.set(subjectId, {
        id: subjectId,
        name: document.subjectName,
        questionCount: 1,
      });
    }

    if (!document.chapterId || !document.chapterName) {
      continue;
    }

    const chapterId = String(document.chapterId);
    const chapter = chapters.get(chapterId);

    if (chapter) {
      chapter.questionCount += 1;
    } else {
      chapters.set(chapterId, {
        id: chapterId,
        name: document.chapterName,
        subjectId,
        subjectName: document.subjectName,
        questionCount: 1,
      });
    }
  }

  return {
    subjects: sortByTitle([...subjects.values()]),
    chapters: sortByTitle([...chapters.values()]),
  };
}

const instantExamSuggestionsQuerySchema = z
  .object({
    classId: z.preprocess(
      (value) =>
        typeof value === 'string' && value.trim() === '' ? undefined : value,
      objectIdStringSchema.optional(),
    ),
    limit: z.preprocess(
      (value) =>
        typeof value === 'string' && value.trim() === '' ? undefined : value,
      z.coerce.number().int().min(1).max(20).default(6),
    ),
  })
  .strict();

export async function listInstantExamSuggestions(
  rawQuery: unknown = {},
  dependencies: InstantExamDependencies = {},
): Promise<InstantExamSuggestions> {
  const query = parseWithSchema(instantExamSuggestionsQuerySchema, rawQuery);
  const getQuestions = dependencies.getQuestions ?? getQuestionsCollection;
  const collection = await getQuestions();
  const documents = await collection
    .find({ status: { $in: [...PUBLIC_QUESTION_STATUSES] } })
    .toArray();
  const answerable = documents.filter(
    (document) =>
      resolveCorrectOptionIndexes(document.correctAnswer, document.options)
        .length > 0,
  );

  const grouped = new Map<string, InstantExamSuggestion>();
  for (const document of answerable) {
    if (!document.chapterId || !document.chapterName) {
      continue;
    }
    const chapterId = String(document.chapterId);
    const existing = grouped.get(chapterId);
    const classId = String(document.classId);
    if (existing) {
      existing.questionCount += 1;
    } else {
      grouped.set(chapterId, {
        chapterId,
        chapterName: document.chapterName,
        subjectId: String(document.subjectId),
        subjectName: document.subjectName,
        classId,
        className: document.className,
        questionCount: 1,
        recommendedCount: 1,
      });
    }
  }

  const all = [...grouped.values()];
  const requestedClassId = query.classId ?? null;
  const classSpecific = requestedClassId
    ? all.filter((item) => item.classId === requestedClassId)
    : [];
  const matchedClass = Boolean(requestedClassId && classSpecific.length > 0);
  const pool = matchedClass ? classSpecific : all;

  const suggestions = pool
    .sort(
      (a, b) =>
        b.questionCount - a.questionCount ||
        a.chapterName.localeCompare(b.chapterName),
    )
    .slice(0, query.limit)
    .map((item) => ({
      ...item,
      recommendedCount: Math.min(10, item.questionCount),
    }));

  return {
    requestedClassId,
    matchedClass,
    suggestions,
  };
}
