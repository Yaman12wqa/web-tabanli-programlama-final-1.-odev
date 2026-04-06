import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { CurrentUser, AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateEventDto } from './dto/create-event.dto';
import { QueryEventsDto } from './dto/query-events.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { EventResponseDto } from './models/event-response.dto';
import { PaginatedEventsResponseDto } from './models/paginated-events-response.dto';
import { EventsService } from './events.service';

@ApiTags('Events')
@Controller(['api/v1/events', 'events'])
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create an event' })
  @ApiCreatedResponse({ type: EventResponseDto })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  create(
    @Body() dto: CreateEventDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<EventResponseDto> {
    return this.eventsService.createEvent(dto, user.userId);
  }

  @Get()
  @ApiOperation({ summary: 'List events with pagination, filtering, and sorting' })
  @ApiOkResponse({ type: PaginatedEventsResponseDto })
  findAll(@Query() query: QueryEventsDto): Promise<PaginatedEventsResponseDto> {
    return this.eventsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an event by id' })
  @ApiOkResponse({ type: EventResponseDto })
  @ApiNotFoundResponse({ description: 'Event not found.' })
  findById(@Param('id', ParseIntPipe) id: number): Promise<EventResponseDto> {
    return this.eventsService.findById(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update an event by id' })
  @ApiOkResponse({ type: EventResponseDto })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiNotFoundResponse({ description: 'Event not found.' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateEventDto,
  ): Promise<EventResponseDto> {
    return this.eventsService.updateEvent(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an event by id' })
  @ApiNoContentResponse({ description: 'Event deleted.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiNotFoundResponse({ description: 'Event not found.' })
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.eventsService.deleteEvent(id);
  }
}
