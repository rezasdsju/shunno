import type { Request, Response } from 'express';
import { listPublicClasses } from './class.service.js';

export async function getClasses(
  request: Request,
  response: Response,
): Promise<void> {
  const result = await listPublicClasses(request.query);
  response.status(200).json(result);
}
