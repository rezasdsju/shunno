import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ObjectId, type Collection } from 'mongodb';
import type {
  AcademicRef,
  NoteDocument,
  NoteServiceDeps,
} from '../src/modules/notes/note.service.js';
import {
  createNote,
  deleteNote,
  getNoteById,
  getNoteFileForUser,
  getNotesOptions,
  listNotes,
  replaceNoteFile,
  updateNoteMetadata,
} from '../src/modules/notes/note.service.js';
import {
  isValidPdfBuffer,
  sanitizePdfFileName,
  validatePdfUpload,
  MAX_NOTE_PDF_BYTES,
  type NoteStorageAdapter,
} from '../src/modules/notes/supabase-storage.js';
import { AppError } from '../src/shared/errors.js';

const SAMPLE_PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF\n');

function cloneDoc<T>(doc: T): T {
  return doc;
}

function createFakeCollection<T extends { _id: ObjectId }>(seed: T[] = []): Collection<T> {
  const docs = new Map<string, T>();
  for (const item of seed) {
    docs.set(item._id.toHexString(), cloneDoc(item));
  }

  function matches(doc: Record<string, unknown>, filter: Record<string, unknown>): boolean {
    for (const [key, value] of Object.entries(filter)) {
      if (key === '$or' && Array.isArray(value)) {
        if (!value.some((sub) => matches(doc, sub as Record<string, unknown>))) {
          return false;
        }
        continue;
      }

      const parts = key.split('.');
      let current: unknown = doc;
      for (const part of parts) {
        current =
          current && typeof current === 'object'
            ? (current as Record<string, unknown>)[part]
            : undefined;
      }

      if (value instanceof RegExp) {
        if (Array.isArray(current)) {
          if (!current.some((entry) => typeof entry === 'string' && value.test(entry))) {
            return false;
          }
        } else if (typeof current !== 'string' || !value.test(current)) {
          return false;
        }
      } else if (value instanceof ObjectId) {
        if (!(current instanceof ObjectId) || !current.equals(value)) {
          return false;
        }
      } else if (current !== value) {
        return false;
      }
    }
    return true;
  }

  const fake = {
    async findOne(filter: Record<string, unknown>) {
      for (const doc of docs.values()) {
        if (matches(doc as unknown as Record<string, unknown>, filter)) {
          return cloneDoc(doc);
        }
      }
      return null;
    },
    find(filter: Record<string, unknown>) {
      const matched = Array.from(docs.values()).filter((doc) =>
        matches(doc as unknown as Record<string, unknown>, filter),
      );
      let result = matched.map((doc) => cloneDoc(doc));
      const cursor = {
        sort() {
          result = result.sort((a, b) => {
            const ad = (a as unknown as { createdAt?: Date }).createdAt?.getTime() ?? 0;
            const bd = (b as unknown as { createdAt?: Date }).createdAt?.getTime() ?? 0;
            return bd - ad;
          });
          return cursor;
        },
        skip(n: number) {
          result = result.slice(n);
          return cursor;
        },
        limit(n: number) {
          result = result.slice(0, n);
          return cursor;
        },
        async toArray() {
          return result;
        },
      };
      return cursor;
    },
    async countDocuments(filter: Record<string, unknown>) {
      return Array.from(docs.values()).filter((doc) =>
        matches(doc as unknown as Record<string, unknown>, filter),
      ).length;
    },
    async insertOne(doc: T) {
      docs.set(doc._id.toHexString(), cloneDoc(doc));
      return { insertedId: doc._id, acknowledged: true };
    },
    async updateOne(
      filter: Record<string, unknown>,
      update: { $set?: Record<string, unknown>; $inc?: Record<string, number> },
    ) {
      for (const [key, doc] of docs.entries()) {
        if (matches(doc as unknown as Record<string, unknown>, filter)) {
          const next = { ...(doc as unknown as Record<string, unknown>) };
          if (update.$set) {
            Object.assign(next, update.$set);
          }
          if (update.$inc) {
            for (const [incKey, incVal] of Object.entries(update.$inc)) {
              next[incKey] = Number(next[incKey] ?? 0) + incVal;
            }
          }
          docs.set(key, next as unknown as T);
          return { modifiedCount: 1, matchedCount: 1, acknowledged: true };
        }
      }
      return { modifiedCount: 0, matchedCount: 0, acknowledged: true };
    },
    async deleteOne(filter: Record<string, unknown>) {
      for (const [key, doc] of docs.entries()) {
        if (matches(doc as unknown as Record<string, unknown>, filter)) {
          docs.delete(key);
          return { deletedCount: 1, acknowledged: true };
        }
      }
      return { deletedCount: 0, acknowledged: true };
    },
  };

  return fake as unknown as Collection<T>;
}

function createFakeStorage() {
  const files = new Map<string, Buffer>();
  const storage: NoteStorageAdapter = {
    async uploadPdf(storagePath, buffer) {
      files.set(storagePath, Buffer.from(buffer));
      return {
        storagePath,
        fileSizeBytes: buffer.length,
        mimeType: 'application/pdf',
      };
    },
    async downloadPdf(storagePath) {
      const buf = files.get(storagePath);
      if (!buf) {
        throw new AppError(404, 'FILE_NOT_FOUND', 'Missing file');
      }
      return {
        buffer: buf,
        contentType: 'application/pdf',
        contentLength: buf.length,
      };
    },
    async deletePdf(storagePath) {
      files.delete(storagePath);
    },
  };
  return { storage, files };
}

