import { MongoClient, type Db } from "mongodb";

type MongoCache = {
  client?: MongoClient;
  db?: Promise<Db>;
};

const globalForMongo = globalThis as typeof globalThis & {
  __mongoCache?: MongoCache;
};

const mongoCache = globalForMongo.__mongoCache ?? (globalForMongo.__mongoCache = {});

export function getDb(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.DB_NAME;

  if (!uri || !dbName) {
    return Promise.reject(
      new Error("MONGODB_URI and DB_NAME must be set to access the database."),
    );
  }

  mongoCache.db ??= (async () => {
    mongoCache.client ??= new MongoClient(uri);
    await mongoCache.client.connect();
    return mongoCache.client.db(dbName);
  })().catch((error) => {
    mongoCache.db = undefined;
    throw error;
  });

  return mongoCache.db;
}