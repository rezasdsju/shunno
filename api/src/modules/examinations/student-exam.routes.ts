import { Router } from 'express';
import type { Request, Response } from 'express';
import {
  getRequestAuth,
  requireInternalAuth,
  requireRole,
} from '../../middlewares/internal-auth.js';
import {
  createInstantExam,
  getInstantExamSession,
  listInstantExamOptions,
  submitInstantExam,
  type InstantExamOwner,
} from './instant-exam.service.js';
import { notifyExamSubmitted } from '../notifications/notification.events.js';

function getStudentOwner(response: Response): InstantExamOwner {
  const auth = getRequestAuth(response);
  return { userId: auth.userId, role: 'student' };
}

/**
 * Authenticated student instant-exam surface used through the web BFF.
 * Sessions created here are attributed to the authenticated student so they
 * can feed personal statistics and rankings without exposing the internal
 * service token to the browser.
 */
export const studentExamsRouter = Router();

studentExamsRouter.use(requireInternalAuth, requireRole('student'));

studentExamsRouter.get('/', async (_request: Request, response: Response) => {
  const options = await listInstantExamOptions();
  response.status(200).json({ data: options });
});

studentExamsRouter.post('/', async (request: Request, response: Response) => {
  const session = await createInstantExam(
    request.body,
    {},
    getStudentOwner(response),
  );
  response.status(201).json({ data: session });
});

studentExamsRouter.get('/:id', async (request: Request, response: Response) => {
  const session = await getInstantExamSession(
    request.params.id,
    {},
    getStudentOwner(response),
  );
  response.status(200).json({ data: session });
});

studentExamsRouter.put('/:id', async (request: Request, response: Response) => {
  const owner = getStudentOwner(response);
  const sessionId = String(request.params.id ?? '');
  const session = await submitInstantExam(
    sessionId,
    request.body,
    {},
    owner,
  );
  await notifyExamSubmitted(owner, sessionId, session);
  response.status(200).json({ data: session });
});
