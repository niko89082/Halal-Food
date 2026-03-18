import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';

export class WardenError extends Error {
  public statusCode: number;
  public code: string;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.name = 'WardenError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function unauthorized(message = 'Unauthorized'): WardenError {
  return new WardenError(message, 401, 'UNAUTHORIZED');
}

export function forbidden(message = 'Forbidden'): WardenError {
  return new WardenError(message, 403, 'FORBIDDEN');
}

export function notFound(message = 'Not found'): WardenError {
  return new WardenError(message, 404, 'NOT_FOUND');
}

export function badRequest(message = 'Bad request'): WardenError {
  return new WardenError(message, 400, 'BAD_REQUEST');
}

export function conflict(message = 'Conflict'): WardenError {
  return new WardenError(message, 409, 'CONFLICT');
}

export function errorHandler(
  error: FastifyError | WardenError,
  _request: FastifyRequest,
  reply: FastifyReply,
): void {
  if (error instanceof WardenError) {
    reply.status(error.statusCode).send({
      error: {
        code: error.code,
        message: error.message,
      },
    });
    return;
  }

  if (error.validation) {
    reply.status(400).send({
      error: {
        code: 'VALIDATION_ERROR',
        message: error.message,
      },
    });
    return;
  }

  const statusCode = error.statusCode ?? 500;
  reply.status(statusCode).send({
    error: {
      code: 'INTERNAL_ERROR',
      message: statusCode === 500 ? 'Internal server error' : error.message,
    },
  });
}
