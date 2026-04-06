import { Event } from '@prisma/client';

import { EventResponseDto } from './event-response.dto';

type EventWithCount = Pick<
  Event,
  | 'id'
  | 'title'
  | 'description'
  | 'category'
  | 'city'
  | 'date'
  | 'maxParticipants'
  | 'createdById'
  | 'createdAt'
  | 'updatedAt'
> & {
  _count?: {
    participants: number;
  };
};

export type PublicEvent = EventResponseDto;

export function toPublicEvent(event: EventWithCount): PublicEvent {
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    category: event.category,
    city: event.city,
    date: event.date,
    maxParticipants: event.maxParticipants,
    createdById: event.createdById,
    participantCount: event._count?.participants ?? 0,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

