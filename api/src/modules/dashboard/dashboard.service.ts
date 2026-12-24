import { getDatabase } from '../../config/database.js';
import { z } from 'zod';
import { parseWithSchema } from '../../shared/validation.js';

export const ADMIN_WORKSPACE_COLLECTION = 'admin_dashboards';
export const STUDENT_WORKSPACE_COLLECTION = 'student_dashboards';

export type WorkspaceDocument = {
  _id: string;
  state: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
};

export type WorkspaceCollection = {
  findOne(filter: { _id: string }): Promise<WorkspaceDocument | null>;
  updateOne(
    filter: { _id: string },
    update: Record<string, unknown>,
    options: { upsert: true },
  ): Promise<{ acknowledged?: boolean; modifiedCount?: number }>;
};

export type WorkspaceDependencies = {
  getCollection?: (name: string) => Promise<WorkspaceCollection>;
  now?: () => Date;
};

export async function getWorkspaceCollection(
  name: string,
): Promise<WorkspaceCollection> {
  const database = await getDatabase();
  return database.collection<WorkspaceDocument>(
    name,
  ) as unknown as WorkspaceCollection;
}

export type WorkspaceSnapshot = {
  state: Record<string, unknown> | null;
  updatedAt: string | null;
};

export async function getWorkspaceState(
  collectionName: string,
  userId: string,
  dependencies: WorkspaceDependencies = {},
): Promise<WorkspaceSnapshot> {
  const getCollection =
    dependencies.getCollection ?? getWorkspaceCollection;
  const collection = await getCollection(collectionName);
  const document = await collection.findOne({ _id: userId });

  if (!document) {
    return { state: null, updatedAt: null };
  }

  return {
    state: document.state,
    updatedAt: new Date(document.updatedAt).toISOString(),
  };
}

export async function saveWorkspaceState<TSchema extends z.ZodType>(
  collectionName: string,
  userId: string,
  rawState: unknown,
  schema: TSchema,
  dependencies: WorkspaceDependencies = {},
): Promise<{ updatedAt: string }> {
  const state = parseWithSchema(schema, rawState) as Record<string, unknown>;
  const getCollection =
    dependencies.getCollection ?? getWorkspaceCollection;
  const collection = await getCollection(collectionName);
  const now = dependencies.now?.() ?? new Date();

  await collection.updateOne(
    { _id: userId },
    {
      $set: { state, updatedAt: now },
      $setOnInsert: { createdAt: now },
    },
    { upsert: true },
  );

  return { updatedAt: now.toISOString() };
}

const adminWorkspaceStateSchema = z
  .object({
    version: z.number().int().optional(),
    questions: z.array(z.unknown()),
    academicNodes: z.array(z.unknown()),
    exams: z.array(z.unknown()),
    attempts: z.array(z.unknown()),
    submissions: z.array(z.unknown()),
    students: z.array(z.unknown()),
    materials: z.array(z.unknown()),
    reports: z.array(z.unknown()),
    announcements: z.array(z.unknown()),
    team: z.array(z.unknown()),
    auditLogs: z.array(z.unknown()),
    settings: z.record(z.string(), z.unknown()),
    activities: z.array(z.unknown()),
    alerts: z.array(z.unknown()),
    registrations: z.array(z.unknown()),
    participation: z.array(z.unknown()),
    engagement: z.array(z.unknown()),
    difficultyMix: z.array(z.unknown()),
  })
  .strict();

const studentWorkspaceStateSchema = z
  .object({
    version: z.number().int().optional(),
    profile: z.record(z.string(), z.unknown()),
    courses: z.array(z.unknown()),
    questions: z.array(z.unknown()),
    materials: z.array(z.unknown()),
    tests: z.array(z.unknown()),
    exams: z.array(z.unknown()),
    results: z.array(z.unknown()),
    attempts: z.array(z.unknown()),
    notifications: z.array(z.unknown()),
    activities: z.array(z.unknown()),
    performance: z.array(z.unknown()),
    bookmarkedQuestionIds: z.array(z.string()),
    bookmarkedMaterialIds: z.array(z.string()),
    registeredExamIds: z.array(z.string()),
  })
  .strict();

export const workspaceStateSchemas = {
  admin: adminWorkspaceStateSchema,
  student: studentWorkspaceStateSchema,
} as const;
