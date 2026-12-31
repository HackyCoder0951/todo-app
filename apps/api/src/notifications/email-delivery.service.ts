import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import { EmailDeliveryStatus } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const MAX_EMAIL_ATTEMPTS = 8;
const PROCESSING_LEASE_MS = 10 * 60 * 1000;

@Injectable()
export class EmailDeliveryService {
  private readonly logger = new Logger(EmailDeliveryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async deliver(emailDeliveryId: string) {
    const delivery = await this.prisma.emailDelivery.findUnique({ where: { id: emailDeliveryId } });
    if (!delivery) throw new Error(`Email delivery ${emailDeliveryId} not found`);
    if (delivery.status === EmailDeliveryStatus.SENT || delivery.status === EmailDeliveryStatus.FAILED) return;

    const staleBefore = new Date(Date.now() - PROCESSING_LEASE_MS);
    const claim = await this.prisma.emailDelivery.updateMany({
      where: {
        id: emailDeliveryId,
        OR: [
          { status: EmailDeliveryStatus.QUEUED },
          { status: EmailDeliveryStatus.PROCESSING, processingAt: { lt: staleBefore } },
        ],
      },
      data: {
        status: EmailDeliveryStatus.PROCESSING,
        processingAt: new Date(),
        attempts: { increment: 1 },
      },
    });
    if (claim.count === 0) throw new Error(`Email delivery ${emailDeliveryId} is already processing`);

    try {
      const port = Number(this.config.get<string>('SMTP_PORT') ?? '587');
      const transporter = nodemailer.createTransport({
        host: this.config.getOrThrow<string>('SMTP_HOST'),
        port,
        secure: this.config.get<string>('SMTP_SECURE') === 'true',
        auth: this.config.get<string>('SMTP_USER')
          ? {
              user: this.config.getOrThrow<string>('SMTP_USER'),
              pass: this.config.getOrThrow<string>('SMTP_PASSWORD'),
            }
          : undefined,
      });

      await transporter.sendMail({
        from: this.config.getOrThrow<string>('SMTP_FROM'),
        to: delivery.recipientEmail,
        subject: delivery.subject,
        text: delivery.text,
      });

      await this.prisma.emailDelivery.update({
        where: { id: emailDeliveryId },
        data: { status: EmailDeliveryStatus.SENT, sentAt: new Date(), processingAt: null, lastError: null },
      });
    } catch (error) {
      const latest = await this.prisma.emailDelivery.findUnique({ where: { id: emailDeliveryId } });
      const failedPermanently = (latest?.attempts ?? MAX_EMAIL_ATTEMPTS) >= MAX_EMAIL_ATTEMPTS;
      const message = error instanceof Error ? error.message : 'Unknown SMTP error';
      await this.prisma.emailDelivery.update({
        where: { id: emailDeliveryId },
        data: {
          status: failedPermanently ? EmailDeliveryStatus.FAILED : EmailDeliveryStatus.QUEUED,
          processingAt: null,
          lastError: message.slice(0, 1000),
        },
      });
      this.logger.error(`Email delivery ${emailDeliveryId} failed`, message);
      throw error;
    }
  }
}
