import { ApiProperty } from '@nestjs/swagger';
import {
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class CreateEventDto {
  @ApiProperty({ example: 'AI Networking Night' })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiProperty({ example: 'Meet peers, speakers, and alumni interested in AI.' })
  @IsString()
  @IsNotEmpty()
  description!: string;

  @ApiProperty({ example: 'Technology' })
  @IsString()
  @IsNotEmpty()
  category!: string;

  @ApiProperty({ example: 'Istanbul' })
  @IsString()
  @IsNotEmpty()
  city!: string;

  @ApiProperty({ example: '2026-04-10T18:00:00.000Z' })
  @IsDateString()
  date!: string;

  @ApiProperty({ example: 150 })
  @IsInt()
  @Min(1)
  @Max(10000)
  maxParticipants!: number;
}

