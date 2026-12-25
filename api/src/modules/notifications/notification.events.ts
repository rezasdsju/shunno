import type { RequestAuth } from '../../middlewares/internal-auth.js';
import { log } from '../../shared/logger.js';
import type { AdminQuestion } from '../academic/questions/question.mapper.js';
import type { InstantExamSessionView } from '../examinations/instant-exam.service.js';
import {
  createNotification,
  listAdminUserIds,
  type CreateNotificationInput,
} from './notification.service.js';

export type NotificationEventDependencies = {
  createNotification?: typeof createNotification;
  listAdminUserIds?: typeof listAdminUserIds;
};

function resolveEventDependencies(
  dependencies: NotificationEventDependencies,
): Required<NotificationEventDependencies> {
  return {
    createNotification:
      dependencies.createNotification ?? createNotification,
    listAdminUserIds: dependencies.listAdminUserIds ?? listAdminUserIds,
  };
}

async function safely(
  event: string,
  task: () => Promise<void>,
): Promise<void> {
  try {
    await task();
  } catch (error) {
    log('warn', 'Notification dispatch failed', {
      event,
      reason: error instanceof Error ? error.message : 'unknown error',
    });
  }
}

export async function notifyExamSubmitted(
  owner: { userId: string; role: 'admin' | 'student' },
  sessionId: string,
  session: InstantExamSessionView,
  dependencyOverrides: NotificationEventDependencies = {},
): Promise<void> {
  const { createNotification: create, listAdminUserIds: listAdminIds } =
    resolveEventDependencies(dependencyOverrides);
  const result = session.result;
  if (!result) {
    return;
  }

  const studentInput: CreateNotificationInput = {
    userId: owner.userId,
    role: owner.role,
    type: 'exam_result',
    dedupeKey: `exam-submitted:${sessionId}`,
    href: '/dashboard/student/results',
    title: {
      en: 'Exam submitted',
      bn: 'পরীক্ষা জমা হয়েছে',
    },
    body: {
      en: `You scored ${result.score}/${result.totalMarks} (${result.percent}%) with ${result.correctCount}/${result.totalCount} correct answers.`,
      bn: `আপনি ${result.totalCount}টির মধ্যে ${result.correctCount}টি সঠিক উত্তর দিয়ে ${result.totalMarks} নম্বরের মধ্যে ${result.score} নম্বর (${result.percent}%) পেয়েছেন।`,
    },
  };

  await safely('exam-submitted:student', async () => {
    await create(studentInput);
  });

  await safely('exam-submitted:admin', async () => {
    const adminIds = await listAdminIds();
    await Promise.all(
      adminIds.map((adminId) =>
        create({
          userId: adminId,
          role: 'admin',
          type: 'exam_submission',
          dedupeKey: `student-exam-submitted:${sessionId}`,
          href: '/admin/results',
          title: {
            en: 'Student exam submitted',
            bn: 'শিক্ষার্থীর পরীক্ষা জমা হয়েছে',
          },
          body: {
            en: `A student submitted an exam and scored ${result.score}/${result.totalMarks} (${result.percent}%).`,
            bn: `একজন শিক্ষার্থী পরীক্ষা জমা দিয়ে ${result.totalMarks} নম্বরের মধ্যে ${result.score} নম্বর (${result.percent}%) পেয়েছেন।`,
          },
        }),
      ),
    );
  });
}

export async function notifyProfileUpdated(
  auth: RequestAuth,
  profileName: string,
  dependencyOverrides: NotificationEventDependencies = {},
): Promise<void> {
  const { createNotification: create } =
    resolveEventDependencies(dependencyOverrides);
  const isAdmin = auth.role === 'admin';
  const input: CreateNotificationInput = {
    userId: auth.userId,
    role: auth.role,
    type: 'profile_updated',
    href: isAdmin ? '/admin/profile' : '/dashboard/student/profile',
    title: {
      en: 'Profile updated',
      bn: 'প্রোফাইল আপডেট হয়েছে',
    },
    body: {
      en: `Your profile "${profileName}" was saved successfully.`,
      bn: `আপনার প্রোফাইল "${profileName}" সফলভাবে সংরক্ষিত হয়েছে।`,
    },
  };

  await safely('profile-updated', async () => {
    await create(input);
  });
}

export async function notifyQuestionCreated(
  question: AdminQuestion,
  dependencyOverrides: NotificationEventDependencies = {},
): Promise<void> {
  const { createNotification: create, listAdminUserIds: listAdminIds } =
    resolveEventDependencies(dependencyOverrides);

  await safely('question-created', async () => {
    const adminIds = await listAdminIds();
    const chapterLabel = question.chapterName
      ? ` (${question.chapterName})`
      : '';

    await Promise.all(
      adminIds.map((adminId) =>
        create({
          userId: adminId,
          role: 'admin',
          type: 'question_created',
          dedupeKey: `question-created:${question.id}`,
          href: `/admin/questions/${question.id}`,
          title: {
            en: 'New question added',
            bn: 'নতুন প্রশ্ন যোগ হয়েছে',
          },
          body: {
            en: `A new question was created in ${question.subjectName}${chapterLabel}.`,
            bn: `${question.subjectName}${chapterLabel} বিষয়ে একটি নতুন প্রশ্ন তৈরি হয়েছে।`,
          },
        }),
      ),
    );
  });
}
