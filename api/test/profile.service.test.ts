import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ObjectId } from 'mongodb';
import {
  getProfile,
  saveProfile,
  type ProfileDocument,
} from '../src/modules/profiles/profile.service.js';
import { AppError } from '../src/shared/errors.js';

const USER_ID = 'user-123';
const CLASS_ID = '507f1f77bcf86cd799439031';

type Store = Map<string, ProfileDocument>;

function createDependencies() {
  const profiles: Store = new Map();
  let classDocument: Record<string, unknown> | null = {
    _id: new ObjectId(CLASS_ID),
    name: 'Government Job',
    code: 'GOVERNMENT_JOB',
  };

  return {
    profiles,
    setClass: (value: Record<string, unknown> | null) => {
      classDocument = value;
    },
    dependencies: {
      getProfiles: async () => ({
        findOne: async (filter: { _id: string }) =>
          profiles.get(filter._id) ?? null,
        updateOne: async (
          filter: { _id: string },
          update: Record<string, unknown>,
        ) => {
          const set = update.$set as Partial<ProfileDocument>;
          const insert = update.$setOnInsert as Partial<ProfileDocument>;
          const existing = profiles.get(filter._id);
          profiles.set(filter._id, {
            ...(existing ?? {}),
            ...(insert ?? {}),
            ...(set ?? {}),
          } as ProfileDocument);
          return { acknowledged: true };
        },
      }),
      getClasses: async () => ({
        findOne: async (filter: Record<string, unknown>) =>
          String(filter._id) === CLASS_ID ? classDocument : null,
      }),
      now: () => new Date('2026-12-23T10:00:00.000Z'),
    },
  };
}

describe('profiles', () => {
  it('returns safe defaults for a first-time user', async () => {
    const { dependencies } = createDependencies();
    const profile = await getProfile(
      { userId: USER_ID, role: 'student', email: 'student@example.com' },
      dependencies,
    );

    assert.equal(profile.name, 'Student');
    assert.equal(profile.classId, null);
    assert.equal(profile.email, 'student@example.com');
  });

  it('saves profile fields and resolves class details', async () => {
    const { dependencies } = createDependencies();
    const auth = {
      userId: USER_ID,
      role: 'student' as const,
      email: 'student@example.com',
    };
    const saved = await saveProfile(
      auth,
      {
        name: 'Rahim Uddin',
        image: 'https://example.com/avatar.png',
        classId: CLASS_ID,
        institution: 'Dhaka College',
        phone: '01700000000',
        bio: 'BCS aspirant',
      },
      dependencies,
    );

    assert.equal(saved.className, 'Government Job');
    assert.equal(saved.classCode, 'GOVERNMENT_JOB');
    assert.equal(saved.image, 'https://example.com/avatar.png');

    const loaded = await getProfile(auth, dependencies);
    assert.equal(loaded.name, 'Rahim Uddin');
    assert.equal(loaded.classId, CLASS_ID);
  });

  it('allows clearing the optional class and rejects invalid input', async () => {
    const { dependencies } = createDependencies();
    const auth = { userId: USER_ID, role: 'admin' as const };
    await saveProfile(auth, { name: 'Admin User', classId: CLASS_ID }, dependencies);
    const cleared = await saveProfile(
      auth,
      { name: 'Admin User', classId: null },
      dependencies,
    );
    assert.equal(cleared.classId, null);

    await assert.rejects(
      () =>
        saveProfile(
          auth,
          { name: 'Admin User', image: 'not-a-url' },
          dependencies,
        ),
      (error: unknown) =>
        error instanceof AppError && error.code === 'VALIDATION_ERROR',
    );

    await assert.rejects(
      () =>
        saveProfile(
          auth,
          { name: 'Admin User', unknownField: true },
          dependencies,
        ),
      (error: unknown) =>
        error instanceof AppError && error.code === 'VALIDATION_ERROR',
    );
  });
});
