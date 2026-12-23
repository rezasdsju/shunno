import { Router } from 'express';
import type { Request, Response } from 'express';
import {
  getPracticeQuestions,
  listPracticeOptions,
  reviewPracticeAnswer,
} from './practice.service.js';

export const practiceRouter = Router();

practiceRouter.get('/options', async (_request: Request, response: Response) => {
  const options = await listPracticeOptions();
  response.status(200).json({ data: options });
});

practiceRouter.get('/questions', async (request: Request, response: Response) => {
  const page = await getPracticeQuestions(request.query);
  response.status(200).json({ data: page.questions, meta: page.meta });
});

practiceRouter.post(
  '/questions/:id/answer',
  async (request: Request, response: Response) => {
    const review = await reviewPracticeAnswer(request.params.id, request.body);
    response.status(200).json({ data: review });
  },
);
