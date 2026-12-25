import type { Db, IndexDescription } from 'mongodb';

type CollectionIndexes = {
  collection: string;
  indexes: IndexDescription[];
};

/**
 * Indexes match the public read paths and content uniqueness invariants.
 * Audit existing collections for duplicate codes before applying unique
 * indexes to a populated database.
 */
export const ACADEMIC_INDEXES: CollectionIndexes[] = [
  {
    collection: 'classes',
    indexes: [
      { key: { status: 1, name: 1 }, name: 'status_name' },
      { key: { code: 1 }, name: 'unique_code', unique: true },
    ],
  },
  {
    collection: 'subjects',
    indexes: [
      { key: { status: 1, name: 1 }, name: 'status_name' },
      { key: { classId: 1, name: 1 }, name: 'class_name' },
      {
        key: { classId: 1, code: 1 },
        name: 'unique_class_code',
        unique: true,
      },
    ],
  },
  {
    collection: 'chapters',
    indexes: [
      { key: { status: 1, name: 1 }, name: 'status_name' },
      { key: { subjectId: 1, name: 1 }, name: 'subject_name' },
      { key: { classId: 1, name: 1 }, name: 'class_name' },
      {
        key: { subjectId: 1, code: 1 },
        name: 'unique_subject_code',
        unique: true,
      },
    ],
  },
  {
    collection: 'questions',
    indexes: [
      {
        key: { status: 1, subjectId: 1, difficulty: 1 },
        name: 'status_subject_difficulty',
      },
      { key: { status: 1, chapterId: 1 }, name: 'status_chapter' },
      { key: { status: 1, classId: 1 }, name: 'status_class' },
      {
        key: { dedupeKey: 1 },
        name: 'unique_dedupe_key',
        unique: true,
        sparse: true,
      },
    ],
  },
  {
    collection: 'profiles',
    indexes: [{ key: { role: 1, updatedAt: -1 }, name: 'role_updated' }],
  },
  {
    collection: 'exam_sessions',
    indexes: [
      { key: { ownerId: 1, status: 1 }, name: 'owner_status' },
      { key: { ownerId: 1, submittedAt: -1 }, name: 'owner_submitted' },
    ],
  },
  {
    collection: 'notifications',
    indexes: [
      { key: { userId: 1, role: 1, createdAt: -1 }, name: 'user_role_created' },
      { key: { userId: 1, role: 1, read: 1 }, name: 'user_role_read' },
      {
        key: { dedupeKey: 1 },
        name: 'unique_dedupe_key',
        unique: true,
        sparse: true,
      },
    ],
  },
  {
    collection: 'notes',
    indexes: [
      { key: { status: 1, createdAt: -1 }, name: 'status_created' },
      {
        key: { status: 1, subjectId: 1, chapterId: 1 },
        name: 'status_subject_chapter',
      },
      { key: { classId: 1, status: 1 }, name: 'class_status' },
    ],
  },
];

export async function ensureIndexes(db: Db): Promise<void> {
  for (const { collection, indexes } of ACADEMIC_INDEXES) {
    for (const index of indexes) {
      await db.collection(collection).createIndexes([index]);
    }
  }
}
