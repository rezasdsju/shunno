import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ObjectId } from 'mongodb';
import type { QuestionDocument } from '../src/modules/academic/questions/question.types.js';
import {
  createAdminQuestion,
  deleteAdminQuestion,
  updateAdminQuestion,
} from '../src/modules/academic/questions/question.admin.service.js';
import { AppError } from '../src/shared/errors.js';

const CLASS_ID = new ObjectId('507f1f77bcf86cd799439031');
const SUBJECT_ID = new ObjectId('507f1f77bcf86cd799439011');
const CHAPTER_ID = new ObjectId('507f1f77bcf86cd799439021');

function createFakeStore() {
  const documents: QuestionDocument[] = [];

  const collection = {
    find() {
      return {
        sort() {
          return {
            skip() {
              return {
                limit() {
                  return { toArray: async () => documents };
                },
              };
            },
          };
        },
      };
    },
    countDocuments: async () => documents.length,
    findOne: async (filter: Record<string, unknown>) => {
      if (filter._id) {
        return (
          documents.find(
            (document) => String(document._id) === String(filter._id),
          ) ?? null
        );
      }
      if (filter.dedupeKey) {
        return (
          documents.find((document) => document.dedupeKey === filter.dedupeKey) ??
          null
        );
      }
      return null;
    },
    insertOne: async (document: Record<string, unknown>) => {
      documents.push(document as unknown as QuestionDocument);
      return { acknowledged: true };
    },
    updateOne: async (
      filter: Record<string, unknown>,
      update: Record<string, unknown>,
    ) => {
      const index = documents.findIndex(
        (document) => String(document._id) === String(filter._id),
      );
      if (index < 0) {
        return { matchedCount: 0 };
      }
      const next = {
        ...documents[index]!,
        ...((update.$set ?? {}) as Partial<QuestionDocument>),
      };
      const unset = (update.$unset ?? {}) as Record<string, unknown>;
      for (const key of Object.keys(unset)) {
        delete (next as Record<string, unknown>)[key];
      }
      documents[index] = next;
      return { matchedCount: 1 };
    },
    deleteOne: async (filter: Record<string, unknown>) => {
      const index = documents.findIndex(
        (document) => String(document._id) === String(filter._id),
      );
      if (index < 0) {
        return { deletedCount: 0 };
      }
      documents.splice(index, 1);
      return { deletedCount: 1 };
    },
  };

  const academic = (id: ObjectId, extra: Record<string, unknown>) => ({
    findOne: async (filter: Record<string, unknown>) =>
      String(filter._id) === String(id) ? { _id: id, ...extra } : null,
  });

  return {
    documents,
    dependencies: {
      getCollection: async () => collection,
      academics: {
        getClasses: async () =>
          academic(CLASS_ID, { name: 'Government Job' }) as never,
        getSubjects: async () =>
          academic(SUBJECT_ID, {
            name: 'English',
            classId: CLASS_ID,
          }) as never,
        getChapters: async () =>
          academic(CHAPTER_ID, {
            name: 'Idioms and Phrases',
            subjectId: SUBJECT_ID,
          }) as never,
      },
      now: () => new Date('2026-12-23T10:00:00.000Z'),
    },
  };
}

const validInput = {
  classId: CLASS_ID.toHexString(),
  subjectId: SUBJECT_ID.toHexString(),
  chapterId: CHAPTER_ID.toHexString(),
  type: 'mcq',
  question: 'What does the idiom "a blessing in disguise" mean?',
  options: [
    'A hidden benefit',
    'A sudden loss',
    'A lucky charm',
    'A difficult task',
  ],
  correctIndexes: [0],
  explanation:
    'The idiom refers to something that seems bad at first but turns out to be beneficial.',
  difficulty: 'medium',
  marks: 1,
  status: 'published',
  code: 'ENG-IDIOM-001',
  tags: ['idioms'],
};

