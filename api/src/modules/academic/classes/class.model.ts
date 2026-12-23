import type { Collection } from 'mongodb';
import { getDatabase } from '../../../config/database.js';
import type { ClassDocument } from './class.types.js';

export async function getClassesCollection(): Promise<Collection<ClassDocument>> {
  const db = await getDatabase();
  return db.collection<ClassDocument>('classes');
}
