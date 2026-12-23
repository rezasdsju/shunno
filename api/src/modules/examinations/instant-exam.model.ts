import type { Collection, ObjectId } from 'mongodb';
import { getDatabase } from '../../config/database.js';
import type { PublicQuestion } from '../academic/questions/question.mapper.js';

export type InstantExamScope =
  | { type: 'subject'; subjectId: string }
  | { type: 'chapters'; chapterIds: string[] };

export type InstantExamAnswerKey = {
  questionId: string;
  correctIndexes: number[];
  explanation?: string;
};

export type InstantExamReviewAnswer = {
  questionId: string;
  selectedIndexes: number[];
  correctIndexes: number[];
  correct: boolean;
  marksAwarded: number;
  explanation?: string;
};

export type InstantExamResult = {
  score: number;
  totalMarks: number;
  percent: number;
  correctCount: number;
  totalCount: number;
  timeSpentSeconds: number;
  answers: InstantExamReviewAnswer[];
};

export type InstantExamSessionDocument = {
  _id: ObjectId;
  /** Better Auth user id when the session was created by a signed-in user. */
  ownerId?: string;
  ownerRole?: 'admin' | 'student';
  scope: InstantExamScope;
  questionCount: number;
  durationMinutes: number;
  durationSeconds: number;
  startedAt: Date;
  expiresAt: Date;
  status: 'active' | 'submitted';
  submittedAt?: Date;
  questions: PublicQuestion[];
  answerKey: InstantExamAnswerKey[];
  result?: InstantExamResult;
};

export async function getExamSessionsCollection(): Promise<
  Collection<InstantExamSessionDocument>
> {
  const database = await getDatabase();
  return database.collection<InstantExamSessionDocument>('exam_sessions');
}