describe('notes PDF validation and storage helpers', () => {
  it('validates PDF magic bytes and rejects non-PDF content', () => {
    assert.equal(isValidPdfBuffer(SAMPLE_PDF), true);
    assert.equal(isValidPdfBuffer(Buffer.from('not a pdf')), false);
    assert.throws(
      () => validatePdfUpload(Buffer.from('<html>evil</html>')),
      (error: unknown) =>
        error instanceof AppError && error.code === 'INVALID_FILE_TYPE',
    );
  });

  it('rejects empty and oversized PDF buffers', () => {
    assert.throws(
      () => validatePdfUpload(Buffer.alloc(0)),
      (error: unknown) => error instanceof AppError && error.code === 'INVALID_FILE',
    );
    assert.throws(
      () => validatePdfUpload(Buffer.alloc(MAX_NOTE_PDF_BYTES + 1, 0x25)),
      (error: unknown) => error instanceof AppError && error.code === 'FILE_TOO_LARGE',
    );
  });

  it('sanitizes filenames safely and ensures .pdf extension', () => {
    assert.equal(sanitizePdfFileName('../../etc/passwd'), 'passwd.pdf');
    assert.equal(sanitizePdfFileName('Grammar Notes.PDF'), 'Grammar Notes.PDF');
  });
});

describe('notes service CRUD, redaction, and storage orchestration', () => {
  const classId = new ObjectId();
  const subjectId = new ObjectId();
  const chapterId = new ObjectId();

  function makeDeps(): { deps: NoteServiceDeps; files: Map<string, Buffer> } {
    const { storage, files } = createFakeStorage();
    return {
      files,
      deps: {
        notesCollection: createFakeCollection<NoteDocument>(),
        classesCollection: createFakeCollection<AcademicRef>([
          { _id: classId, name: 'Government Job Preparation' },
        ]),
        subjectsCollection: createFakeCollection<AcademicRef>([
          { _id: subjectId, name: 'English', classId },
        ]),
        chaptersCollection: createFakeCollection<AcademicRef>([
          { _id: chapterId, name: 'Prepositions', classId, subjectId },
        ]),
        storage,
      },
    };
  }

  it('creates a note, redacts storagePath from DTO, and supports filtering/options', async () => {
    const { deps, files } = makeDeps();
    const admin = { userId: 'admin-1', role: 'admin' as const, email: 'admin@shunno.dev' };

    const created = await createNote(
      {
        titleEn: 'Appropriate Prepositions Sheet',
        titleBn: 'যথাযথ অব্যয় শিট',
        description: 'Key BCS prepositions with Bangla meaning.',
        classId: classId.toHexString(),
        subjectId: subjectId.toHexString(),
        chapterId: chapterId.toHexString(),
        status: 'published',
        tags: ['bcs', 'english'],
        fileName: 'prepositions.pdf',
      },
      SAMPLE_PDF,
      admin,
      deps,
    );

    assert.equal(created.title.en, 'Appropriate Prepositions Sheet');
    assert.equal(created.subjectName, 'English');
    assert.equal(created.chapterName, 'Prepositions');
    assert.equal(created.fileName, 'prepositions.pdf');
    assert.equal(created.downloads, 0);
    assert.equal('storagePath' in created, false);
    assert.equal(files.size, 1);

    // Draft note hidden from non-admin listing
    const draft = await createNote(
      {
        titleEn: 'Internal Draft Note',
        status: 'draft',
      },
      SAMPLE_PDF,
      admin,
      deps,
    );

    const studentList = await listNotes({}, { includeDrafts: false }, deps);
    assert.equal(studentList.data.length, 1);
    assert.equal(studentList.data[0]?.id, created.id);
    assert.equal(studentList.meta.summary, undefined);

    const adminList = await listNotes({}, { includeDrafts: true }, deps);
    assert.equal(adminList.data.length, 2);
    assert.equal(adminList.meta.summary?.total, 2);
    assert.equal(adminList.meta.summary?.published, 1);
    assert.equal(adminList.meta.summary?.drafts, 1);

    await assert.rejects(
      () => getNoteById(draft.id, { includeDrafts: false }, deps),
      (error: unknown) => error instanceof AppError && error.status === 404,
    );

    const options = await getNotesOptions(deps);
    assert.equal(options.subjects.length, 1);
    assert.equal(options.subjects[0]?.noteCount, 1);
  });

  it('downloads and increments counter, updates metadata, replaces file, and deletes both DB and storage', async () => {
    const { deps, files } = makeDeps();
    const admin = { userId: 'admin-1', role: 'admin' as const };

    const created = await createNote(
      { titleEn: 'Idioms Quick Note', status: 'published' },
      SAMPLE_PDF,
      admin,
      deps,
    );

    const { file } = await getNoteFileForUser(
      created.id,
      { includeDrafts: false, countDownload: true },
      deps,
    );
    assert.equal(file.buffer.equals(SAMPLE_PDF), true);

    const afterDownload = await getNoteById(created.id, { includeDrafts: true }, deps);
    assert.equal(afterDownload.downloads, 1);

    const updated = await updateNoteMetadata(
      created.id,
      { titleEn: 'Idioms & Phrases Note', tags: ['idioms'] },
      deps,
    );
    assert.equal(updated.title.en, 'Idioms & Phrases Note');
    assert.deepEqual(updated.tags, ['idioms']);

    const newPdf = Buffer.from('%PDF-1.7\nupdated\n%%EOF\n');
    const replaced = await replaceNoteFile(created.id, newPdf, 'idioms-v2.pdf', deps);
    assert.equal(replaced.fileName, 'idioms-v2.pdf');
    assert.equal(replaced.fileSizeBytes, newPdf.length);
    assert.equal(files.size, 1);

    await deleteNote(created.id, deps);
    assert.equal(files.size, 0);
    await assert.rejects(
      () => getNoteById(created.id, { includeDrafts: true }, deps),
      (error: unknown) => error instanceof AppError && error.status === 404,
    );
  });
});
