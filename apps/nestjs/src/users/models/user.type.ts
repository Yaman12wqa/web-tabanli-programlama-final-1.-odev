import { Field, Int, ObjectType } from '@nestjs/graphql';

import { EventType } from '../../events/models/event.type';

@ObjectType('User')
export class UserType {
  @Field(() => Int)
  id!: number;

  @Field()
  email!: string;

  @Field()
  name!: string;

  @Field()
  createdAt!: Date;

  @Field()
  updatedAt!: Date;

  @Field(() => [EventType])
  joinedEvents?: EventType[];
}
