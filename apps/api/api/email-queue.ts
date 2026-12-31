import { QueueClient } from '@vercel/queue';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { EmailDeliveryService } from '../src/notifications/email-delivery.service';

interface EmailDeliveryMessage {
  emailDeliveryId: string;
}

const queue = new QueueClient();

export default queue.handleNodeCallback(async (message: EmailDeliveryMessage) => {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
  try {
    await app.get(EmailDeliveryService).deliver(message.emailDeliveryId);
  } finally {
    await app.close();
  }
});
