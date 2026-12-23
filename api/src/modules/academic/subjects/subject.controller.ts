import type { Request, Response } from 'express';
import { listPublicSubjects } from './subject.service.js';

export async function getSubjects(
  request: Request,
  response: Response,
): Promise<void> {
  const result = await listPublicSubjects(request.query);
  response.status(200).json(result);
}
