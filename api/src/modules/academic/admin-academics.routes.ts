import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { z } from 'zod';
import { getDatabase } from '../../config/database.js';
import {
  requireInternalAuth,
  requireRole,
} from '../../middlewares/internal-auth.js';
import { AppError, validationError } from '../../shared/errors.js';
import {
  escapeRegExp,
  objectIdStringSchema,
  parseWithSchema,
} from '../../shared/validation.js';

const levelSchema = z.enum([
  'primary',
  'secondary',
  'higher_secondary',
  'competitive_exam',
]);

const codeSchema = z
  .string()
  .trim()
  .min(2)
  .max(60)
  .regex(/^[A-Z0-9][A-Z0-9_-]*$/, 'Use uppercase letters, numbers, underscore or hyphen.');

const nameSchema = z.string().trim().min(2).max(160);

const createClassSchema = z
  .object({
    name: nameSchema,
    code: codeSchema,
    level: levelSchema,
  })
  .strict();

const createSubjectSchema = z
  .object({
    classId: objectIdStringSchema,
    name: nameSchema,
    code: codeSchema,
  })
  .strict();

const createChapterSchema = z
  .object({
    subjectId: objectIdStringSchema,
    name: nameSchema,
    code: codeSchema,
  })
  .strict();

const createAcademicNodeSchema = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('subject'),
      classId: objectIdStringSchema,
      name: nameSchema,
    })
    .strict(),
  z
    .object({
      kind: z.literal('chapter'),
      subjectId: objectIdStringSchema,
      name: nameSchema,
    })
    .strict(),
]);

type IdDocument = { _id: ObjectId } & Record<string, unknown>;

function serialize(document: IdDocument) {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(document)) {
    if (key === '_id') {
      result.id = String(value);
    } else if (value instanceof ObjectId) {
      result[key] = String(value);
    } else {
      result[key] = value;
    }
  }
  return result;
}

async function ensureUniqueCode(
  collectionName: string,
  filter: Record<string, unknown>,
) {
  const database = await getDatabase();
  const existing = await database.collection(collectionName).findOne(filter);
  if (existing) {
    throw new AppError(
      409,
      'DUPLICATE_ACADEMIC_NODE',
      'An academic item with this code already exists.',
    );
  }
}

async function generateUniqueCode(
  collectionName: string,
  scope: Record<string, unknown>,
  name: string,
  fallbackPrefix: string,
) {
  const database = await getDatabase();
  const collection = database.collection(collectionName);
  const ascii = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 42);
  const base = ascii.length >= 2 ? ascii : `${fallbackPrefix}_${Date.now().toString(36).toUpperCase()}`;

  for (let attempt = 1; attempt <= 100; attempt += 1) {
    const code = attempt === 1 ? base : `${base}_${attempt}`;
    const existing = await collection.findOne({ ...scope, code });
    if (!existing) {
      return code;
    }
  }

  throw new AppError(
    409,
    'DUPLICATE_ACADEMIC_NODE',
    'Unable to generate a unique code for this academic item.',
  );
}

async function findExistingByName(
  collectionName: string,
  scope: Record<string, unknown>,
  name: string,
) {
  const database = await getDatabase();
  return database.collection(collectionName).findOne({
    ...scope,
    name: { $regex: `^${escapeRegExp(name)}$`, $options: 'i' },
  });
}

export const adminAcademicsRouter = Router();

adminAcademicsRouter.use(requireInternalAuth, requireRole('admin'));

