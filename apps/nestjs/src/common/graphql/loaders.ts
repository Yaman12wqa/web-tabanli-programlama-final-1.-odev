import DataLoader from 'dataloader';

import { PrismaService } from '../../prisma/prisma.service';
import { toPublicEvent, PublicEvent } from '../../events/models/event.mapper';
import { toPublicUser, PublicUser } from '../../users/models/user.mapper';

export interface GraphqlLoaders {
  participantsByEventId: DataLoader<number, PublicUser[]>;
  joinedEventsByUserId: DataLoader<number, PublicEvent[]>;
}

export function createGraphqlLoaders(prisma: PrismaService): GraphqlLoaders {
  return {
    participantsByEventId: new DataLoader<number, PublicUser[]>(
      async (eventIds) => {
        const participations = await prisma.eventParticipant.findMany({
          where: {
            eventId: {
              in: [...eventIds],
            },
          },
          include: {
            user: true,
          },
          orderBy: {
            joinedAt: 'asc',
          },
        });

        const groupedParticipants = new Map<number, PublicUser[]>();

        for (const participation of participations) {
          const users = groupedParticipants.get(participation.eventId) ?? [];
          users.push(toPublicUser(participation.user));
          groupedParticipants.set(participation.eventId, users);
        }

        return eventIds.map((eventId) => groupedParticipants.get(eventId) ?? []);
      },
    ),
    joinedEventsByUserId: new DataLoader<number, PublicEvent[]>(
      async (userIds) => {
        const participations = await prisma.eventParticipant.findMany({
          where: {
            userId: {
              in: [...userIds],
            },
          },
          include: {
            event: {
              include: {
                _count: {
                  select: {
                    participants: true,
                  },
                },
              },
            },
          },
          orderBy: {
            joinedAt: 'desc',
          },
        });

        const groupedEvents = new Map<number, PublicEvent[]>();

        for (const participation of participations) {
          const events = groupedEvents.get(participation.userId) ?? [];
          events.push(toPublicEvent(participation.event));
          groupedEvents.set(participation.userId, events);
        }

        return userIds.map((userId) => groupedEvents.get(userId) ?? []);
      },
    ),
  };
}

