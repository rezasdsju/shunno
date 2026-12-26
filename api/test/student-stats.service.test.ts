import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ObjectId } from 'mongodb';
import type { InstantExamSessionDocument } from '../src/modules/examinations/instant-exam.model.js';
import type { PublicQuestion } from '../src/modules/academic/questions/question.mapper.js';
import { getStudentExamStats } from '../src/modules/student-stats/student-stats.service.js';

function createQuestion(subjectName: string): PublicQuestion {
  return {
    id: new ObjectId().toHexString(),
    classId: new ObjectId().toHexString(),
    className: 'Government Job',
    subjectId: new ObjectId().toHexString(),
    subjectName,
    chapterId: new ObjectId().toHexString(),
    chapterName: 'Idioms and Phrases',
    type: 'mcq',
    question: 'A sample question?',
    options: ['A', 'B', 'C', 'D'],
    difficulty: 'medium',
    marks: 1,
    examSources: [],
  };
}

function createSubmittedSession(
  ownerId: string | undefined,
  percent: number,
  correctCount: number,
  totalCount: number,
): InstantExamSessionDocument {
  const questions = Array.from({ length: totalCount }, () =>
    createQuestion('English'),
  );
  const answers = questions.map((question, index) => ({
    questionId: question.id,
    selectedIndexes: index < correctCount ? [1] : [0],
    correctIndexes: [1],
    correct: index < correctCount,
    marksAwarded: index < correctCount ? 1 : 0,
  }));
  return {
    _id: new ObjectId(),
    ...(ownerId ? { ownerId } : {}),
    scope: { type: 'subject', subjectId: '507f1f77bcf86cd799439011' },
    questionCount: totalCount,
    durationMinutes: totalCount,
    durationSeconds: totalCount * 60,
    startedAt: new Date('2026-12-23T09:00:00.000Z'),
    expiresAt: new Date('2026-12-23T09:10:00.000Z'),
    status: 'submitted',
    submittedAt: new Date('2026-12-23T09:05:00.000Z'),
    questions,
    answerKey: [],
    result: {
      score: correctCount,
      totalMarks: totalCount,
      percent,
      correctCount,
      totalCount,
      timeSpentSeconds: 300,
      answers,
    },
  };
}

describe('student exam statistics', () => {
  it('summarises owned attempts and builds a fair ranking', async () => {
    const sessions = [
      createSubmittedSession('student-a', 80, 4, 5),
      createSubmittedSession('student-a', 60, 3, 5),
      createSubmittedSession('student-b', 70, 7, 10),
      createSubmittedSession(undefined, 100, 5, 5),
    ];
    const profiles = new Map([
      ['student-a', 'Ayesha'],
      ['student-b', 'Rafiq'],
    ]);

    const stats = await getStudentExamStats('student-a', {
      getSessions: async () => ({
        find: () => ({ toArray: async () => sessions }),
      }),
      getProfiles: async () => ({
        find: () => ({
          toArray: async () =>
            [...profiles.entries()].map(([id, name]) => ({ _id: id, name })),
        }),
      }),
    });

    assert.equal(stats.overview.examsTaken, 2);
    assert.equal(stats.overview.averagePercent, 70);
    assert.equal(stats.overview.bestPercent, 80);
    assert.equal(stats.overview.accuracyPercent, 70);
    assert.equal(stats.bySubject.length, 1);
    assert.equal(stats.bySubject[0]?.subjectName, 'English');
    assert.equal(stats.recentAttempts.length, 2);

    assert.equal(stats.ranking.rank, 1);
    assert.equal(stats.ranking.totalStudents, 2);
    assert.equal(stats.ranking.leaderboard[0]?.displayName, 'Ayesha');
    assert.equal(stats.ranking.leaderboard[0]?.isCurrentUser, true);
    assert.equal(stats.ranking.leaderboard[1]?.rank, 2);
  });

  it('returns empty statistics for a student without owned attempts', async () => {
    const stats = await getStudentExamStats('student-new', {
      getSessions: async () => ({
        find: () => ({ toArray: async () => [] }),
      }),
      getProfiles: async () => ({
        find: () => ({ toArray: async () => [] }),
      }),
    });

    assert.equal(stats.overview.examsTaken, 0);
    assert.equal(stats.overview.averagePercent, 0);
    assert.equal(stats.ranking.rank, null);
    assert.equal(stats.ranking.leaderboard.length, 0);
  });
});
