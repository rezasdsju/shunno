import type { RequestHandler } from 'express';
import { randomUUID } from 'node:crypto';

const HEADER_NAME = 'x-request-id';
const MAX_REQUEST_ID_LENGTH = 128;

function isAcceptableRequestId(value: string): boolean {
  return (
    value.length > 0 &&
    value.length <= MAX_REQUEST_ID_LENGTH &&
    /^[A-Za-z0-9._:-]+$/.test(value)
  );
}

export const requestContext: RequestHandler = (request, response, next) => {
  const incoming = request.get(HEADER_NAME)?.trim();
  const requestId =
    incoming && isAcceptableRequestId(incoming) ? incoming : randomUUID();

  response.locals.requestId = requestId;
  response.setHeader(HEADER_NAME, requestId);
  next();
};