describe('admin question management', () => {
  it('creates, updates and deletes a question with academic snapshots', async () => {
    const { documents, dependencies } = createFakeStore();
    const created = await createAdminQuestion(validInput, { userId: 'admin-1' }, dependencies);

    assert.equal(documents.length, 1);
    assert.equal(created.className, 'Government Job');
    assert.equal(created.subjectName, 'English');
    assert.equal(created.chapterName, 'Idioms and Phrases');
    assert.deepEqual(created.correctIndexes, [0]);
    assert.equal(documents[0]?.createdBy, 'admin-1');

    const updated = await updateAdminQuestion(
      created.id,
      { ...validInput, question: 'What does the idiom "a blessing in disguise" mean in English?' },
      { userId: 'admin-1' },
      dependencies,
    );
    assert.equal(updated.id, created.id);
    assert.match(updated.question, /in English/);

    const deleted = await deleteAdminQuestion(created.id, dependencies);
    assert.equal(deleted.deleted, true);
    assert.equal(documents.length, 0);

    await assert.rejects(
      () => deleteAdminQuestion(created.id, dependencies),
      (error: unknown) =>
        error instanceof AppError && error.code === 'NOT_FOUND',
    );
  });

  it('allows optional chapters when creating and updating questions', async () => {
    const { documents, dependencies } = createFakeStore();
    const { chapterId: _omittedChapter, ...withoutChapter } = validInput;

    const created = await createAdminQuestion(
      {
        ...withoutChapter,
        question: 'What is a synonym for "happy"?',
      },
      { userId: 'admin-1' },
      dependencies,
    );
    assert.equal(created.chapterId, null);
    assert.equal(created.chapterName, null);
    assert.equal(documents[0]?.chapterId, null);
    assert.equal(documents[0]?.chapterName, null);

    const explicitNull = await createAdminQuestion(
      {
        ...validInput,
        chapterId: null,
        question: 'What is a synonym for "quick"?',
      },
      { userId: 'admin-1' },
      dependencies,
    );
    assert.equal(explicitNull.chapterId, null);
    assert.equal(explicitNull.chapterName, null);

    const updated = await updateAdminQuestion(
      created.id,
      {
        ...validInput,
        chapterId: null,
        question: 'What is a synonym for "joyful"?',
      },
      { userId: 'admin-1' },
      dependencies,
    );
    assert.equal(updated.chapterId, null);
    assert.equal(updated.chapterName, null);
    assert.equal(
      documents.find((document) => String(document._id) === created.id)
        ?.chapterId,
      null,
    );

    await assert.rejects(
      () =>
        createAdminQuestion(
          {
            ...validInput,
            chapterId: 'not-an-object-id',
            question: 'What is a synonym for "calm"?',
          },
          { userId: 'admin-1' },
          dependencies,
        ),
      (error: unknown) =>
        error instanceof AppError && error.code === 'VALIDATION_ERROR',
    );
  });

  it('rejects duplicate questions and invalid option shapes', async () => {
    const { dependencies } = createFakeStore();
    await createAdminQuestion(validInput, { userId: 'admin-1' }, dependencies);

    await assert.rejects(
      () =>
        createAdminQuestion(validInput, { userId: 'admin-1' }, dependencies),
      (error: unknown) =>
        error instanceof AppError && error.code === 'DUPLICATE_QUESTION',
    );

    await assert.rejects(
      () =>
        createAdminQuestion(
          { ...validInput, question: 'Another question?', options: ['A', 'B', 'C'] },
          { userId: 'admin-1' },
          dependencies,
        ),
      (error: unknown) =>
        error instanceof AppError && error.code === 'VALIDATION_ERROR',
    );
  });

  it('persists optional exam sources and removes the field when cleared', async () => {
    const { documents, dependencies } = createFakeStore();

    const withoutSources = await createAdminQuestion(
      {
        ...validInput,
        question: 'What does the idiom "a piece of cake" mean?',
      },
      { userId: 'admin-1' },
      dependencies,
    );
    assert.deepEqual(withoutSources.examSources, []);
    const storedWithoutSources = documents.find(
      (document) => String(document._id) === withoutSources.id,
    );
    assert.ok(storedWithoutSources);
    assert.equal('examSources' in storedWithoutSources, false);

    const created = await createAdminQuestion(
      {
        ...validInput,
        question: 'What does the idiom "a blessing in disguise" mean?',
        examSources: [' DU(C) 12-13 ', 'এনবিয়ারের এর সহকারি রাজস্ব কর্মকর্তা'],
      },
      { userId: 'admin-1' },
      dependencies,
    );
    assert.deepEqual(created.examSources, [
      'DU(C) 12-13',
      'এনবিয়ারের এর সহকারি রাজস্ব কর্মকর্তা',
    ]);
    assert.deepEqual(
      documents.find((document) => String(document._id) === created.id)
        ?.examSources,
      ['DU(C) 12-13', 'এনবিয়ারের এর সহকারি রাজস্ব কর্মকর্তা'],
    );

    const updated = await updateAdminQuestion(
      created.id,
      {
        ...validInput,
        question: 'What does the idiom "a blessing in disguise" mean?',
        examSources: ['RU(A) 15-16'],
      },
      { userId: 'admin-1' },
      dependencies,
    );
    assert.deepEqual(updated.examSources, ['RU(A) 15-16']);
    assert.deepEqual(
      documents.find((document) => String(document._id) === created.id)
        ?.examSources,
      ['RU(A) 15-16'],
    );

    const cleared = await updateAdminQuestion(
      created.id,
      {
        ...validInput,
        question: 'What does the idiom "a blessing in disguise" mean?',
        examSources: [],
      },
      { userId: 'admin-1' },
      dependencies,
    );
    assert.deepEqual(cleared.examSources, []);
    const storedCleared = documents.find(
      (document) => String(document._id) === created.id,
    );
    assert.ok(storedCleared);
    assert.equal('examSources' in storedCleared, false);

    const omitted = await updateAdminQuestion(
      created.id,
      {
        ...validInput,
        question: 'What does the idiom "a blessing in disguise" mean?',
      },
      { userId: 'admin-1' },
      dependencies,
    );
    assert.deepEqual(omitted.examSources, []);
  });

  it('validates optional exam sources strictly', async () => {
    const { documents, dependencies } = createFakeStore();
    const invalidSources: unknown[] = [
      'not-an-array',
      [''],
      ['   '],
      ['x'.repeat(121)],
      Array.from({ length: 51 }, (_, index) => `Exam ${index + 1}`),
    ];

    for (const examSources of invalidSources) {
      await assert.rejects(
        () =>
          createAdminQuestion(
            { ...validInput, examSources },
            { userId: 'admin-1' },
            dependencies,
          ),
        (error: unknown) =>
          error instanceof AppError && error.code === 'VALIDATION_ERROR',
      );
    }

    await assert.rejects(
      () =>
        createAdminQuestion(
          {
            ...validInput,
            examSources: ['11th BCS'],
            unexpectedField: true,
          },
          { userId: 'admin-1' },
          dependencies,
        ),
      (error: unknown) =>
        error instanceof AppError && error.code === 'VALIDATION_ERROR',
    );
    assert.equal(documents.length, 0);
  });
});
