import { Injectable, NotFoundException } from '@nestjs/common';
import { send } from '@vercel/queue';
import { NotificationKind, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface NotificationContent {
  userId: string;
  assignmentId: string;
  kind: NotificationKind;
  title: string;
  message: string;
}

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async createInTransaction(tx: Prisma.TransactionClient, content: NotificationContent) {
    const user = await tx.user.findUnique({
      where: { id: content.userId },
      select: { email: true },
    });
    if (!user) throw new NotFoundException('Notification recipient not found');

    const notification = await tx.notification.create({
      data: {
        userId: content.userId,
        assignmentId: content.assignmentId,
        kind: content.kind,
        title: content.title,
        message: content.message,
        email: {
          create: {
            recipientEmail: user.email,
            subject: `TaskFlow: ${content.title}`,
            text: content.message,
          },
        },
      },
      select: { email: { select: { id: true } } },
    });

    return notification.email!.id;
  }

  async enqueue(emailDeliveryId: string) {
    try {
      await send(
        'taskflow-email',
        { emailDeliveryId },
        { idempotencyKey: emailDeliveryId, retentionSeconds: 604800 },
      );
    } catch (error) {
      console.error(`Could not enqueue email delivery ${emailDeliveryId}`, error);
    }
  }

  async enqueueMany(emailDeliveryIds: string[]) {
    await Promise.all(emailDeliveryIds.map((id) => this.enqueue(id)));
  }

  list(userId: string) {
    return this.prisma.emailDelivery
      .findMany({
        where: { status: 'QUEUED', notification: { userId } },
        select: { id: true },
        orderBy: { createdAt: 'asc' },
        take: 50,
      })
      .then((deliveries) => this.enqueueMany(deliveries.map((delivery) => delivery.id)))
      .then(() => this.prisma.notification.findMany({
      where: { userId },
      select: {
        id: true,
        kind: true,
        title: true,
        message: true,
        readAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
      }));
  }

  async markRead(userId: string, id: string) {
    const result = await this.prisma.notification.updateMany({
      where: { id, userId, readAt: null },
      data: { readAt: new Date() },
    });
    if (result.count === 0) {
      const exists = await this.prisma.notification.findFirst({ where: { id, userId }, select: { id: true } });
      if (!exists) throw new NotFoundException('Notification not found');
    }
    return { success: true, id };
  }

  async markAllRead(userId: string) {
    const result = await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
    return { success: true, updated: result.count };
  }
}
