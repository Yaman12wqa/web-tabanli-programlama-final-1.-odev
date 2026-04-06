import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';

export interface AuthenticatedUser {
  userId: number;
  email: string;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedUser | undefined => {
    if (context.getType<string>() === 'http') {
      return context.switchToHttp().getRequest().user as AuthenticatedUser;
    }

    const graphqlContext = GqlExecutionContext.create(context);
    return graphqlContext.getContext().req.user as AuthenticatedUser | undefined;
  },
);

