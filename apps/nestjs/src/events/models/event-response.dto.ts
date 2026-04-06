import { ApiProperty } from '@nestjs/swagger';

export class EventResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  description!: string;

  @ApiProperty()
  category!: string;

  @ApiProperty()
  city!: string;

  @ApiProperty()
  date!: Date;

  @ApiProperty()
  maxParticipants!: number;

  @ApiProperty()
  createdById!: number;

  @ApiProperty()
  participantCount!: number;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

