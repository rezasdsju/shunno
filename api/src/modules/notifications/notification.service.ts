import { ObjectId } from 'mongodb';
import { z } from 'zod';
import { getDatabase } from '../../config/database.js';
import type { RequestAuth } from '../../middlewares/internal-auth.js';
import { notFoundError } from '../../shared/errors.js';
import {
  objectIdStringSchema,
  parseWithSchema,
} from '../../shared/validation.js';

export const NOTIFICATIONS_COLLECTION = 'notifications';

export type NotificationRole = RequestAuth['role'];

export type NotificationLocalizedText = {
  en: string;
  bn: string;
};

export type NotificationDocument = {
  _id: ObjectId;
  userId: string;
  role: NotificationRole;
  type: string;
  title: NotificationLocalizedText;
  body: NotificationLocalizedText;
  href: string | null;
  read: boolean;
  readAt: Date | null;
  createdAt: Date;
  dedupeKey?: string;
};

export type NotificationView = {
  id: string;
  type: string;
  title: NotificationLocalizedText;
  body: NotificationLocalizedText;
  href: string | null;
  read: boolean;
  readAt: string | null;
  createdAt: string;
};

export type NotificationListMeta = {
  total: number;
  unreadCount: number;
};

export type NotificationListResult = {
  data: NotificationView[];
  meta: NotificationListMeta;
};

export type CreateNotificationInput = {
  userId: string;
  role: NotificationRole;
  type: string;
  title: NotificationLocalizedText;
  body: NotificationLocalizedText;
  href?: string | null;
  dedupeKey?: string;
};

export type NotificationCollection = {
  find(filter: Record<string, unknown>): {
    sort(
      sort: Record<string, 1 | -1>,
    ): {
      limit(count: number): { toArray(): Promise<NotificationDocument[]> };
    };
  };
  findOne(filter: Record<string, unknown>): Promise<NotificationDocument | null>;
  insertOne(document: NotificationDocument): Promise<unknown>;
  updateOne(
    filter: Record<string, unknown>,
    update: Record<string, unknown>,
  ): Promise<{ matchedCount?: number; modifiedCount?: number }>;
  updateMany(
    filter: Record<string, unknown>,
    update: Record<string, unknown>,
  ): Promise<{ matchedCount?: number; modifiedCount?: number }>;
  deleteOne(filter: Record<string, unknown>): Promise<{ deletedCount?: number }>;
  countDocuments(filter: Record<string, unknown>): Promise<number>;
};

export type NotificationDependencies = {
  getCollection?: () => Promise<NotificationCollection>;
  now?: () => Date;
};

const notificationListQuerySchema = z
  .object({
    filter: z.enum(['all', 'unread']).optional().default('all'),
  })
  .strict();

export const notificationActionBodySchema = z
  .object({
    action: z.literal('mark-all-read'),
  })
  .strict();

const localizedTextSchema = z
  .object({
    en: z.string().trim().min(1).max(240),
    bn: z.string().trim().min(1).max(240),
  })
  .strict();

const createNotificationSchema = z
  .object({
    userId: z.string().trim().min(1).max(128),
    role: z.enum(['admin', 'student']),
    type: z.string().trim().min(1).max(60),
    title: localizedTextSchema,
    body: localizedTextSchema,
    href: z.string().trim().max(400).nullable().optional(),
    dedupeKey: z.string().trim().max(240).optional(),
  })
  .strict();

async function defaultGetCollection(): Promise<NotificationCollection> {
  const database = await getDatabase();
  return database.collection<NotificationDocument>(
    NOTIFICATIONS_COLLECTION,
  ) as unknown as NotificationCollection;
}

function toView(document: NotificationDocument): NotificationView {
  return {
    id: String(document._id),
    type: document.type,
    title: document.title,
    body: document.body,
    href: document.href ?? null,
    read: Boolean(document.read),
    readAt: document.readAt ? new Date(document.readAt).toISOString() : null,
    createdAt: new Date(document.createdAt).toISOString(),
  };
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: number }).code === 11000
  );
}

function normalizeHref(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed || !trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return null;
  }
  return trimmed;
}

