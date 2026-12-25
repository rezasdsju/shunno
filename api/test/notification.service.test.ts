import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ObjectId } from 'mongodb';
import type { RequestAuth } from '../src/middlewares/internal-auth.js';
import {
  createNotification,
  deleteNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type CreateNotificationInput,
  type NotificationCollection,
  type NotificationDocument,
} from '../src/modules/notifications/notification.service.js';
import { AppError } from '../src/shared/errors.js';

const STUDENT_AUTH: RequestAuth = { userId: 'student-1', role: 'student' };
const OTHER_STUDENT_AUTH: RequestAuth = { userId: 'student-2', role: 'student' };
const SAME_ID_ADMIN_AUTH: RequestAuth = { userId: 'student-1', role: 'admin' };

function matchesFilter(
  document: NotificationDocument,
  filter: Record<string, unknown>,
): boolean {
  return Object.entries(filter).every(([key, expected]) => {
    const actual = (document as unknown as Record<string, unknown>)[key];
    if (key === '_id') {
      return String(actual) === String(expected);
    }
    return actual === expected;
  });
}

function createFakeStore() {
  const documents: NotificationDocument[] = [];

  const collection: NotificationCollection = {
    find(filter) {
      const matched = documents.filter((document) =>
        matchesFilter(document, filter),
      );
      let sortSpec: Record<string, 1 | -1> = {};
      let limitCount = matched.length;
      const cursor = {
        sort(sort: Record<string, 1 | -1>) {
          sortSpec = sort;
          return cursor;
        },
        limit(count: number) {
          limitCount = count;
          return cursor;
        },
        async toArray() {
          const sorted = [...matched].sort((a, b) => {
            for (const [key, direction] of Object.entries(sortSpec)) {
              const left = (a as unknown as Record<string, unknown>)[key];
              const right = (b as unknown as Record<string, unknown>)[key];
              const leftValue =
                left instanceof Date ? left.getTime() : Number(left ?? 0);
              const rightValue =
                right instanceof Date ? right.getTime() : Number(right ?? 0);
              if (leftValue !== rightValue) {
                return (leftValue - rightValue) * direction;
              }
            }
            return 0;
          });
          return sorted.slice(0, limitCount);
        },
      };
      return cursor;
    },
    async findOne(filter) {
      return documents.find((document) => matchesFilter(document, filter)) ?? null;
    },
    async insertOne(document) {
      if (document.dedupeKey) {
        const duplicate = documents.find(
          (entry) => entry.dedupeKey === document.dedupeKey,
        );
        if (duplicate) {
          throw Object.assign(new Error('duplicate key'), { code: 11000 });
        }
      }
      documents.push(document);
      return { acknowledged: true };
    },
    async updateOne(filter, update) {
      const document = documents.find((entry) =>
        matchesFilter(entry, filter),
      );
      if (!document) {
        return { matchedCount: 0, modifiedCount: 0 };
      }
      Object.assign(document, update.$set);
      return { matchedCount: 1, modifiedCount: 1 };
    },
    async updateMany(filter, update) {
      const matched = documents.filter((entry) =>
        matchesFilter(entry, filter),
      );
      for (const document of matched) {
        Object.assign(document, update.$set);
      }
      return { matchedCount: matched.length, modifiedCount: matched.length };
    },
    async deleteOne(filter) {
      const index = documents.findIndex((entry) =>
        matchesFilter(entry, filter),
      );
      if (index < 0) {
        return { deletedCount: 0 };
      }
      documents.splice(index, 1);
      return { deletedCount: 1 };
    },
    async countDocuments(filter) {
      return documents.filter((entry) => matchesFilter(entry, filter)).length;
    },
  };

  let clock = new Date('2026-12-25T10:00:00.000Z').getTime();
  const dependencies = {
    getCollection: async () => collection,
    now: () => {
      clock += 1000;
      return new Date(clock);
    },
  };

  return { documents, dependencies };
}

function createInput(
  overrides: Partial<CreateNotificationInput> = {},
): CreateNotificationInput {
  return {
    userId: STUDENT_AUTH.userId,
    role: 'student',
    type: 'system',
    title: { en: 'Account update', bn: 'অ্যাকাউন্ট আপডেট' },
    body: { en: 'Your account was updated.', bn: 'আপনার অ্যাকাউন্ট আপডেট হয়েছে।' },
    href: '/dashboard/student/notifications',
    ...overrides,
  };
}

