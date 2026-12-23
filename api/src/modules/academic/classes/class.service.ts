import { z } from 'zod';
import { getClassesCollection } from './class.model.js';
import type { ClassDocument, ClassLevel } from './class.types.js';
import {
  buildPaginationMeta,
  paginationQuerySchema,
  paginationSkip,
  type PaginatedResponse,
} from '../../../shared/pagination.js';
import { parseWithSchema } from '../../../shared/validation.js';
import {
  emptyStringToUndefined,
  escapeRegExp,
  optionalQueryStringSchema,
} from '../../../shared/validation.js';

export const CLASS_LEVELS = [
  'primary',
  'secondary',
  'higher_secondary',
  'competitive_exam',
] as const satisfies readonly ClassLevel[];

const classListQuerySchema = paginationQuerySchema
  .extend({
    level: z.preprocess(
      emptyStringToUndefined,
      z.enum(CLASS_LEVELS).optional(),
    ),
    q: optionalQueryStringSchema(100),
  })
  .strict();

export type ClassListQuery = z.infer<typeof classListQuerySchema>;

export type PublicClass = {
  id: string;
  name: string;
  code: string;
  level: ClassLevel;
};

export function toPublicClass(document: ClassDocument): PublicClass {
  return {
    id: String(document._id),
    name: document.name,
    code: document.code,
    level: document.level,
  };
}

export function buildClassFilter(query: ClassListQuery) {
  const filter: Record<string, unknown> = { status: 'active' };

  if (query.level) {
    filter.level = query.level;
  }

  if (query.q) {
    const pattern = new RegExp(escapeRegExp(query.q), 'i');
    filter.$or = [{ name: pattern }, { code: pattern }];
  }

  return filter;
}

export async function listPublicClasses(
  rawQuery: unknown,
): Promise<PaginatedResponse<PublicClass>> {
  const query = parseWithSchema(classListQuerySchema, rawQuery);
  const collection = await getClassesCollection();
  const filter = buildClassFilter(query);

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
    data: documents.map(toPublicClass),
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}
