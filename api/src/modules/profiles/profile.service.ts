import { ObjectId } from 'mongodb';
import { z } from 'zod';
import { getDatabase } from '../../config/database.js';
import type { RequestAuth } from '../../middlewares/internal-auth.js';
import { validationError } from '../../shared/errors.js';
import {
  emptyStringToUndefined,
  objectIdStringSchema,
  parseWithSchema,
} from '../../shared/validation.js';

export const PROFILES_COLLECTION = 'profiles';

export type ProfileDocument = {
  _id: string;
  role: RequestAuth['role'];
  name: string;
  email: string;
  image: string | null;
  classId: string | null;
  className: string | null;
  classCode: string | null;
  institution: string;
  phone: string;
  bio: string;
  createdAt: Date;
  updatedAt: Date;
};

export type ProfileView = {
  userId: string;
  role: RequestAuth['role'];
  name: string;
  email: string;
  image: string | null;
  classId: string | null;
  className: string | null;
  classCode: string | null;
  institution: string;
  phone: string;
  bio: string;
  updatedAt: string | null;
};

type ProfileCollection = {
  findOne(filter: { _id: string }): Promise<ProfileDocument | null>;
  updateOne(
    filter: { _id: string },
    update: Record<string, unknown>,
    options: { upsert: true },
  ): Promise<{ acknowledged?: boolean }>;
};

type ClassCollection = {
  findOne(
    filter: Record<string, unknown>,
  ): Promise<Record<string, unknown> | null>;
};

export type ProfileDependencies = {
  getProfiles?: () => Promise<ProfileCollection>;
  getClasses?: () => Promise<ClassCollection>;
  now?: () => Date;
};

function optionalImageSchema() {
  return z
    .union([
      z
        .string()
        .trim()
        .max(2048)
        .refine(
          (value) => {
            try {
              const url = new URL(value);
              return url.protocol === 'http:' || url.protocol === 'https:';
            } catch {
              return false;
            }
          },
          { message: 'Image must be a valid http or https URL.' },
        ),
      z.null(),
    ])
    .optional();
}

export const profileUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    image: optionalImageSchema(),
    classId: z.preprocess(
      (value) => (value === '' ? null : value),
      z.union([objectIdStringSchema, z.null()]).optional(),
    ),
    institution: z.string().trim().max(200).optional().default(''),
    phone: z.string().trim().max(30).optional().default(''),
    bio: z.string().trim().max(500).optional().default(''),
  })
  .strict();

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

function defaultName(auth: RequestAuth): string {
  if (auth.email) {
    const local = auth.email.split('@')[0] ?? '';
    const cleaned = local
      .replace(/[._-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleaned) {
      return cleaned
        .split(' ')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ')
        .slice(0, 120);
    }
  }
  return auth.role === 'admin' ? 'Administrator' : 'Student';
}

function toView(document: ProfileDocument): ProfileView {
  return {
    userId: document._id,
    role: document.role,
    name: document.name,
    email: document.email,
    image: document.image ?? null,
    classId: document.classId ?? null,
    className: document.className ?? null,
    classCode: document.classCode ?? null,
    institution: document.institution ?? '',
    phone: document.phone ?? '',
    bio: document.bio ?? '',
    updatedAt: document.updatedAt
      ? new Date(document.updatedAt).toISOString()
      : null,
  };
}

async function defaultGetProfiles(): Promise<ProfileCollection> {
  const database = await getDatabase();
  return database.collection<ProfileDocument>(
    PROFILES_COLLECTION,
  ) as unknown as ProfileCollection;
}

async function defaultGetClasses(): Promise<ClassCollection> {
  const database = await getDatabase();
  return database.collection('classes') as unknown as ClassCollection;
}

export async function getProfile(
  auth: RequestAuth,
  dependencies: ProfileDependencies = {},
): Promise<ProfileView> {
  const getProfiles = dependencies.getProfiles ?? defaultGetProfiles;
  const profiles = await getProfiles();
  const document = await profiles.findOne({ _id: auth.userId });

  if (!document) {
    return {
      userId: auth.userId,
      role: auth.role,
      name: defaultName(auth),
      email: auth.email ?? '',
      image: null,
      classId: null,
      className: null,
      classCode: null,
      institution: '',
      phone: '',
      bio: '',
      updatedAt: null,
    };
  }

  return toView(document);
}

export async function saveProfile(
  auth: RequestAuth,
  rawInput: unknown,
  dependencies: ProfileDependencies = {},
): Promise<ProfileView> {
  const input = parseWithSchema(profileUpdateSchema, rawInput);
  const getProfiles = dependencies.getProfiles ?? defaultGetProfiles;
  const getClasses = dependencies.getClasses ?? defaultGetClasses;
  const profiles = await getProfiles();
  const existing = await profiles.findOne({ _id: auth.userId });

  let classId: string | null = input.classId ?? null;
  let className: string | null = null;
  let classCode: string | null = null;

  if (classId) {
    const classes = await getClasses();
    const classDocument = await classes.findOne({ _id: new ObjectId(classId) });
    if (!classDocument) {
      throw validationError([
        { path: 'classId', message: 'Selected class was not found.' },
      ]);
    }
    classId = String(classDocument._id);
    className = String(classDocument.name);
    classCode = String(classDocument.code);
  }

  const now = dependencies.now?.() ?? new Date();
  const image =
    input.image === undefined ? (existing?.image ?? null) : input.image;

  const document: ProfileDocument = {
    _id: auth.userId,
    role: auth.role,
    name: input.name,
    email: auth.email ?? existing?.email ?? '',
    image,
    classId,
    className,
    classCode,
    institution: input.institution,
    phone: input.phone,
    bio: input.bio,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  await profiles.updateOne(
    { _id: auth.userId },
    {
      $set: {
        role: document.role,
        name: document.name,
        email: document.email,
        image: document.image,
        classId: document.classId,
        className: document.className,
        classCode: document.classCode,
        institution: document.institution,
        phone: document.phone,
        bio: document.bio,
        updatedAt: document.updatedAt,
      },
      $setOnInsert: { createdAt: document.createdAt },
    },
    { upsert: true },
  );

  return toView(document);
}
