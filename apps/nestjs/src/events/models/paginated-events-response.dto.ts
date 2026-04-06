import { ApiProperty } from '@nestjs/swagger';

import { EventResponseDto } from './event-response.dto';
import { PaginationMetaDto } from './pagination-meta.dto';

export class PaginatedEventsResponseDto {
  @ApiProperty({ type: EventResponseDto, isArray: true })
  items!: EventResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;
}

