import { Module } from '@nestjs/common';

import { UsersController } from './users.controller';
import { UserResolver } from './graphql/user.resolver';
import { UsersService } from './users.service';

@Module({
  controllers: [UsersController],
  providers: [UsersService, UserResolver],
  exports: [UsersService],
})
export class UsersModule {}

