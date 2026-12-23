import { ObjectId } from 'mongodb';
import { z } from 'zod';
import { getChaptersCollection } from './chapter.model.js';
import type { IChapter } from './chapter.types.js';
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

const chapterListQuerySchema = paginationQuerySchema
  .extend({
    classId: z.preprocess(
      emptyStringToUndefined,
      objectIdStringSchema.optional(),
    ),
    subjectId: z.preprocess(
      emptyStringToUndefined,
      objectIdStringSchema.optional(),
    ),
    q: optionalQueryStringSchema(100),
  })
  .strict();

export type ChapterListQuery = z.infer<typeof chapterListQuerySchema>;

export type PublicChapter = {
  id: string;
  name: string;
  code: string;
  classId: string;
  className: string;
  classCode: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
};

export function toPublicChapter(document: IChapter): PublicChapter {
  return {
    id: String(document._id),
    name: document.name,
    code: document.code,
    classId: String(document.classId),
    className: document.className,
    classCode: document.classCode,
    subjectId: String(document.subjectId),
    subjectName: document.subjectName,
    subjectCode: document.subjectCode,
  };
}

export function buildChapterFilter(query: ChapterListQuery) {
  const filter: Record<string, unknown> = { status: 'active' };

  if (query.classId) {
    filter.classId = new ObjectId(query.classId);
  }

  if (query.subjectId) {
    filter.subjectId = new ObjectId(query.subjectId);
  }

  if (query.q) {
    const pattern = new RegExp(escapeRegExp(query.q), 'i');
    filter.$or = [{ name: pattern }, { code: pattern }];
  }

  return filter;
}

export async function listPublicChapters(
  rawQuery: unknown,
): Promise<PaginatedResponse<PublicChapter>> {
  const query = parseWithSchema(chapterListQuerySchema, rawQuery);
  const collection = await getChaptersCollection();
  const filter = buildChapterFilter(query);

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
    data: documents.map(toPublicChapter),
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}
