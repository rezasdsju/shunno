import type { RequestHandler } from 'express';
import { log } from '../shared/logger.js';

export const requestLogger: RequestHandler = (request, response, next) => {
  const startedAt = process.hrtime.bigint();

  response.on('finish', () => {
    const durationMs =
      Number(process.hrtime.bigint() - startedAt) / 1_000_000;

    log('info', 'HTTP request completed', {
      requestId: response.locals.requestId,
      method: request.method,
      path: request.path,
      status: response.statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
    });
  });

  next();
};
