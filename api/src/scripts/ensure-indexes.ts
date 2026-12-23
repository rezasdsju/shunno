import 'dotenv/config';
import { closeDatabase, getDatabase } from '../config/database.js';
import { ensureIndexes } from '../config/indexes.js';

async function main(): Promise<void> {
  const database = await getDatabase();
  await ensureIndexes(database);
  console.log('SHUNNO academic indexes are ready.');
}

main()
  .catch((error: unknown) => {
    console.error(
      'Failed to ensure indexes:',
      error instanceof Error ? error.message : 'Unknown error',
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabase().catch(() => undefined);
  });
