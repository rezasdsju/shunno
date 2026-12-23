import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ObjectId } from 'mongodb';
import type { QuestionDocument } from '../src/modules/academic/questions/question.types.js';
import {
  getPracticeQuestions,
  listPracticeOptions,
  reviewPracticeAnswer,
} from '../src/modules/practice/practice.service.js';
import { AppError } from '../src/shared/errors.js';

const SUBJECT_ID = new ObjectId('507f1f77bcf86cd799439011');
const CHAPTER_ID = new ObjectId('507f1f77bcf86cd799439021');
const CLASS_ID = new ObjectId('507f1f77bcf86cd799439031');

function createQuestion(index: number): QuestionDocument {
  return {
    _id: new ObjectId(),
    classId: CLASS_ID,
    className: 'Class 10',
    subjectId: SUBJECT_ID,
    subjectName: 'English',
    chapterId: CHAPTER_ID,
    chapterName: 'Idioms and Phrases',
    type: 'mcq',
    question: `Practice question ${index}?`,
    options: ['A', 'B', 'C', 'D'],
    correctAnswer: 'B',
    explanation: `Explanation ${index}`,
    difficulty: 'medium',
    marks: 1,
    status: 'published',
  };
}

function createFakeCollection(questions: QuestionDocument[]) {
  return {
    find(filter: Record<string, unknown>) {
      return {
        toArray: async () => {
          const statuses = (filter.status as { $in?: string[] } | undefined)
            ?.$in;
          return questions.filter((question) => {
            if (statuses && !statuses.includes(question.status)) {
              return false;
            }
            if (
              filter.subjectId &&
              String(question.subjectId) !== String(filter.subjectId)
            ) {
              return false;
            }
            if (
              filter.chapterId &&
              String(question.chapterId) !== String(filter.chapterId)
            ) {
              return false;
            }
            return true;
          });
        },
      };
    },
    findOne: async (filter: Record<string, unknown>) => {
      const id = String(filter._id);
      return (
        questions.find((question) => String(question._id) === id) ?? null
      );
    },
  };
}

describe('practice questions', () => {
  it('lists only published answerable subjects and chapters', async () => {
    const questions = [
      createQuestion(1),
      createQuestion(2),
      createQuestion(3),
      { ...createQuestion(4), status: 'draft' as const },
      { ...createQuestion(5), correctAnswer: 'missing option' },
    ];
    const collection = createFakeCollection(questions);
    const options = await listPracticeOptions({
      getCollection: async () => collection,
    });

    assert.equal(options.subjects.length, 1);
    assert.equal(options.subjects[0]?.questionCount, 3);
    assert.equal(options.chapters.length, 1);
    assert.equal(options.chapters[0]?.questionCount, 3);
  });

  it('returns at most ten shuffled questions and supports exclusions', async () => {
    const questions = Array.from({ length: 14 }, (_, index) =>
      createQuestion(index + 1),
    );
    const collection = createFakeCollection(questions);
    const firstPage = await getPracticeQuestions(
      { subjectId: SUBJECT_ID.toHexString() },
      { getCollection: async () => collection, random: () => 0.5 },
    );

    assert.equal(firstPage.questions.length, 10);
    assert.equal(firstPage.meta.hasMore, true);
    assert.equal(firstPage.meta.remaining, 4);

    const excluded = firstPage.questions.map((question) => question.id).join(',');
    const secondPage = await getPracticeQuestions(
      {
        subjectId: SUBJECT_ID.toHexString(),
        exclude: excluded,
      },
      { getCollection: async () => collection, random: () => 0.5 },
    );

    assert.equal(secondPage.questions.length, 4);
    assert.equal(secondPage.meta.hasMore, false);
    for (const question of secondPage.questions) {
      assert.equal(excluded.includes(question.id), false);
    }
  });

  it('reviews an answer with correct indexes and explanation', async () => {
    const question = createQuestion(1);
    const collection = createFakeCollection([question]);
    const review = await reviewPracticeAnswer(
      String(question._id),
      { selectedIndexes: [1] },
      { getCollection: async () => collection },
    );

    assert.equal(review.correct, true);
    assert.deepEqual(review.correctIndexes, [1]);
    assert.equal(review.explanation, 'Explanation 1');
  });

  it('rejects missing scope and out-of-range answers', async () => {
    const question = createQuestion(1);
    const collection = createFakeCollection([question]);
    const dependencies = { getCollection: async () => collection };

    await assert.rejects(
      () => getPracticeQuestions({}, dependencies),
      (error: unknown) =>
        error instanceof AppError && error.code === 'VALIDATION_ERROR',
    );

    await assert.rejects(
      () =>
        reviewPracticeAnswer(
          String(question._id),
          { selectedIndexes: [9] },
          dependencies,
        ),
      (error: unknown) =>
        error instanceof AppError && error.code === 'VALIDATION_ERROR',
    );
  });
});
