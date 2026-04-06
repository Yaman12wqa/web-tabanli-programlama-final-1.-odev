import {
  Args,
  Context,
  Int,
  Mutation,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';

import { GqlAuthGuard } from '../../auth/guards/gql-auth.guard';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { GraphqlLoaders } from '../../common/graphql/loaders';
import { PublicUser } from '../../users/models/user.mapper';
import { UserType } from '../../users/models/user.type';
import { PublicEvent } from '../models/event.mapper';
import { EventType } from '../models/event.type';
import { EventsService } from '../events.service';

@Resolver(() => EventType)
export class EventsResolver {
  constructor(private readonly eventsService: EventsService) {}

  @Query(() => [EventType], { name: 'events' })
  events(): Promise<PublicEvent[]> {
    return this.eventsService.getEventsForGraphql();
  }

  @Query(() => EventType, { name: 'event' })
  event(@Args('id', { type: () => Int }) id: number): Promise<PublicEvent> {
    return this.eventsService.getEventForGraphql(id);
  }

  @Query(() => [EventType], { name: 'myEvents' })
  @UseGuards(GqlAuthGuard)
  myEvents(@CurrentUser() user: AuthenticatedUser): Promise<PublicEvent[]> {
    return this.eventsService.getMyEvents(user.userId);
  }

  @Mutation(() => EventType)
  @UseGuards(GqlAuthGuard)
  joinEvent(
    @Args('eventId', { type: () => Int }) eventId: number,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PublicEvent> {
    return this.eventsService.joinEvent(eventId, user.userId);
  }

  @Mutation(() => EventType)
  @UseGuards(GqlAuthGuard)
  leaveEvent(
    @Args('eventId', { type: () => Int }) eventId: number,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PublicEvent> {
    return this.eventsService.leaveEvent(eventId, user.userId);
  }

  @ResolveField(() => [UserType])
  participants(
    @Parent() event: EventType,
    @Context('loaders') loaders: GraphqlLoaders,
  ): Promise<PublicUser[]> {
    return loaders.participantsByEventId.load(event.id);
  }
}
