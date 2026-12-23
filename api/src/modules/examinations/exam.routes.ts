import { Router } from 'express';
import { optionalInternalAuth } from '../../middlewares/internal-auth.js';
import {
  createInstantExamSession,
  getInstantExamOptions,
  getInstantExamSessionById,
  getInstantExamSuggestions,
  submitInstantExamSession,
} from './instant-exam.controller.js';

export const examsRouter = Router();

examsRouter.get('/instant/options', getInstantExamOptions);
examsRouter.get('/instant/suggestions', getInstantExamSuggestions);
examsRouter.post('/instant', optionalInternalAuth, createInstantExamSession);
examsRouter.get(
  '/instant/:id',
  optionalInternalAuth,
  getInstantExamSessionById,
);
examsRouter.post(
  '/instant/:id/submit',
  optionalInternalAuth,
  submitInstantExamSession,
);
