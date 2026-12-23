import { Router } from 'express';
import type { Request, Response } from 'express';
import { AppError } from '../../shared/errors.js';
import { chatWithShunnoAi } from './ai.service.js';

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;

type RateBucket = { count: number; resetAt: number };

const buckets = new Map<string, RateBucket>();

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    if (buckets.size > 5000) {
      for (const [bucketKey, value] of buckets) {
        if (value.resetAt <= now) {
          buckets.delete(bucketKey);
        }
      }
    }
    return true;
  }
  if (bucket.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }
  bucket.count += 1;
  return true;
}

export const aiRouter = Router();

aiRouter.post('/chat', async (request: Request, response: Response) => {
  const rateKey = request.ip || request.socket.remoteAddress || 'unknown';
  if (!checkRateLimit(rateKey)) {
    throw new AppError(
      429,
      'RATE_LIMITED',
      'Too many SHUNNO AI requests. Please wait a moment and try again.',
    );
  }

  const result = await chatWithShunnoAi(request.body);
  response.status(200).json({ data: result });
});
