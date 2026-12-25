import { z } from 'zod';
import { getDatabase } from '../../config/database.js';
import { getExamSessionsCollection, type InstantExamSessionDocument } from '../examinations/instant-exam.model.js';
import { PROFILES_COLLECTION, type ProfileDocument } from '../profiles/profile.service.js';
import { objectIdStringSchema } from '../../shared/validation.js';

export type StudentExamStats = {
  overview: {
    examsTaken: number;
    averagePercent: number;
    bestPercent: number;
    totalQuestions: number;
    correctAnswers: number;
    accuracyPercent: number;
    totalTimeSeconds: number;
    totalScore: number;
    totalMarks: number;
  };
  recentAttempts: Array<{
    sessionId: string;
    submittedAt: string;
    percent: number;
    score: number;
    totalMarks: number;
    correctCount: number;
    totalCount: number;
    timeSpentSeconds: number;
    subjectName: string | null;
    chapterNames: string[];
  }>;
  bySubject: Array<{
    subjectName: string;
    attempts: number;
    correctCount: number;
    totalCount: number;
    accuracyPercent: number;
  }>;
  ranking: {
    rank: number | null;
    totalStudents: number;
    averagePercent: number | null;
    leaderboard: Array<{
      rank: number;
      displayName: string;
      averagePercent: number;
      examsTaken: number;
      isCurrentUser: boolean;
    }>;
  };
};

type SessionCollection = {
  find(filter: Record<string, unknown>): {
    toArray(): Promise<InstantExamSessionDocument[]>;
  };
};

type ProfileCollection = {
  find(filter: Record<string, unknown>): {
    toArray(): Promise<Array<Pick<ProfileDocument, '_id' | 'name'>>>;
  };
};

export type StudentStatsDependencies = {
  getSessions?: () => Promise<SessionCollection>;
  getProfiles?: () => Promise<ProfileCollection>;
};

type OwnedSession = InstantExamSessionDocument & { ownerId: string };

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function sessionScopeNames(session: InstantExamSessionDocument): {
  subjectName: string | null;
  chapterNames: string[];
} {
  const subjectNames: string[] = [];
  const chapterNames: string[] = [];

  for (const question of session.questions) {
    if (!subjectNames.includes(question.subjectName)) {
      subjectNames.push(question.subjectName);
    }
    if (question.chapterName && !chapterNames.includes(question.chapterName)) {
      chapterNames.push(question.chapterName);
    }
  }

  return {
    subjectName: subjectNames.length > 0 ? subjectNames.join(', ') : null,
    chapterNames,
  };
}

function submittedAtTime(session: OwnedSession): number {
  return new Date(
    session.submittedAt ?? session.expiresAt ?? session.startedAt,
  ).getTime();
}

