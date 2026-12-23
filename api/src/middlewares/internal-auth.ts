import { timingSafeEqual } from 'node:crypto';
import type { RequestHandler, Response } from 'express';
import { getConfig } from '../config/env.js';
import { AppError } from '../shared/errors.js';

export type AuthenticatedRole = 'admin' | 'student';

export type RequestAuth = {
  userId: string;
  role: AuthenticatedRole;
  email?: string;
};

type AuthLocals = {
  auth?: RequestAuth;
  optionalAuthResolved?: boolean;
};

export function getRequestAuth(response: Response): RequestAuth {
  const auth = (response.locals as AuthLocals).auth;

  if (!auth) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required.');
  }

  return auth;
}

export function getOptionalRequestAuth(response: Response): RequestAuth | undefined {
  return (response.locals as AuthLocals).auth;
}

function tokensMatch(provided: string, expected: string): boolean {
  const providedBuffer = Buffer.from(provided, 'utf8');
  const expectedBuffer = Buffer.from(expected, 'utf8');

  if (providedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(providedBuffer, expectedBuffer);
}

function resolveInternalAuth(
  request: Parameters<RequestHandler>[0],
  response: Response,
  requireAuth: boolean,
): boolean {
  const expectedToken = getConfig().apiInternalToken;
  const authorization = request.get('authorization');

  if (!expectedToken) {
    if (!authorization && !requireAuth) {
      return false;
    }

    throw new AppError(
      503,
      'AUTH_NOT_CONFIGURED',
      'Internal service authentication is not configured.',
    );
  }

  if (!authorization) {
    if (!requireAuth) {
      return false;
    }

    throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required.');
  }

  if (!authorization.startsWith('Bearer ')) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required.');
  }

  const providedToken = authorization.slice('Bearer '.length).trim();

  if (!providedToken || !tokensMatch(providedToken, expectedToken)) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required.');
  }

  const userId = request.get('x-user-id')?.trim();
  const role = request.get('x-user-role')?.trim();

  if (!userId || userId.length > 128 || (role !== 'admin' && role !== 'student')) {
    throw new AppError(
      401,
      'UNAUTHORIZED',
      'Authenticated user context is missing or invalid.',
    );
  }

  const email = request.get('x-user-email')?.trim();
  const locals = response.locals as AuthLocals;

  locals.auth = {
    userId,
    role,
    ...(email ? { email: email.slice(0, 254) } : {}),
  };
  locals.optionalAuthResolved = true;

  return true;
}

function runInternalAuth(
  request: Parameters<RequestHandler>[0],
  response: Response,
  next: Parameters<RequestHandler>[2],
  requireAuth: boolean,
): void {
  try {
    resolveInternalAuth(request, response, requireAuth);
    next();
  } catch (error) {
    next(error);
  }
}

export const requireInternalAuth: RequestHandler = (request, response, next) => {
  runInternalAuth(request, response, next, true);
};

/**
 * Attributes requests to an authenticated user when an internal bearer token
 * is supplied, while still allowing anonymous public access. An invalid
 * authorization header is rejected instead of being silently downgraded.
 */
export const optionalInternalAuth: RequestHandler = (request, response, next) => {
  runInternalAuth(request, response, next, false);
};

export function requireRole(role: AuthenticatedRole): RequestHandler {
  return (_request, response, next) => {
    const auth = getRequestAuth(response);

    if (auth.role !== role) {
      next(
        new AppError(
          403,
          'FORBIDDEN',
          'You do not have access to this resource.',
        ),
      );
      return;
    }

    next();
  };
}