export async function createNotification(
  rawInput: CreateNotificationInput,
  dependencies: NotificationDependencies = {},
): Promise<NotificationView> {
  const input = parseWithSchema(createNotificationSchema, rawInput);
  const getCollection = dependencies.getCollection ?? defaultGetCollection;
  const collection = await getCollection();
  const dedupeKey = input.dedupeKey;
  const userScopedDedupeKey = dedupeKey
    ? `${dedupeKey}:${input.role}:${input.userId}`
    : undefined;

  if (userScopedDedupeKey) {
    const existing = await collection.findOne({
      dedupeKey: userScopedDedupeKey,
    });
    if (existing) {
      return toView(existing);
    }
  }

  const now = dependencies.now?.() ?? new Date();
  const document: NotificationDocument = {
    _id: new ObjectId(),
    userId: input.userId,
    role: input.role,
    type: input.type,
    title: input.title,
    body: input.body,
    href: normalizeHref(input.href),
    read: false,
    readAt: null,
    createdAt: now,
    ...(userScopedDedupeKey ? { dedupeKey: userScopedDedupeKey } : {}),
  };

  try {
    await collection.insertOne(document);
  } catch (error) {
    if (userScopedDedupeKey && isDuplicateKeyError(error)) {
      const existing = await collection.findOne({
        dedupeKey: userScopedDedupeKey,
      });
      if (existing) {
        return toView(existing);
      }
    }
    throw error;
  }

  return toView(document);
}

export async function listNotifications(
  auth: RequestAuth,
  rawQuery: unknown = {},
  dependencies: NotificationDependencies = {},
): Promise<NotificationListResult> {
  const query = parseWithSchema(notificationListQuerySchema, rawQuery);
  const getCollection = dependencies.getCollection ?? defaultGetCollection;
  const collection = await getCollection();
  const baseFilter = { userId: auth.userId, role: auth.role };
  const listFilter =
    query.filter === 'unread'
      ? { ...baseFilter, read: false }
      : baseFilter;

  const [documents, total, unreadCount] = await Promise.all([
    collection
      .find(listFilter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(100)
      .toArray(),
    collection.countDocuments(listFilter),
    collection.countDocuments({ ...baseFilter, read: false }),
  ]);

  return {
    data: documents.map(toView),
    meta: { total, unreadCount },
  };
}

export async function markNotificationRead(
  auth: RequestAuth,
  rawId: unknown,
  dependencies: NotificationDependencies = {},
): Promise<NotificationView> {
  const id = parseWithSchema(objectIdStringSchema, rawId);
  const getCollection = dependencies.getCollection ?? defaultGetCollection;
  const collection = await getCollection();
  const objectId = new ObjectId(id);
  const ownership = { _id: objectId, userId: auth.userId, role: auth.role };
  const now = dependencies.now?.() ?? new Date();

  await collection.updateOne(
    { ...ownership, read: false },
    { $set: { read: true, readAt: now } },
  );

  const document = await collection.findOne(ownership);
  if (!document) {
    throw notFoundError('Notification not found.');
  }

  return toView(document);
}

export async function markAllNotificationsRead(
  auth: RequestAuth,
  dependencies: NotificationDependencies = {},
): Promise<{ modifiedCount: number }> {
  const getCollection = dependencies.getCollection ?? defaultGetCollection;
  const collection = await getCollection();
  const now = dependencies.now?.() ?? new Date();
  const result = await collection.updateMany(
    { userId: auth.userId, role: auth.role, read: false },
    { $set: { read: true, readAt: now } },
  );

  return { modifiedCount: result.modifiedCount ?? 0 };
}

export async function deleteNotification(
  auth: RequestAuth,
  rawId: unknown,
  dependencies: NotificationDependencies = {},
): Promise<void> {
  const id = parseWithSchema(objectIdStringSchema, rawId);
  const getCollection = dependencies.getCollection ?? defaultGetCollection;
  const collection = await getCollection();
  const result = await collection.deleteOne({
    _id: new ObjectId(id),
    userId: auth.userId,
    role: auth.role,
  });

  if (!result.deletedCount) {
    throw notFoundError('Notification not found.');
  }
}

export async function listAdminUserIds(): Promise<string[]> {
  const database = await getDatabase();
  const users = await database
    .collection('user')
    .find({ role: 'admin' })
    .project<{ _id: unknown }>({ _id: 1 })
    .toArray();

  return users.map((user) => String(user._id));
}
