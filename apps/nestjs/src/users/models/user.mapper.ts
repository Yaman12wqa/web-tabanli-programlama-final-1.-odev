import { User } from '@prisma/client';

import { UserResponseDto } from './user-response.dto';

export type PublicUser = UserResponseDto;

export function toPublicUser(user: Pick<User, 'id' | 'email' | 'firstName' | 'lastName' | 'createdAt' | 'updatedAt'>): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: [user.firstName, user.lastName].filter(Boolean).join(' ').trim(),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
