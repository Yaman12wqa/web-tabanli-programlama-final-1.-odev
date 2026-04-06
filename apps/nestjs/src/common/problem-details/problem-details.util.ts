import { HttpException, HttpStatus } from '@nestjs/common';

import { ProblemDetails } from './problem-details.types';

type ExceptionResponse =
  | string
  | {
      type?: string;
      title?: string;
      detail?: string;
      message?: string | string[];
      errors?: Record<string, string[]>;
      error?: string;
      statusCode?: number;
    };

const DEFAULT_TYPE = 'about:blank';

export function buildProblemDetails(
  exception: unknown,
  instance: string,
): ProblemDetails {
  let status = HttpStatus.INTERNAL_SERVER_ERROR;
  let type = DEFAULT_TYPE;
  let title = 'Internal Server Error';
  let detail = 'An unexpected error occurred.';
  let errors: Record<string, string[]> | undefined;

  if (exception instanceof HttpException) {
    status = exception.getStatus();

    const response = exception.getResponse() as ExceptionResponse;

    if (typeof response === 'string') {
      detail = response;
      title = exception.name;
    } else if (response) {
      type = response.type ?? DEFAULT_TYPE;
      title =
        response.title ??
        response.error ??
        exception.name.replace(/Exception$/, '') ??
        title;

      if (typeof response.detail === 'string') {
        detail = response.detail;
      } else if (typeof response.message === 'string') {
        detail = response.message;
      } else if (Array.isArray(response.message) && response.message.length > 0) {
        detail = 'Request validation failed.';
        errors = {
          general: response.message.map((message) => String(message)),
        };
      } else if (exception.message) {
        detail = exception.message;
      }

      if (response.errors) {
        errors = response.errors;
      }
    }
  } else if (exception instanceof Error) {
    detail = exception.message;
  }

  return {
    type,
    title,
    status,
    detail,
    instance,
    ...(errors ? { errors } : {}),
  };
}

