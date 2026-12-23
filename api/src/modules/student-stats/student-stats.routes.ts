import { Router } from 'express';
import type { Request, Response } from 'express';
import {
  getRequestAuth,
  requireInternalAuth,
  requireRole,
} from '../../middlewares/internal-auth.js';
import { getStudentExamStats } from './student-stats.service.js';

export const studentStatsRouter = Router();

studentStatsRouter.use(requireInternalAuth, requireRole('student'));
studentStatsRouter.get('/', async (_request: Request, response: Response) => {
  const auth = getRequestAuth(response);
  const stats = await getStudentExamStats(auth.userId);
  response.status(200).json({ data: stats });
});