describe('notification service', () => {
  it('creates notifications with safe defaults and normalized links', async () => {
    const { documents, dependencies } = createFakeStore();

    const created = await createNotification(
      createInput({ href: '//evil.example/phish' }),
      dependencies,
    );
    assert.equal(created.read, false);
    assert.equal(created.readAt, null);
    assert.equal(created.href, null);
    assert.equal(created.title.bn, 'অ্যাকাউন্ট আপডেট');
    assert.equal(documents.length, 1);
    assert.equal(documents[0]?.read, false);

    const withHref = await createNotification(
      createInput({
        userId: OTHER_STUDENT_AUTH.userId,
        href: '/dashboard/student/exams',
      }),
      dependencies,
    );
    assert.equal(withHref.href, '/dashboard/student/exams');
  });

  it('rejects invalid notification payloads and unknown fields', async () => {
    const { documents, dependencies } = createFakeStore();

    await assert.rejects(
      () =>
        createNotification(
          createInput({ title: { en: '', bn: 'শিরোনাম' } }),
          dependencies,
        ),
      (error: unknown) =>
        error instanceof AppError && error.code === 'VALIDATION_ERROR',
    );
    await assert.rejects(
      () =>
        createNotification(
          {
            ...createInput(),
            role: 'owner',
          } as unknown as CreateNotificationInput,
          dependencies,
        ),
      (error: unknown) =>
        error instanceof AppError && error.code === 'VALIDATION_ERROR',
    );
    await assert.rejects(
      () =>
        createNotification(
          {
            ...createInput(),
            unexpected: true,
          } as unknown as CreateNotificationInput,
          dependencies,
        ),
      (error: unknown) =>
        error instanceof AppError && error.code === 'VALIDATION_ERROR',
    );
    assert.equal(documents.length, 0);
  });

  it('deduplicates events per user and keeps notifications isolated by role', async () => {
    const { documents, dependencies } = createFakeStore();

    const first = await createNotification(
      createInput({ dedupeKey: 'exam-submitted:session-1' }),
      dependencies,
    );
    const duplicate = await createNotification(
      createInput({
        dedupeKey: 'exam-submitted:session-1',
        title: { en: 'Changed title', bn: 'পরিবর্তিত শিরোনাম' },
      }),
      dependencies,
    );
    const otherUser = await createNotification(
      createInput({
        userId: OTHER_STUDENT_AUTH.userId,
        dedupeKey: 'exam-submitted:session-1',
      }),
      dependencies,
    );
    const sameIdDifferentRole = await createNotification(
      createInput({
        userId: SAME_ID_ADMIN_AUTH.userId,
        role: 'admin',
        dedupeKey: 'exam-submitted:session-1',
      }),
      dependencies,
    );

    assert.equal(duplicate.id, first.id);
    assert.equal(duplicate.title.en, 'Account update');
    assert.notEqual(otherUser.id, first.id);
    assert.notEqual(sameIdDifferentRole.id, first.id);
    assert.equal(documents.length, 3);
    assert.equal(
      documents[0]?.dedupeKey,
      'exam-submitted:session-1:student:student-1',
    );
    assert.equal(
      documents[1]?.dedupeKey,
      'exam-submitted:session-1:student:student-2',
    );
    assert.equal(
      documents[2]?.dedupeKey,
      'exam-submitted:session-1:admin:student-1',
    );
  });

  it('lists only the authenticated user and role with unread metadata', async () => {
    const { dependencies } = createFakeStore();
    const studentFirst = await createNotification(createInput(), dependencies);
    const studentSecond = await createNotification(createInput(), dependencies);
    await createNotification(
      createInput({ userId: OTHER_STUDENT_AUTH.userId }),
      dependencies,
    );
    await createNotification(
      createInput({
        userId: SAME_ID_ADMIN_AUTH.userId,
        role: 'admin',
      }),
      dependencies,
    );

    const studentList = await listNotifications(
      STUDENT_AUTH,
      {},
      dependencies,
    );
    assert.equal(studentList.data.length, 2);
    assert.deepEqual(studentList.meta, { total: 2, unreadCount: 2 });

    const otherList = await listNotifications(
      OTHER_STUDENT_AUTH,
      {},
      dependencies,
    );
    assert.equal(otherList.data.length, 1);
    const adminList = await listNotifications(
      SAME_ID_ADMIN_AUTH,
      {},
      dependencies,
    );
    assert.equal(adminList.data.length, 1);

    await markNotificationRead(STUDENT_AUTH, studentFirst.id, dependencies);
    const afterRead = await listNotifications(STUDENT_AUTH, {}, dependencies);
    assert.deepEqual(afterRead.meta, { total: 2, unreadCount: 1 });

    const unreadOnly = await listNotifications(
      STUDENT_AUTH,
      { filter: 'unread' },
      dependencies,
    );
    assert.equal(unreadOnly.data.length, 1);
    assert.equal(unreadOnly.data[0]?.id, studentSecond.id);
    assert.deepEqual(unreadOnly.meta, { total: 1, unreadCount: 1 });

    await assert.rejects(
      () => listNotifications(STUDENT_AUTH, { filter: 'read' }, dependencies),
      (error: unknown) =>
        error instanceof AppError && error.code === 'VALIDATION_ERROR',
    );
    await assert.rejects(
      () =>
        listNotifications(
          STUDENT_AUTH,
          { filter: 'all', extra: '1' },
          dependencies,
        ),
      (error: unknown) =>
        error instanceof AppError && error.code === 'VALIDATION_ERROR',
    );
  });

  it('marks a notification read only for its owner and preserves the first read time', async () => {
    const { dependencies } = createFakeStore();
    const created = await createNotification(createInput(), dependencies);

    const read = await markNotificationRead(
      STUDENT_AUTH,
      created.id,
      dependencies,
    );
    assert.equal(read.read, true);
    assert.equal(read.readAt, '2026-12-25T10:00:02.000Z');

    const readAgain = await markNotificationRead(
      STUDENT_AUTH,
      created.id,
      dependencies,
    );
    assert.equal(readAgain.readAt, read.readAt);

    await assert.rejects(
      () => markNotificationRead(OTHER_STUDENT_AUTH, created.id, dependencies),
      (error: unknown) =>
        error instanceof AppError && error.code === 'NOT_FOUND',
    );
    await assert.rejects(
      () => markNotificationRead(SAME_ID_ADMIN_AUTH, created.id, dependencies),
      (error: unknown) =>
        error instanceof AppError && error.code === 'NOT_FOUND',
    );
    await assert.rejects(
      () => markNotificationRead(STUDENT_AUTH, 'not-an-id', dependencies),
      (error: unknown) =>
        error instanceof AppError && error.code === 'VALIDATION_ERROR',
    );
  });

  it('marks all unread notifications read and deletes only owned notifications', async () => {
    const { documents, dependencies } = createFakeStore();
    await createNotification(createInput(), dependencies);
    await createNotification(createInput(), dependencies);
    const foreign = await createNotification(
      createInput({ userId: OTHER_STUDENT_AUTH.userId }),
      dependencies,
    );

    const result = await markAllNotificationsRead(STUDENT_AUTH, dependencies);
    assert.equal(result.modifiedCount, 2);

    const ownDocuments = documents.filter(
      (document) => document.userId === STUDENT_AUTH.userId,
    );
    assert.equal(ownDocuments.every((document) => document.read), true);
    assert.equal(
      documents.find((document) => document.userId === OTHER_STUDENT_AUTH.userId)
        ?.read,
      false,
    );

    const ownId = ownDocuments[0]!._id;
    await deleteNotification(STUDENT_AUTH, String(ownId), dependencies);
    assert.equal(
      documents.some((document) => String(document._id) === String(ownId)),
      false,
    );

    await assert.rejects(
      () => deleteNotification(STUDENT_AUTH, foreign.id, dependencies),
      (error: unknown) =>
        error instanceof AppError && error.code === 'NOT_FOUND',
    );
    await assert.rejects(
      () => deleteNotification(STUDENT_AUTH, 'bad-id', dependencies),
      (error: unknown) =>
        error instanceof AppError && error.code === 'VALIDATION_ERROR',
    );
    assert.equal(documents.length, 2);
  });

  it('returns a stable id string for created notifications', async () => {
    const { documents, dependencies } = createFakeStore();
    const created = await createNotification(createInput(), dependencies);
    assert.equal(ObjectId.isValid(created.id), true);
    assert.equal(String(documents[0]?._id), created.id);
  });
});
