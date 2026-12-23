import { z } from 'zod';
import { getSubjectsCollection } from './subject.model.js';
import type { ISubject } from './subject.types.js';
import {
  buildPaginationMeta,
  paginationQuerySchema,
  paginationSkip,
  type PaginatedResponse,
} from '../../../shared/pagination.js';
import {
  emptyStringToUndefined,
  escapeRegExp,
  objectIdStringSchema,
  optionalQueryStringSchema,
  parseWithSchema,
} from '../../../shared/validation.js';
import { ObjectId } from 'mongodb';

const subjectListQuerySchema = paginationQuerySchema
  .extend({
    classId: z.preprocess(
      emptyStringToUndefined,
      objectIdStringSchema.optional(),
    ),
    q: optionalQueryStringSchema(100),
  })
  .strict();

export type SubjectListQuery = z.infer<typeof subjectListQuerySchema>;

export type PublicSubject = {
  id: string;
  name: string;
  code: string;
  classId: string;
  className: string;
  classCode: string;
};

export function toPublicSubject(document: ISubject): PublicSubject {
  return {
    id: String(document._id),
    name: document.name,
    code: document.code,
    classId: String(document.classId),
    className: document.className,
    classCode: document.classCode,
  };
}

export function buildSubjectFilter(query: SubjectListQuery) {
  const filter: Record<string, unknown> = { status: 'active' };

  if (query.classId) {
    filter.classId = new ObjectId(query.classId);
  }

  if (query.q) {
    const pattern = new RegExp(escapeRegExp(query.q), 'i');
    filter.$or = [{ name: pattern }, { code: pattern }];
  }

  return filter;
}

export async function listPublicSubjects(
  rawQuery: unknown,
): Promise<PaginatedResponse<PublicSubject>> {
  const query = parseWithSchema(subjectListQuerySchema, rawQuery);
  const collection = await getSubjectsCollection();
  const filter = buildSubjectFilter(query);

  const [documents, total] = await Promise.all([
    collection
      .find(filter)
      .sort({ name: 1, _id: 1 })
      .skip(paginationSkip(query.page, query.limit))
      .limit(query.limit)
      .toArray(),
    collection.countDocuments(filter),
  ]);

  return {
    data: documents.map(toPublicSubject),
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}
