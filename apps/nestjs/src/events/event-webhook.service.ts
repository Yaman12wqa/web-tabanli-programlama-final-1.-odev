import { createHmac } from 'node:crypto';

import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

import { PublicEvent } from './models/event.mapper';

@Injectable()
export class EventWebhookService {
  private readonly logger = new Logger(EventWebhookService.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  async notifyEventCreated(event: PublicEvent): Promise<void> {
    const webhookUrl =
      this.configService.get<string>('GO_WEBHOOK_URL') ??
      `${this.configService.getOrThrow<string>('GO_SERVICE_URL')}/api/v1/webhooks/events`;
    const apiKey = this.configService.getOrThrow<string>('GO_API_KEY');
    const webhookSecret = this.configService.getOrThrow<string>('WEBHOOK_SECRET');
    const payload = {
      event: 'event.created',
      data: {
        id: event.id,
        title: event.title,
        date: event.date.toISOString(),
      },
    };
    const rawBody = JSON.stringify(payload);
    const signature = createHmac('sha256', webhookSecret)
      .update(rawBody)
      .digest('hex');

    try {
      await firstValueFrom(
        this.httpService.post(webhookUrl, rawBody, {
          timeout: 5000,
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key': apiKey,
            'X-Webhook-Signature': `sha256=${signature}`,
          },
        }),
      );
    } catch (error) {
      this.logger.error(
        `Failed to dispatch event.created webhook for event ${event.id}`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }
}
