export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function validationError(details: unknown): AppError {
  return new AppError(
    400,
    'VALIDATION_ERROR',
    'Please review the submitted information.',
    details,
  );
}

export function notFoundError(message = 'The requested resource was not found.') {
  return new AppError(404, 'NOT_FOUND', message);
}
