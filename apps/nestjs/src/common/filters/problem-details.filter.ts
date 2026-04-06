import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
} from '@nestjs/common';
import { Request, Response } from 'express';

import { buildProblemDetails } from '../problem-details/problem-details.util';

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    if (host.getType() !== 'http') {
      throw exception;
    }

    const response = host.switchToHttp().getResponse<Response>();
    const request = host.switchToHttp().getRequest<Request>();
    const problemDetails = buildProblemDetails(exception, request.originalUrl);

    response
      .status(problemDetails.status)
      .contentType('application/problem+json')
      .json(problemDetails);
  }
}

