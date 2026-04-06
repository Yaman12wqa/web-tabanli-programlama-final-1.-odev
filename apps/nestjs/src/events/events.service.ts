import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { CreateEventDto } from './dto/create-event.dto';
import { QueryEventsDto } from './dto/query-events.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { EventWebhookService } from './event-webhook.service';
import { PaginatedEventsResponseDto } from './models/paginated-events-response.dto';
import { PublicEvent, toPublicEvent } from './models/event.mapper';

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventWebhookService: EventWebhookService,
  ) {}

  async createEvent(dto: CreateEventDto, userId: number): Promise<PublicEvent> {
    const event = await this.prisma.event.create({
      data: {
        title: dto.title,
        description: dto.description,
        category: dto.category,
        city: dto.city,
        date: new Date(dto.date),
        maxParticipants: dto.maxParticipants,
        createdById: userId,
      },
      include: {
        _count: {
          select: {
            participants: true,
          },
        },
      },
    });

    const publicEvent = toPublicEvent(event);
    await this.eventWebhookService.notifyEventCreated(publicEvent);

    return publicEvent;
  }

  async findAll(query: QueryEventsDto): Promise<PaginatedEventsResponseDto> {
    const where = this.buildWhereInput(query);
    const skip = (query.page - 1) * query.limit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.event.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: {
          date: query.order,
        },
        include: {
          _count: {
            select: {
              participants: true,
            },
          },
        },
      }),
      this.prisma.event.count({ where }),
    ]);

    return {
      items: items.map(toPublicEvent),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async findById(id: number): Promise<PublicEvent> {
    const event = await this.findEventEntityByIdOrThrow(id);
    return toPublicEvent(event);
  }

  async updateEvent(id: number, dto: UpdateEventDto): Promise<PublicEvent> {
    const existingEvent = await this.findEventEntityByIdOrThrow(id);

    if (
      typeof dto.maxParticipants === 'number' &&
      dto.maxParticipants < existingEvent._count.participants
    ) {
      throw new ConflictException({
        title: 'Invalid capacity',
        detail:
          'maxParticipants cannot be lower than the current participant count.',
      });
    }

    const event = await this.prisma.event.update({
      where: {
        id,
      },
      data: {
        ...(dto.title ? { title: dto.title } : {}),
        ...(dto.description ? { description: dto.description } : {}),
        ...(dto.category ? { category: dto.category } : {}),
        ...(dto.city ? { city: dto.city } : {}),
        ...(dto.date ? { date: new Date(dto.date) } : {}),
        ...(typeof dto.maxParticipants === 'number'
          ? { maxParticipants: dto.maxParticipants }
          : {}),
      },
      include: {
        _count: {
          select: {
            participants: true,
          },
        },
      },
    });

    return toPublicEvent(event);
  }

  async deleteEvent(id: number): Promise<void> {
    await this.findEventEntityByIdOrThrow(id);

    await this.prisma.event.delete({
      where: {
        id,
      },
    });
  }

  async getEventsForGraphql(): Promise<PublicEvent[]> {
    const events = await this.prisma.event.findMany({
      orderBy: {
        date: 'asc',
      },
      include: {
        _count: {
          select: {
            participants: true,
          },
        },
      },
    });

    return events.map(toPublicEvent);
  }

  async getEventForGraphql(id: number): Promise<PublicEvent> {
    return this.findById(id);
  }

  async getMyEvents(userId: number): Promise<PublicEvent[]> {
    const events = await this.prisma.event.findMany({
      where: {
        participants: {
          some: {
            userId,
          },
        },
      },
      orderBy: {
        date: 'asc',
      },
      include: {
        _count: {
          select: {
            participants: true,
          },
        },
      },
    });

    return events.map(toPublicEvent);
  }

  async joinEvent(eventId: number, userId: number): Promise<PublicEvent> {
    return this.prisma.$transaction(async (transaction) => {
      const lockedEvents = await transaction.$queryRaw<
        Array<{ id: number; maxParticipants: number }>
      >(Prisma.sql`
        SELECT id, max_participants AS "maxParticipants"
        FROM events
        WHERE id = ${eventId}
        FOR UPDATE
      `);

      const lockedEvent = lockedEvents[0];

      if (!lockedEvent) {
        throw new NotFoundException({
          title: 'Event not found',
          detail: `Event ${eventId} does not exist.`,
        });
      }

      const user = await transaction.user.findUnique({
        where: {
          id: userId,
        },
        select: {
          id: true,
        },
      });

      if (!user) {
        throw new NotFoundException({
          title: 'User not found',
          detail: `User ${userId} does not exist.`,
        });
      }

      const existingParticipant = await transaction.eventParticipant.findUnique({
        where: {
          eventId_userId: {
            eventId,
            userId,
          },
        },
      });

      if (existingParticipant) {
        throw new ConflictException({
          title: 'Already joined',
          detail: 'The current user has already joined this event.',
        });
      }

      // Locking the event row ensures two concurrent joins cannot overbook capacity.
      const participantCount = await transaction.eventParticipant.count({
        where: {
          eventId,
        },
      });

      if (participantCount >= lockedEvent.maxParticipants) {
        throw new ConflictException({
          title: 'Event is full',
          detail: 'The event has reached its maximum participant capacity.',
        });
      }

      await transaction.eventParticipant.create({
        data: {
          eventId,
          userId,
        },
      });

      const updatedEvent = await transaction.event.findUnique({
        where: {
          id: eventId,
        },
        include: {
          _count: {
            select: {
              participants: true,
            },
          },
        },
      });

      if (!updatedEvent) {
        throw new NotFoundException({
          title: 'Event not found',
          detail: `Event ${eventId} does not exist.`,
        });
      }

      return toPublicEvent(updatedEvent);
    });
  }

  async leaveEvent(eventId: number, userId: number): Promise<PublicEvent> {
    return this.prisma.$transaction(async (transaction) => {
      await this.ensureEventExists(transaction, eventId);

      const deleted = await transaction.eventParticipant.deleteMany({
        where: {
          eventId,
          userId,
        },
      });

      if (deleted.count === 0) {
        throw new ConflictException({
          title: 'Not joined',
          detail: 'The current user is not a participant of this event.',
        });
      }

      const event = await transaction.event.findUnique({
        where: {
          id: eventId,
        },
        include: {
          _count: {
            select: {
              participants: true,
            },
          },
        },
      });

      if (!event) {
        throw new NotFoundException({
          title: 'Event not found',
          detail: `Event ${eventId} does not exist.`,
        });
      }

      return toPublicEvent(event);
    });
  }

  private async findEventEntityByIdOrThrow(id: number) {
    const event = await this.prisma.event.findUnique({
      where: {
        id,
      },
      include: {
        _count: {
          select: {
            participants: true,
          },
        },
      },
    });

    if (!event) {
      throw new NotFoundException({
        title: 'Event not found',
        detail: `Event ${id} does not exist.`,
      });
    }

    return event;
  }

  private async ensureEventExists(
    transaction: Prisma.TransactionClient,
    eventId: number,
  ): Promise<void> {
    const event = await transaction.event.findUnique({
      where: {
        id: eventId,
      },
      select: {
        id: true,
      },
    });

    if (!event) {
      throw new NotFoundException({
        title: 'Event not found',
        detail: `Event ${eventId} does not exist.`,
      });
    }
  }

  private buildWhereInput(query: QueryEventsDto): Prisma.EventWhereInput {
    return {
      ...(query.category ? { category: query.category } : {}),
      ...(query.city ? { city: query.city } : {}),
    };
  }
}