adminAcademicsRouter.post('/', async (request, response) => {
  const input = parseWithSchema(createAcademicNodeSchema, request.body);
  const database = await getDatabase();

  if (input.kind === 'subject') {
    const subjectCollection = database.collection('subjects');
    const classDocument = await database
      .collection('classes')
      .findOne({ _id: new ObjectId(input.classId) });

    if (!classDocument) {
      throw validationError([{ path: 'classId', message: 'Class not found.' }]);
    }

    const classId = new ObjectId(input.classId);
    const existing = await findExistingByName('subjects', { classId }, input.name);
    if (existing) {
      response.status(200).json({ data: serialize(existing as IdDocument) });
      return;
    }

    const code = await generateUniqueCode('subjects', { classId }, input.name, 'SUBJECT');
    const document = {
      _id: new ObjectId(),
      name: input.name,
      code,
      classId,
      className: String(classDocument.name),
      classCode: String(classDocument.code),
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    await subjectCollection.insertOne(document);
    response.status(201).json({ data: serialize(document as IdDocument) });
    return;
  }

  const chapterCollection = database.collection('chapters');
  const subjectDocument = await database
    .collection('subjects')
    .findOne({ _id: new ObjectId(input.subjectId) });

  if (!subjectDocument) {
    throw validationError([{ path: 'subjectId', message: 'Subject not found.' }]);
  }

  const subjectId = new ObjectId(input.subjectId);
  const existing = await findExistingByName('chapters', { subjectId }, input.name);
  if (existing) {
    response.status(200).json({ data: serialize(existing as IdDocument) });
    return;
  }

  const code = await generateUniqueCode('chapters', { subjectId }, input.name, 'CHAPTER');
  const document = {
    _id: new ObjectId(),
    name: input.name,
    code,
    classId: new ObjectId(String(subjectDocument.classId)),
    className: String(subjectDocument.className),
    classCode: String(subjectDocument.classCode),
    subjectId,
    subjectName: String(subjectDocument.name),
    subjectCode: String(subjectDocument.code),
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  await chapterCollection.insertOne(document);
  response.status(201).json({ data: serialize(document as IdDocument) });
});

adminAcademicsRouter.get('/', async (_request, response) => {
  const database = await getDatabase();
  const [classes, subjects, chapters] = await Promise.all([
    database.collection('classes').find({}).sort({ name: 1 }).toArray(),
    database.collection('subjects').find({}).sort({ name: 1 }).toArray(),
    database.collection('chapters').find({}).sort({ name: 1 }).toArray(),
  ]);

  response.status(200).json({
    data: {
      classes: classes.map((item) => serialize(item as IdDocument)),
      subjects: subjects.map((item) => serialize(item as IdDocument)),
      chapters: chapters.map((item) => serialize(item as IdDocument)),
    },
  });
});

adminAcademicsRouter.post('/classes', async (request, response) => {
  const input = parseWithSchema(createClassSchema, request.body);
  const database = await getDatabase();
  const collection = database.collection('classes');
  await ensureUniqueCode('classes', { code: input.code });

  const document = {
    _id: new ObjectId(),
    ...input,
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  await collection.insertOne(document);
  response.status(201).json({ data: serialize(document as IdDocument) });
});

adminAcademicsRouter.post('/subjects', async (request, response) => {
  const input = parseWithSchema(createSubjectSchema, request.body);
  const database = await getDatabase();
  const classDocument = await database
    .collection('classes')
    .findOne({ _id: new ObjectId(input.classId) });

  if (!classDocument) {
    throw validationError([{ path: 'classId', message: 'Class not found.' }]);
  }

  await ensureUniqueCode('subjects', {
    classId: new ObjectId(input.classId),
    code: input.code,
  });

  const document = {
    _id: new ObjectId(),
    name: input.name,
    code: input.code,
    classId: new ObjectId(input.classId),
    className: String(classDocument.name),
    classCode: String(classDocument.code),
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  await database.collection('subjects').insertOne(document);
  response.status(201).json({ data: serialize(document as IdDocument) });
});

adminAcademicsRouter.post('/chapters', async (request, response) => {
  const input = parseWithSchema(createChapterSchema, request.body);
  const database = await getDatabase();
  const subjectDocument = await database
    .collection('subjects')
    .findOne({ _id: new ObjectId(input.subjectId) });

  if (!subjectDocument) {
    throw validationError([{ path: 'subjectId', message: 'Subject not found.' }]);
  }

  await ensureUniqueCode('chapters', {
    subjectId: new ObjectId(input.subjectId),
    code: input.code,
  });

  const document = {
    _id: new ObjectId(),
    name: input.name,
    code: input.code,
    classId: new ObjectId(String(subjectDocument.classId)),
    className: String(subjectDocument.className),
    classCode: String(subjectDocument.classCode),
    subjectId: new ObjectId(input.subjectId),
    subjectName: String(subjectDocument.name),
    subjectCode: String(subjectDocument.code),
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  await database.collection('chapters').insertOne(document);
  response.status(201).json({ data: serialize(document as IdDocument) });
});
