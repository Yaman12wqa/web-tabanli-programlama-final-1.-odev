import { Context, Parent, ResolveField, Resolver } from '@nestjs/graphql';

import { GraphqlLoaders } from '../../common/graphql/loaders';
import { PublicEvent } from '../../events/models/event.mapper';
import { EventType } from '../../events/models/event.type';
import { UserType } from '../models/user.type';

@Resolver(() => UserType)
export class UserResolver {
  @ResolveField(() => [EventType])
  async joinedEvents(
    @Parent() user: UserType,
    @Context('loaders') loaders: GraphqlLoaders,
  ): Promise<PublicEvent[]> {
    return loaders.joinedEventsByUserId.load(user.id);
  }
}
