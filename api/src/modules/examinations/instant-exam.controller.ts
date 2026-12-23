import type { Request, Response } from 'express';
import { getOptionalRequestAuth } from '../../middlewares/internal-auth.js';
import {
  createInstantExam,
  getInstantExamSession,
  listInstantExamOptions,
  listInstantExamSuggestions,
  submitInstantExam,
  type InstantExamOwner,
} from './instant-exam.service.js';

function getOwner(response: Response): InstantExamOwner | undefined {
  const auth = getOptionalRequestAuth(response);
  return auth ? { userId: auth.userId, role: auth.role } : undefined;
}

export async function getInstantExamOptions(
  _request: Request,
  response: Response,
): Promise<void> {
  const options = await listInstantExamOptions();
  response.status(200).json({ data: options });
}

export async function getInstantExamSuggestions(
  request: Request,
  response: Response,
): Promise<void> {
  const suggestions = await listInstantExamSuggestions(request.query);
  response.status(200).json({ data: suggestions });
}

export async function createInstantExamSession(
  request: Request,
  response: Response,
): Promise<void> {
  const session = await createInstantExam(
    request.body,
    {},
    getOwner(response),
  );
  response.status(201).json({ data: session });
}

export async function getInstantExamSessionById(
  request: Request,
  response: Response,
): Promise<void> {
  const session = await getInstantExamSession(
    request.params.id,
    {},
    getOwner(response),
  );
  response.status(200).json({ data: session });
}

export async function submitInstantExamSession(
  request: Request,
  response: Response,
): Promise<void> {
  const session = await submitInstantExam(
    request.params.id,
    request.body,
    {},
    getOwner(response),
  );
  response.status(200).json({ data: session });
}
