import type { Collection } from 'mongodb';
import { getDatabase } from '../../../config/database.js';
import type { IChapter } from './chapter.types.js';

export async function getChaptersCollection(): Promise<Collection<IChapter>> {
  const db = await getDatabase();
  return db.collection<IChapter>('chapters');
}
