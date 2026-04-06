import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { EventsController } from './events.controller';
import { EventsResolver } from './graphql/events.resolver';
import { EventWebhookService } from './event-webhook.service';
import { EventsService } from './events.service';

@Module({
  imports: [HttpModule, AuthModule],
  controllers: [EventsController],
  providers: [EventsService, EventWebhookService, EventsResolver],
  exports: [EventsService],
})
export class EventsModule {}
