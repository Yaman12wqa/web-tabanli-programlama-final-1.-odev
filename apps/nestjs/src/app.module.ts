import { join } from 'node:path';

import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { Request } from 'express';

import { AuthModule } from './auth/auth.module';
import { createGraphqlLoaders } from './common/graphql/loaders';
import { formatGraphqlError } from './common/problem-details/problem-details.graphql';
import { EventsModule } from './events/events.module';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';
import { PrismaService } from './prisma/prisma.service';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      inject: [PrismaService],
      useFactory: (prismaService: PrismaService) => ({
        autoSchemaFile: join(process.cwd(), 'schema.gql'),
        sortSchema: true,
        context: ({ req }: { req: Request }) => ({
          req,
          loaders: createGraphqlLoaders(prismaService),
        }),
        formatError: formatGraphqlError,
      }),
    }),
    HealthModule,
    UsersModule,
    AuthModule,
    EventsModule,
  ],
})
export class AppModule {}