function average(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export async function getStudentExamStats(
  rawUserId: unknown,
  dependencies: StudentStatsDependencies = {},
): Promise<StudentExamStats> {
  const userId = objectIdStringSchema.safeParse(rawUserId).success
    ? String(rawUserId)
    : z.string().min(1).max(128).parse(rawUserId);

  const getSessions =
    dependencies.getSessions ??
    (async () => {
      const collection = await getExamSessionsCollection();
      return {
        find: (filter: Record<string, unknown>) =>
          collection.find(filter as never) as unknown as {
            toArray(): Promise<InstantExamSessionDocument[]>;
          },
      };
    });
  const getProfiles =
    dependencies.getProfiles ??
    (async () => {
      const database = await getDatabase();
      return database.collection<ProfileDocument>(PROFILES_COLLECTION) as unknown as ProfileCollection;
    });

  const sessions = await getSessions();
  const allSubmitted = ((await sessions
    .find({
      status: 'submitted',
      ownerId: { $exists: true, $nin: [null, ''] },
      result: { $exists: true },
    })
    .toArray()) as OwnedSession[]).filter(
    (session) =>
      typeof session.ownerId === 'string' &&
      session.ownerId.trim().length > 0 &&
      Boolean(session.result),
  );

  const ownSessions = allSubmitted
    .filter((session) => session.ownerId === userId && session.result)
    .sort((a, b) => submittedAtTime(b) - submittedAtTime(a));

  const percents = ownSessions.map((session) => session.result?.percent ?? 0);
  const totalQuestions = ownSessions.reduce(
    (sum, session) => sum + (session.result?.totalCount ?? 0),
    0,
  );
  const correctAnswers = ownSessions.reduce(
    (sum, session) => sum + (session.result?.correctCount ?? 0),
    0,
  );
  const totalTimeSeconds = ownSessions.reduce(
    (sum, session) => sum + (session.result?.timeSpentSeconds ?? 0),
    0,
  );
  const totalScore = ownSessions.reduce(
    (sum, session) => sum + (session.result?.score ?? 0),
    0,
  );
  const totalMarks = ownSessions.reduce(
    (sum, session) => sum + (session.result?.totalMarks ?? 0),
    0,
  );

  const subjectAccumulator = new Map<
    string,
    { attempts: Set<string>; correctCount: number; totalCount: number }
  >();

  for (const session of ownSessions) {
    if (!session.result) {
      continue;
    }
    const questionsById = new Map(
      session.questions.map((question) => [question.id, question]),
    );
    for (const answer of session.result.answers) {
      const question = questionsById.get(answer.questionId);
      const subjectName = question?.subjectName ?? 'General';
      const entry = subjectAccumulator.get(subjectName) ?? {
        attempts: new Set<string>(),
        correctCount: 0,
        totalCount: 0,
      };
      entry.attempts.add(String(session._id));
      entry.totalCount += 1;
      if (answer.correct) {
        entry.correctCount += 1;
      }
      subjectAccumulator.set(subjectName, entry);
    }
  }

  const bySubject = [...subjectAccumulator.entries()]
    .map(([subjectName, entry]) => ({
      subjectName,
      attempts: entry.attempts.size,
      correctCount: entry.correctCount,
      totalCount: entry.totalCount,
      accuracyPercent:
        entry.totalCount > 0
          ? round2((entry.correctCount / entry.totalCount) * 100)
          : 0,
    }))
    .sort((a, b) => b.totalCount - a.totalCount || a.subjectName.localeCompare(b.subjectName));

  const recentAttempts = ownSessions.slice(0, 10).map((session) => {
    const names = sessionScopeNames(session);
    return {
      sessionId: String(session._id),
      submittedAt: new Date(
        session.submittedAt ?? session.expiresAt ?? session.startedAt,
      ).toISOString(),
      percent: session.result?.percent ?? 0,
      score: session.result?.score ?? 0,
      totalMarks: session.result?.totalMarks ?? 0,
      correctCount: session.result?.correctCount ?? 0,
      totalCount: session.result?.totalCount ?? 0,
      timeSpentSeconds: session.result?.timeSpentSeconds ?? 0,
      subjectName: names.subjectName,
      chapterNames: names.chapterNames,
    };
  });

  const grouped = new Map<string, { percents: number[]; average: number }>();
  for (const session of allSubmitted) {
    const entry = grouped.get(session.ownerId) ?? { percents: [], average: 0 };
    entry.percents.push(session.result?.percent ?? 0);
    grouped.set(session.ownerId, entry);
  }
  for (const entry of grouped.values()) {
    entry.average = average(entry.percents);
  }

  const ranked = [...grouped.entries()]
    .map(([ownerId, entry]) => ({
      ownerId,
      average: entry.average,
      averageRounded: round2(entry.average),
      examsTaken: entry.percents.length,
    }))
    .sort(
      (a, b) =>
        b.averageRounded - a.averageRounded ||
        b.examsTaken - a.examsTaken ||
        a.ownerId.localeCompare(b.ownerId),
    );

  const competitionRanks: number[] = [];
  ranked.forEach((entry, index) => {
    const previous = index > 0 ? ranked[index - 1] : undefined;
    if (
      previous &&
      previous.averageRounded === entry.averageRounded &&
      previous.examsTaken === entry.examsTaken
    ) {
      competitionRanks.push(competitionRanks[index - 1]!);
    } else {
      competitionRanks.push(index + 1);
    }
  });
  const withRanks = ranked.map((entry, index) => ({
    ...entry,
    rank: competitionRanks[index]!,
  }));

  const currentEntry = withRanks.find((entry) => entry.ownerId === userId);
  const leaderboardEntries = withRanks.slice(0, 10);
  if (currentEntry && !leaderboardEntries.some((entry) => entry.ownerId === userId)) {
    leaderboardEntries.push(currentEntry);
  }

  const neededIds = new Set<string>([
    ...leaderboardEntries.map((entry) => entry.ownerId),
    ...(currentEntry ? [userId] : []),
  ]);
  const profiles = await getProfiles();
  const profileDocuments = await profiles
    .find({ _id: { $in: [...neededIds] } })
    .toArray();
  const namesById = new Map(
    profileDocuments.map((profile) => [String(profile._id), profile.name]),
  );

  const leaderboard = leaderboardEntries.map((entry) => ({
    rank: entry.rank,
    displayName:
      namesById.get(entry.ownerId) ??
      (entry.ownerId === userId ? 'You' : 'Student'),
    averagePercent: entry.averageRounded,
    examsTaken: entry.examsTaken,
    isCurrentUser: entry.ownerId === userId,
  }));

  return {
    overview: {
      examsTaken: ownSessions.length,
      averagePercent: round2(average(percents)),
      bestPercent: percents.length > 0 ? round2(Math.max(...percents)) : 0,
      totalQuestions,
      correctAnswers,
      accuracyPercent:
        totalQuestions > 0 ? round2((correctAnswers / totalQuestions) * 100) : 0,
      totalTimeSeconds,
      totalScore: round2(totalScore),
      totalMarks: round2(totalMarks),
    },
    recentAttempts,
    bySubject,
    ranking: {
      rank: currentEntry?.rank ?? null,
      totalStudents: withRanks.length,
      averagePercent: currentEntry?.averageRounded ?? null,
      leaderboard,
    },
  };
}
