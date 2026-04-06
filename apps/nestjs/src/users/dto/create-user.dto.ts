import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ example: 'student@campusconnect.dev' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Yman Alsheabe' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: 'StrongPassword123!' })
  @IsString()
  @MinLength(8)
  password!: string;
}
