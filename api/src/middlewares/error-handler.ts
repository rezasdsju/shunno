import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { log } from '../shared/logger.js';
import { AppError } from '../shared/errors.js';

type ErrorDetail = {
  path: string;
  message: string;
};

function formatZodIssues(error: ZodError): ErrorDetail[] {
  return error.issues.map((issue) => ({
    path: issue.path.join('.') || 'request',
    message: issue.message,
  }));
}

export const notFoundHandler: RequestHandler = (request, response) => {
  const requestId = response.locals.requestId as string | undefined;

  response.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'The requested resource was not found.',
      requestId,
    },
  });
};

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  request,
  response,
  _next,
) => {
  const requestId = response.locals.requestId as string | undefined;

  if (error instanceof AppError) {
    response.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
        ...(error.details === undefined ? {} : { details: error.details }),
        requestId,
      },
    });
    return;
  }

  if (error instanceof ZodError) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Please review the submitted information.',
        details: formatZodIssues(error),
        requestId,
      },
    });
    return;
  }

  // Express body-parser errors expose a numeric status and a safe message.
  if (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof error.status === 'number' &&
    error.status >= 400 &&
    error.status < 500
  ) {
    const code = error.status === 413 ? 'PAYLOAD_TOO_LARGE' : 'BAD_REQUEST';
    const message =
      error.status === 413
        ? 'The request payload is too large.'
        : 'The request could not be processed.';

    response.status(error.status).json({
      error: { code, message, requestId },
    });
    return;
  }

  log('error', 'Unhandled request error', {
    requestId,
    method: request.method,
    path: request.path,
    errorName: error instanceof Error ? error.name : typeof error,
    errorMessage: error instanceof Error ? error.message : 'Unknown error',
    stack: error instanceof Error ? error.stack : undefined,
  });

  response.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred.',
      requestId,
    },
  });
};
