import { HttpStatus } from '@nestjs/common';
import { GraphQLFormattedError } from 'graphql';

import { buildProblemDetails } from './problem-details.util';

export function formatGraphqlError(
  formattedError: GraphQLFormattedError,
  error: unknown,
): GraphQLFormattedError {
  const originalError =
    typeof error === 'object' && error !== null && 'originalError' in error
      ? (error as { originalError?: unknown }).originalError ?? error
      : error;
  const problemDetails = buildProblemDetails(originalError, '/graphql');

  return {
    message: problemDetails.detail,
    path: formattedError.path,
    locations: formattedError.locations,
    extensions: {
      ...formattedError.extensions,
      code:
        formattedError.extensions?.code ??
        HttpStatus[problemDetails.status] ??
        'INTERNAL_SERVER_ERROR',
      problemDetails,
    },
  };
}
