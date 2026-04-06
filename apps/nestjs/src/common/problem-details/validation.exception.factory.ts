import { UnprocessableEntityException, ValidationError } from '@nestjs/common';

function flattenValidationErrors(
  validationErrors: ValidationError[],
  parentPath?: string,
): Record<string, string[]> {
  return validationErrors.reduce<Record<string, string[]>>((accumulator, error) => {
    const propertyPath = parentPath
      ? `${parentPath}.${error.property}`
      : error.property;

    if (error.constraints) {
      accumulator[propertyPath] = Object.values(error.constraints);
    }

    if (error.children && error.children.length > 0) {
      Object.assign(
        accumulator,
        flattenValidationErrors(error.children, propertyPath),
      );
    }

    return accumulator;
  }, {});
}

export function validationExceptionFactory(
  validationErrors: ValidationError[],
): UnprocessableEntityException {
  return new UnprocessableEntityException({
    type: 'https://campusconnect.dev/problems/validation-error',
    title: 'Validation failed',
    detail: 'Request validation failed.',
    errors: flattenValidationErrors(validationErrors),
  });
}
