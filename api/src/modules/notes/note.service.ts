import { ObjectId, type Collection, type Filter } from 'mongodb';
import { z } from 'zod';
import { getDatabase } from '../../config/database.js';
import type { RequestAuth } from '../../middlewares/internal-auth.js';
import { AppError, notFoundError } from '../../shared/errors.js';
import { log } from '../../shared/logger.js';
import {
  buildPaginationMeta,
  paginationSkip,
  type PaginationMeta,
} from '../../shared/pagination.js';
import {
  emptyStringToUndefined,
  escapeRegExp,
  objectIdStringSchema,
  optionalObjectIdQuerySchema,
  optionalQueryStringSchema,
  parseWithSchema,
} from '../../shared/validation.js';
import {
  buildNoteStoragePath,
  createSupabaseStorageAdapter,
  sanitizePdfFileName,
  validatePdfUpload,
  type DownloadedPdf,
  type NoteStorageAdapter,
} from './supabase-storage.js';

export type NoteStatus = 'published' | 'draft';

export type NoteDocument = {
  _id: ObjectId;
  title: { en: string; bn: string };
  description: string;
  classId: ObjectId | null;
  className: string | null;
  subjectId: ObjectId | null;
  subjectName: string | null;
  chapterId: ObjectId | null;
  chapterName: string | null;
  status: NoteStatus;
  tags: string[];
  fileName: string;
  storagePath: string;
  mimeType: 'application/pdf';
  fileSizeBytes: number;
  downloads: number;
  uploadedBy: string;
  uploadedByName: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type NoteDto = {
  id: string;
  title: { en: string; bn: string };
  description: string;
  classId: string | null;
  className: string | null;
  subjectId: string | null;
  subjectName: string | null;
  chapterId: string | null;
  chapterName: string | null;
  status: NoteStatus;
  tags: string[];
  fileName: string;
  mimeType: 'application/pdf';
  fileSizeBytes: number;
  downloads: number;
  uploadedByName: string | null;
  createdAt: string;
  updatedAt: string;
};

export type NoteListSummary = {
  total: number;
  published: number;
  drafts: number;
  downloads: number;
  totalSizeBytes: number;
};

export type NoteFilterOption = {
  id: string;
  name: string;
  classId?: string | null;
  subjectId?: string | null;
  noteCount: number;
};

export type NotesOptionsDto = {
  classes: NoteFilterOption[];
  subjects: NoteFilterOption[];
  chapters: NoteFilterOption[];
};

const noteStatusSchema = z.enum(['published', 'draft']);

const optionalNullableObjectId = z.preprocess(
  (value) => {
    if (value === null || value === undefined) return null;
    if (typeof value === 'string' && value.trim() === '') return null;
    return value;
  },
  objectIdStringSchema.nullable().optional(),
);

const tagsSchema = z.preprocess(
  (value) => {
    if (Array.isArray(value)) {
      return value
        .map((item) => (typeof item === 'string' ? item.trim() : ''))
        .filter(Boolean);
    }
    if (typeof value === 'string') {
      return value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
    }
    return undefined;
  },
  z.array(z.string().min(1).max(40)).max(10).optional(),
);

export const noteMetaCreateSchema = z
  .object({
    titleEn: z.string().trim().min(2).max(160),
    titleBn: z.preprocess(
      emptyStringToUndefined,
      z.string().trim().min(1).max(160).optional(),
    ),
    description: z.preprocess(
      emptyStringToUndefined,
      z.string().trim().max(1000).optional(),
    ),
    classId: optionalNullableObjectId,
    subjectId: optionalNullableObjectId,
    chapterId: optionalNullableObjectId,
    status: noteStatusSchema.default('published'),
    tags: tagsSchema,
    fileName: z.preprocess(
      emptyStringToUndefined,
      z.string().trim().min(1).max(160).optional(),
    ),
  })
  .strict();

export const noteMetaUpdateSchema = z
  .object({
    titleEn: z.string().trim().min(2).max(160).optional(),
    titleBn: z.preprocess(
      (value) => (value === '' ? '' : value),
      z.string().trim().max(160).optional(),
    ),
    description: z.string().trim().max(1000).optional(),
    classId: optionalNullableObjectId,
    subjectId: optionalNullableObjectId,
    chapterId: optionalNullableObjectId,
    status: noteStatusSchema.optional(),
    tags: tagsSchema,
  })
  .strict()
  .refine(
    (payload) => Object.values(payload).some((value) => value !== undefined),
    { message: 'Provide at least one field to update.' },
  );

export const listNotesQuerySchema = z
  .object({
    q: optionalQueryStringSchema(100),
    classId: optionalObjectIdQuerySchema,
    subjectId: optionalObjectIdQuerySchema,
    chapterId: optionalObjectIdQuerySchema,
    status: z.preprocess(
      emptyStringToUndefined,
      z.enum(['all', 'published', 'draft']).optional(),
    ),
    page: z.preprocess(
      emptyStringToUndefined,
      z.coerce.number().int().min(1).default(1),
    ),
    limit: z.preprocess(
      emptyStringToUndefined,
      z.coerce.number().int().min(1).max(50).default(12),
    ),
  })
  .strict();

export type AcademicRef = {
  _id: ObjectId;
  name?: string;
  classId?: ObjectId;
  subjectId?: ObjectId;
};

type ResolvedAcademics = {
  classId: ObjectId | null;
  className: string | null;
  subjectId: ObjectId | null;
  subjectName: string | null;
  chapterId: ObjectId | null;
  chapterName: string | null;
};

export type NoteServiceDeps = {
  notesCollection?: Collection<NoteDocument>;
  classesCollection?: Collection<AcademicRef>;
  subjectsCollection?: Collection<AcademicRef>;
  chaptersCollection?: Collection<AcademicRef>;
  storage?: NoteStorageAdapter;
};

const defaultStorage = createSupabaseStorageAdapter();

async function getNotesCollection(deps?: NoteServiceDeps) {
  if (deps?.notesCollection) {
    return deps.notesCollection;
  }
  const db = await getDatabase();
  return db.collection<NoteDocument>('notes');
}

async function getAcademicCollections(deps?: NoteServiceDeps) {
  if (deps?.classesCollection && deps?.subjectsCollection && deps?.chaptersCollection) {
    return {
      classes: deps.classesCollection,
      subjects: deps.subjectsCollection,
      chapters: deps.chaptersCollection,
    };
  }
  const db = await getDatabase();
  return {
    classes: deps?.classesCollection ?? db.collection<AcademicRef>('classes'),
    subjects: deps?.subjectsCollection ?? db.collection<AcademicRef>('subjects'),
    chapters: deps?.chaptersCollection ?? db.collection<AcademicRef>('chapters'),
  };
}

function getStorage(deps?: NoteServiceDeps): NoteStorageAdapter {
  return deps?.storage ?? defaultStorage;
}

export function mapNoteToDto(doc: NoteDocument): NoteDto {
  return {
    id: doc._id.toHexString(),
    title: {
      en: doc.title.en,
      bn: doc.title.bn || doc.title.en,
    },
    description: doc.description || '',
    classId: doc.classId ? doc.classId.toHexString() : null,
    className: doc.className ?? null,
    subjectId: doc.subjectId ? doc.subjectId.toHexString() : null,
    subjectName: doc.subjectName ?? null,
    chapterId: doc.chapterId ? doc.chapterId.toHexString() : null,
    chapterName: doc.chapterName ?? null,
    status: doc.status,
    tags: Array.isArray(doc.tags) ? doc.tags : [],
    fileName: doc.fileName,
    mimeType: 'application/pdf',
    fileSizeBytes: doc.fileSizeBytes,
    downloads: doc.downloads ?? 0,
    uploadedByName: doc.uploadedByName ?? null,
    createdAt:
      doc.createdAt instanceof Date
        ? doc.createdAt.toISOString()
        : new Date(doc.createdAt).toISOString(),
    updatedAt:
      doc.updatedAt instanceof Date
        ? doc.updatedAt.toISOString()
        : new Date(doc.updatedAt).toISOString(),
  };
}

function parseObjectId(id: string): ObjectId {
  const parsed = parseWithSchema(objectIdStringSchema, id);
  return new ObjectId(parsed);
}

async function resolveAcademicRefs(
  input: {
    classId?: string | null;
    subjectId?: string | null;
    chapterId?: string | null;
  },
  deps?: NoteServiceDeps,
): Promise<ResolvedAcademics> {
  const { classes, subjects, chapters } = await getAcademicCollections(deps);

  let classDoc: AcademicRef | null = null;
  let subjectDoc: AcademicRef | null = null;
  let chapterDoc: AcademicRef | null = null;

  if (input.chapterId) {
    chapterDoc = await chapters.findOne({ _id: new ObjectId(input.chapterId) });
    if (!chapterDoc) {
      throw new AppError(400, 'INVALID_CHAPTER', 'Selected chapter was not found.');
    }
  }

  const effectiveSubjectId =
    input.subjectId ??
    (chapterDoc?.subjectId ? chapterDoc.subjectId.toHexString() : null);

  if (effectiveSubjectId) {
    subjectDoc = await subjects.findOne({ _id: new ObjectId(effectiveSubjectId) });
    if (!subjectDoc) {
      throw new AppError(400, 'INVALID_SUBJECT', 'Selected subject was not found.');
    }
  }

  const effectiveClassId =
    input.classId ??
    (subjectDoc?.classId ? subjectDoc.classId.toHexString() : null) ??
    (chapterDoc?.classId ? chapterDoc.classId.toHexString() : null);

  if (effectiveClassId) {
    classDoc = await classes.findOne({ _id: new ObjectId(effectiveClassId) });
    if (!classDoc) {
      throw new AppError(400, 'INVALID_CLASS', 'Selected class was not found.');
    }
  }

  return {
    classId: classDoc ? classDoc._id : null,
    className: classDoc?.name ?? null,
    subjectId: subjectDoc ? subjectDoc._id : null,
    subjectName: subjectDoc?.name ?? null,
    chapterId: chapterDoc ? chapterDoc._id : null,
    chapterName: chapterDoc?.name ?? null,
  };
}

function buildListFilter(
  query: z.infer<typeof listNotesQuerySchema>,
  options: { includeDrafts: boolean },
): Filter<NoteDocument> {
  const filter: Filter<NoteDocument> = {};

  if (!options.includeDrafts) {
    filter.status = 'published';
  } else if (query.status && query.status !== 'all') {
    filter.status = query.status;
  }

  if (query.classId) {
    filter.classId = new ObjectId(query.classId);
  }
  if (query.subjectId) {
    filter.subjectId = new ObjectId(query.subjectId);
  }
  if (query.chapterId) {
    filter.chapterId = new ObjectId(query.chapterId);
  }

  if (query.q) {
    const regex = new RegExp(escapeRegExp(query.q), 'i');
    filter.$or = [
      { 'title.en': regex },
      { 'title.bn': regex },
      { description: regex },
      { fileName: regex },
      { subjectName: regex },
      { chapterName: regex },
      { className: regex },
      { tags: regex },
    ];
  }

  return filter;
}

export async function listNotes(
  rawQuery: unknown,
  options: { includeDrafts: boolean },
  deps?: NoteServiceDeps,
): Promise<{
  data: NoteDto[];
  meta: PaginationMeta & { summary?: NoteListSummary };
}> {
  const query = parseWithSchema(listNotesQuerySchema, rawQuery);
  const collection = await getNotesCollection(deps);
  const filter = buildListFilter(query, options);
  const skip = paginationSkip(query.page, query.limit);

  const [items, total] = await Promise.all([
    collection
      .find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(query.limit)
      .toArray(),
    collection.countDocuments(filter),
  ]);

  let summary: NoteListSummary | undefined;
  if (options.includeDrafts) {
    const allDocs = await collection
      .find(
        {},
        {
          projection: {
            status: 1,
            downloads: 1,
            fileSizeBytes: 1,
          },
        },
      )
      .toArray();
    summary = {
      total: allDocs.length,
      published: allDocs.filter((doc) => doc.status === 'published').length,
      drafts: allDocs.filter((doc) => doc.status === 'draft').length,
      downloads: allDocs.reduce((sum, doc) => sum + (doc.downloads ?? 0), 0),
      totalSizeBytes: allDocs.reduce(
        (sum, doc) => sum + (doc.fileSizeBytes ?? 0),
        0,
      ),
    };
  }

  return {
    data: items.map(mapNoteToDto),
    meta: {
      ...buildPaginationMeta(query.page, query.limit, total),
      ...(summary ? { summary } : {}),
    },
  };
}

export async function getNotesOptions(
  deps?: NoteServiceDeps,
): Promise<NotesOptionsDto> {
  const collection = await getNotesCollection(deps);
  const publishedNotes = await collection
    .find(
      { status: 'published' },
      {
        projection: {
          classId: 1,
          className: 1,
          subjectId: 1,
          subjectName: 1,
          chapterId: 1,
          chapterName: 1,
        },
      },
    )
    .toArray();

  const classesMap = new Map<string, NoteFilterOption>();
  const subjectsMap = new Map<string, NoteFilterOption>();
  const chaptersMap = new Map<string, NoteFilterOption>();

  for (const note of publishedNotes) {
    if (note.classId && note.className) {
      const id = note.classId.toHexString();
      const existing = classesMap.get(id);
      if (existing) {
        existing.noteCount += 1;
      } else {
        classesMap.set(id, { id, name: note.className, noteCount: 1 });
      }
    }
    if (note.subjectId && note.subjectName) {
      const id = note.subjectId.toHexString();
      const existing = subjectsMap.get(id);
      if (existing) {
        existing.noteCount += 1;
      } else {
        subjectsMap.set(id, {
          id,
          name: note.subjectName,
          classId: note.classId ? note.classId.toHexString() : null,
          noteCount: 1,
        });
      }
    }
    if (note.chapterId && note.chapterName) {
      const id = note.chapterId.toHexString();
      const existing = chaptersMap.get(id);
      if (existing) {
        existing.noteCount += 1;
      } else {
        chaptersMap.set(id, {
          id,
          name: note.chapterName,
          classId: note.classId ? note.classId.toHexString() : null,
          subjectId: note.subjectId ? note.subjectId.toHexString() : null,
          noteCount: 1,
        });
      }
    }
  }

  const byName = (a: NoteFilterOption, b: NoteFilterOption) =>
    a.name.localeCompare(b.name);

  return {
    classes: Array.from(classesMap.values()).sort(byName),
    subjects: Array.from(subjectsMap.values()).sort(byName),
    chapters: Array.from(chaptersMap.values()).sort(byName),
  };
}

export async function getNoteById(
  id: string,
  options: { includeDrafts: boolean },
  deps?: NoteServiceDeps,
): Promise<NoteDto> {
  const objectId = parseObjectId(id);
  const collection = await getNotesCollection(deps);
  const filter: Filter<NoteDocument> = { _id: objectId };
  if (!options.includeDrafts) {
    filter.status = 'published';
  }

  const doc = await collection.findOne(filter);
  if (!doc) {
    throw notFoundError('Note not found.');
  }

  return mapNoteToDto(doc);
}

export async function createNote(
  rawMeta: unknown,
  pdfBuffer: Buffer,
  auth: RequestAuth,
  deps?: NoteServiceDeps,
): Promise<NoteDto> {
  const meta = parseWithSchema(noteMetaCreateSchema, rawMeta);
  validatePdfUpload(pdfBuffer);

  const academics = await resolveAcademicRefs(
    {
      classId: meta.classId,
      subjectId: meta.subjectId,
      chapterId: meta.chapterId,
    },
    deps,
  );

  const fileName = sanitizePdfFileName(meta.fileName ?? `${meta.titleEn}.pdf`);
  const storagePath = buildNoteStoragePath(fileName);
  const storage = getStorage(deps);

  const stored = await storage.uploadPdf(storagePath, pdfBuffer, 'application/pdf');

  const now = new Date();
  const doc: NoteDocument = {
    _id: new ObjectId(),
    title: {
      en: meta.titleEn,
      bn: meta.titleBn ?? meta.titleEn,
    },
    description: meta.description ?? '',
    ...academics,
    status: meta.status,
    tags: meta.tags ?? [],
    fileName,
    storagePath: stored.storagePath,
    mimeType: 'application/pdf',
    fileSizeBytes: stored.fileSizeBytes,
    downloads: 0,
    uploadedBy: auth.userId,
    uploadedByName: auth.email ? (auth.email.split('@')[0] ?? null) : null,
    createdAt: now,
    updatedAt: now,
  };

  const collection = await getNotesCollection(deps);
  try {
    await collection.insertOne(doc);
  } catch (error) {
    // Clean up orphaned file in Supabase if DB insert fails
    try {
      await storage.deletePdf(stored.storagePath);
    } catch (cleanupError) {
      log('warn', 'Failed to clean up Supabase PDF after DB insert error', {
        storagePath: stored.storagePath,
        reason:
          cleanupError instanceof Error ? cleanupError.message : 'unknown',
      });
    }
    throw error;
  }

  return mapNoteToDto(doc);
}

export async function updateNoteMetadata(
  id: string,
  rawInput: unknown,
  deps?: NoteServiceDeps,
): Promise<NoteDto> {
  const objectId = parseObjectId(id);
  const input = parseWithSchema(noteMetaUpdateSchema, rawInput);
  const collection = await getNotesCollection(deps);

  const existing = await collection.findOne({ _id: objectId });
  if (!existing) {
    throw notFoundError('Note not found.');
  }

  const updateSet: Partial<NoteDocument> = {
    updatedAt: new Date(),
  };

  if (input.titleEn !== undefined || input.titleBn !== undefined) {
    const nextEn = input.titleEn ?? existing.title.en;
    const nextBn =
      input.titleBn !== undefined
        ? input.titleBn.trim() || nextEn
        : existing.title.bn;
    updateSet.title = { en: nextEn, bn: nextBn };
  }

  if (input.description !== undefined) {
    updateSet.description = input.description;
  }
  if (input.status !== undefined) {
    updateSet.status = input.status;
  }
  if (input.tags !== undefined) {
    updateSet.tags = input.tags;
  }

  if (
    input.classId !== undefined ||
    input.subjectId !== undefined ||
    input.chapterId !== undefined
  ) {
    const academics = await resolveAcademicRefs(
      {
        classId:
          input.classId !== undefined
            ? input.classId
            : existing.classId
              ? existing.classId.toHexString()
              : null,
        subjectId:
          input.subjectId !== undefined
            ? input.subjectId
            : existing.subjectId
              ? existing.subjectId.toHexString()
              : null,
        chapterId:
          input.chapterId !== undefined
            ? input.chapterId
            : existing.chapterId
              ? existing.chapterId.toHexString()
              : null,
      },
      deps,
    );
    Object.assign(updateSet, academics);
  }

  await collection.updateOne({ _id: objectId }, { $set: updateSet });
  const updated = await collection.findOne({ _id: objectId });
  if (!updated) {
    throw notFoundError('Note not found.');
  }

  return mapNoteToDto(updated);
}

export async function replaceNoteFile(
  id: string,
  pdfBuffer: Buffer,
  rawFileName: string | undefined,
  deps?: NoteServiceDeps,
): Promise<NoteDto> {
  const objectId = parseObjectId(id);
  validatePdfUpload(pdfBuffer);

  const collection = await getNotesCollection(deps);
  const existing = await collection.findOne({ _id: objectId });
  if (!existing) {
    throw notFoundError('Note not found.');
  }

  const nextFileName = sanitizePdfFileName(rawFileName ?? existing.fileName);
  const nextStoragePath = buildNoteStoragePath(nextFileName);
  const storage = getStorage(deps);

  const stored = await storage.uploadPdf(
    nextStoragePath,
    pdfBuffer,
    'application/pdf',
  );

  await collection.updateOne(
    { _id: objectId },
    {
      $set: {
        fileName: nextFileName,
        storagePath: stored.storagePath,
        fileSizeBytes: stored.fileSizeBytes,
        mimeType: 'application/pdf',
        updatedAt: new Date(),
      },
    },
  );

  // Best-effort cleanup of old PDF in storage
  if (existing.storagePath && existing.storagePath !== stored.storagePath) {
    try {
      await storage.deletePdf(existing.storagePath);
    } catch (error) {
      log('warn', 'Failed to delete previous PDF from Supabase Storage', {
        storagePath: existing.storagePath,
        reason: error instanceof Error ? error.message : 'unknown',
      });
    }
  }

  const updated = await collection.findOne({ _id: objectId });
  if (!updated) {
    throw notFoundError('Note not found.');
  }

  return mapNoteToDto(updated);
}

export async function deleteNote(
  id: string,
  deps?: NoteServiceDeps,
): Promise<{ id: string; deleted: true }> {
  const objectId = parseObjectId(id);
  const collection = await getNotesCollection(deps);
  const existing = await collection.findOne({ _id: objectId });
  if (!existing) {
    throw notFoundError('Note not found.');
  }

  const storage = getStorage(deps);
  await storage.deletePdf(existing.storagePath);
  await collection.deleteOne({ _id: objectId });

  return { id: existing._id.toHexString(), deleted: true };
}

export async function getNoteFileForUser(
  id: string,
  options: { includeDrafts: boolean; countDownload: boolean },
  deps?: NoteServiceDeps,
): Promise<{ fileName: string; file: DownloadedPdf }> {
  const objectId = parseObjectId(id);
  const collection = await getNotesCollection(deps);
  const filter: Filter<NoteDocument> = { _id: objectId };
  if (!options.includeDrafts) {
    filter.status = 'published';
  }

  const doc = await collection.findOne(filter);
  if (!doc) {
    throw notFoundError('Note not found.');
  }

  const storage = getStorage(deps);
  const file = await storage.downloadPdf(doc.storagePath);

  if (options.countDownload) {
    try {
      await collection.updateOne({ _id: objectId }, { $inc: { downloads: 1 } });
    } catch (error) {
      log('warn', 'Failed to increment note download counter', {
        noteId: id,
        reason: error instanceof Error ? error.message : 'unknown',
      });
    }
  }

  return {
    fileName: sanitizePdfFileName(doc.fileName),
    file,
  };
}
