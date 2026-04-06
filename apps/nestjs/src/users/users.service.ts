import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config';

import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PublicUser, toPublicUser } from './models/user.mapper';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async createUser(dto: CreateUserDto): Promise<PublicUser> {
    try {
      const passwordHash = await this.hashPassword(dto.password);
      const { firstName, lastName } = this.parseName(dto.name);

      const user = await this.prisma.user.create({
        data: {
          email: dto.email,
          firstName,
          lastName,
          passwordHash,
        },
      });

      return toPublicUser(user);
    } catch (error) {
      this.handlePrismaError(error);
      throw error;
    }
  }

  async findAll(): Promise<PublicUser[]> {
    const users = await this.prisma.user.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });

    return users.map(toPublicUser);
  }

  async findById(id: number): Promise<PublicUser> {
    const user = await this.findUserEntityByIdOrThrow(id);
    return toPublicUser(user);
  }

  async findUserByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: {
        email,
      },
    });
  }

  async updateUser(id: number, dto: UpdateUserDto): Promise<PublicUser> {
    await this.findUserEntityByIdOrThrow(id);

    try {
      const user = await this.prisma.user.update({
        where: {
          id,
        },
        data: {
          ...(dto.email ? { email: dto.email } : {}),
          ...(dto.name ? this.parseName(dto.name) : {}),
          ...(dto.password
            ? { passwordHash: await this.hashPassword(dto.password) }
            : {}),
        },
      });

      return toPublicUser(user);
    } catch (error) {
      this.handlePrismaError(error);
      throw error;
    }
  }

  async removeUser(id: number): Promise<void> {
    await this.findUserEntityByIdOrThrow(id);

    await this.prisma.user.delete({
      where: {
        id,
      },
    });
  }

  async validatePassword(password: string, passwordHash: string): Promise<boolean> {
    return bcrypt.compare(password, passwordHash);
  }

  private async findUserEntityByIdOrThrow(id: number) {
    const user = await this.prisma.user.findUnique({
      where: {
        id,
      },
    });

    if (!user) {
      throw new NotFoundException({
        title: 'User not found',
        detail: `User ${id} does not exist.`,
      });
    }

    return user;
  }

  private async hashPassword(password: string): Promise<string> {
    const rounds = Number(this.configService.get('BCRYPT_SALT_ROUNDS') ?? 10);
    return bcrypt.hash(password, rounds);
  }

  private parseName(name: string): { firstName: string; lastName: string } {
    const normalized = name.trim().replace(/\s+/g, ' ');
    const [firstName, ...rest] = normalized.split(' ');

    return {
      firstName: firstName || normalized,
      lastName: rest.join(' ').trim(),
    };
  }

  private handlePrismaError(error: unknown): never | void {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException({
        title: 'Duplicate email',
        detail: 'A user with this email already exists.',
      });
    }
  }
}
