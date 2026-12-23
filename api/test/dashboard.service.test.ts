import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ADMIN_WORKSPACE_COLLECTION,
  STUDENT_WORKSPACE_COLLECTION,
  getWorkspaceState,
  saveWorkspaceState,
  workspaceStateSchemas,
  type WorkspaceDocument,
} from '../src/modules/dashboard/dashboard.service.js';
import { AppError } from '../src/shared/errors.js';

function createAdminState(overrides: Record<string, unknown> = {}) {
  return {
    version: 1,
    questions: [],
    academicNodes: [],
    exams: [],
    attempts: [],
    submissions: [],
    students: [],
    materials: [],
    reports: [],
    announcements: [],
    team: [],
    auditLogs: [],
    settings: {},
    activities: [],
    alerts: [],
    registrations: [],
    participation: [],
    engagement: [],
    difficultyMix: [],
    ...overrides,
  };
}

function createFakeWorkspaceCollection() {
  const documents = new Map<string, WorkspaceDocument>();
  const collection = {
    async findOne(filter: Record<string, unknown>) {
      return documents.get(String(filter._id)) ?? null;
    },
    async updateOne(
      filter: Record<string, unknown>,
      update: Record<string, unknown>,
    ) {
      const id = String(filter._id);
      const existing = documents.get(id);
      const set = (update.$set ?? {}) as Partial<WorkspaceDocument>;
      const setOnInsert = (update.$setOnInsert ?? {}) as Partial<WorkspaceDocument>;
      documents.set(id, {
        _id: id,
        state: (set.state ?? existing?.state ?? {}) as Record<string, unknown>,
        updatedAt: (set.updatedAt as Date | undefined) ?? existing?.updatedAt ?? new Date(),
        createdAt:
          existing?.createdAt ??
          (setOnInsert.createdAt as Date | undefined) ??
          new Date(),
      });
      return { acknowledged: true, modifiedCount: 1 };
    },
  };

  return { documents, collection };
}

describe('dashboard workspace persistence', () => {
  it('returns an empty snapshot for a first-time user', async () => {
    const fake = createFakeWorkspaceCollection();
    const snapshot = await getWorkspaceState(
      ADMIN_WORKSPACE_COLLECTION,
      'admin-1',
      { getCollection: async () => fake.collection },
    );

    assert.deepEqual(snapshot, { state: null, updatedAt: null });
  });

  it('stores state per user and returns the saved snapshot', async () => {
    const fake = createFakeWorkspaceCollection();
    const now = new Date('2026-12-23T10:00:00.000Z');
    const state = createAdminState({ settings: { platformName: 'SHUNNO' } });
    const saved = await saveWorkspaceState(
      ADMIN_WORKSPACE_COLLECTION,
      'admin-1',
      state,
      workspaceStateSchemas.admin,
      {
        getCollection: async () => fake.collection,
        now: () => now,
      },
    );

    assert.deepEqual(saved, { updatedAt: now.toISOString() });

    const snapshot = await getWorkspaceState(
      ADMIN_WORKSPACE_COLLECTION,
      'admin-1',
      { getCollection: async () => fake.collection },
    );
    const otherUser = await getWorkspaceState(
      ADMIN_WORKSPACE_COLLECTION,
      'admin-2',
      { getCollection: async () => fake.collection },
    );

    assert.deepEqual(snapshot.state, state);
    assert.equal(snapshot.updatedAt, now.toISOString());
    assert.deepEqual(otherUser, { state: null, updatedAt: null });
  });

  it('validates state shape before writing', async () => {
    const fake = createFakeWorkspaceCollection();

    await assert.rejects(
      () =>
        saveWorkspaceState(
          ADMIN_WORKSPACE_COLLECTION,
          'admin-1',
          { questions: 'not-an-array' },
          workspaceStateSchemas.admin,
          { getCollection: async () => fake.collection },
        ),
      (error: unknown) =>
        error instanceof AppError &&
        error.status === 400 &&
        error.code === 'VALIDATION_ERROR',
    );
    assert.equal(fake.documents.size, 0);
  });

  it('validates student workspace required collections', async () => {
    const fake = createFakeWorkspaceCollection();
    const validStudentState = {
      profile: {},
      courses: [],
      questions: [],
      materials: [],
      tests: [],
      exams: [],
      results: [],
      attempts: [],
      notifications: [],
      activities: [],
      performance: [],
      bookmarkedQuestionIds: [],
      bookmarkedMaterialIds: [],
      registeredExamIds: [],
    };

    const saved = await saveWorkspaceState(
      STUDENT_WORKSPACE_COLLECTION,
      'student-1',
      validStudentState,
      workspaceStateSchemas.student,
      { getCollection: async () => fake.collection },
    );

    assert.ok(saved.updatedAt);
    await assert.rejects(
      () =>
        saveWorkspaceState(
          STUDENT_WORKSPACE_COLLECTION,
          'student-1',
          { ...validStudentState, registeredExamIds: [123] },
          workspaceStateSchemas.student,
          { getCollection: async () => fake.collection },
        ),
      (error: unknown) =>
        error instanceof AppError && error.code === 'VALIDATION_ERROR',
    );
  });
});
