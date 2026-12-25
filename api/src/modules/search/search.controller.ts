import type { Request, Response } from 'express';
import { getRequestAuth } from '../../middlewares/internal-auth.js';
import { searchAdmin, searchStudent } from './search.service.js';

export async function getAdminSearch(
  request: Request,
  response: Response,
): Promise<void> {
  const result = await searchAdmin(request.query);
  response.status(200).json(result);
}

export async function getStudentSearch(
  request: Request,
  response: Response,
): Promise<void> {
  const auth = getRequestAuth(response);
  const result = await searchStudent(auth.userId, request.query);
  response.status(200).json(result);
}
