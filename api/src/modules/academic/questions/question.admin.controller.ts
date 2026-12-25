import type { Request, Response } from 'express';
import { getRequestAuth } from '../../../middlewares/internal-auth.js';
import { notifyQuestionCreated } from '../../notifications/notification.events.js';
import {
  createAdminQuestion,
  deleteAdminQuestion,
  getAdminQuestionById,
  listAdminQuestions,
  updateAdminQuestion,
} from './question.admin.service.js';

export async function getAdminQuestions(
  request: Request,
  response: Response,
): Promise<void> {
  const result = await listAdminQuestions(request.query);
  response.status(200).json(result);
}

export async function getAdminQuestion(
  request: Request,
  response: Response,
): Promise<void> {
  const question = await getAdminQuestionById(request.params.id);
  response.status(200).json({ data: question });
}

export async function postAdminQuestion(
  request: Request,
  response: Response,
): Promise<void> {
  const auth = getRequestAuth(response);
  const question = await createAdminQuestion(request.body, {
    userId: auth.userId,
  });
  await notifyQuestionCreated(question);
  response.status(201).json({ data: question });
}

export async function putAdminQuestion(
  request: Request,
  response: Response,
): Promise<void> {
  const auth = getRequestAuth(response);
  const question = await updateAdminQuestion(request.params.id, request.body, {
    userId: auth.userId,
  });
  response.status(200).json({ data: question });
}

export async function removeAdminQuestion(
  request: Request,
  response: Response,
): Promise<void> {
  const result = await deleteAdminQuestion(request.params.id);
  response.status(200).json({ data: result });
}
