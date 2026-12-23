import { MongoClient, type Db } from 'mongodb';
import { AppError } from '../shared/errors.js';
import { getConfig } from './env.js';

type MongoCache = {
  client?: MongoClient;
  db?: Promise<Db>;
};

const globalForMongo = globalThis as typeof globalThis & {
  __shunnoMongoCache?: MongoCache;
};

const mongoCache =
  globalForMongo.__shunnoMongoCache ??
  (globalForMongo.__shunnoMongoCache = {});

export async function getDatabase(): Promise<Db> {
  const { mongodbUri: uri, dbName } = getConfig();

  if (!uri) {
    throw new AppError(
      503,
      'DATABASE_NOT_CONFIGURED',
      'Database access is not configured.',
    );
  }

  mongoCache.db ??= (async () => {
    const client = mongoCache.client ?? new MongoClient(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    mongoCache.client = client;
    await client.connect();
    return client.db(dbName);
  })().catch((error) => {
    mongoCache.db = undefined;
    throw error;
  });

  return mongoCache.db;
}

export async function closeDatabase(): Promise<void> {
  const client = mongoCache.client;
  mongoCache.db = undefined;
  mongoCache.client = undefined;

  if (client) {
    await client.close();
  }
}
