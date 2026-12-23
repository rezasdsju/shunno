import type { Request, Response } from 'express';
import {
  getPublicQuestionById,
  listPublicQuestions,
} from './question.service.js';

export async function getQuestions(
  request: Request,
  response: Response,
): Promise<void> {
  const result = await listPublicQuestions(request.query);
  response.status(200).json(result);
}

export async function getQuestion(
  request: Request,
  response: Response,
): Promise<void> {
  const question = await getPublicQuestionById(request.params.id);
  response.status(200).json({ data: question });
}
