import type { Collection } from 'mongodb';
import { getDatabase } from '../../../config/database.js';
import type { ISubject } from './subject.types.js';

export async function getSubjectsCollection(): Promise<Collection<ISubject>> {
  const db = await getDatabase();
  return db.collection<ISubject>('subjects');
}
