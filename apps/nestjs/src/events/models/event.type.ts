import { Field, Int, ObjectType } from '@nestjs/graphql';

import { UserType } from '../../users/models/user.type';

@ObjectType('Event')
export class EventType {
  @Field(() => Int)
  id!: number;

  @Field()
  title!: string;

  @Field()
  description!: string;

  @Field()
  category!: string;

  @Field()
  city!: string;

  @Field()
  date!: Date;

  @Field(() => Int)
  maxParticipants!: number;

  @Field(() => Int)
  createdById!: number;

  @Field(() => Int)
  participantCount!: number;

  @Field()
  createdAt!: Date;

  @Field()
  updatedAt!: Date;

  @Field(() => [UserType])
  participants?: UserType[];
}
