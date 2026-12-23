import type { Collection } from 'mongodb';
import { getDatabase } from '../../../config/database.js';
import type { QuestionDocument } from './question.types.js';

export async function getQuestionsCollection(): Promise<
  Collection<QuestionDocument>
> {
  const db = await getDatabase();
  return db.collection<QuestionDocument>('questions');
}
