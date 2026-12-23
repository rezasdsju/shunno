import type { Request, Response } from 'express';
import { listPublicChapters } from './chapter.service.js';

export async function getChapters(
  request: Request,
  response: Response,
): Promise<void> {
  const result = await listPublicChapters(request.query);
  response.status(200).json(result);
}
