import { Router } from 'express';
import {
  requireInternalAuth,
  requireRole,
} from '../../../middlewares/internal-auth.js';
import {
  getAdminQuestion,
  getAdminQuestions,
  postAdminQuestion,
  putAdminQuestion,
  removeAdminQuestion,
} from './question.admin.controller.js';

export const adminQuestionsRouter = Router();

adminQuestionsRouter.use(requireInternalAuth, requireRole('admin'));
adminQuestionsRouter.get('/', getAdminQuestions);
adminQuestionsRouter.post('/', postAdminQuestion);
adminQuestionsRouter.get('/:id', getAdminQuestion);
adminQuestionsRouter.put('/:id', putAdminQuestion);
adminQuestionsRouter.patch('/:id', putAdminQuestion);
adminQuestionsRouter.delete('/:id', removeAdminQuestion);
