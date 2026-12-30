import { Injectable } from '@nestjs/common';
import { TaskStatus } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(userId: string) {
    const [total, todo, inProgress, done] = await Promise.all([
      this.prisma.task.count({ where: { userId } }),
      this.prisma.task.count({ where: { userId, status: TaskStatus.TODO } }),
      this.prisma.task.count({ where: { userId, status: TaskStatus.IN_PROGRESS } }),
      this.prisma.task.count({ where: { userId, status: TaskStatus.DONE } }),
    ]);
    return { total, todo, inProgress, done };
  }
}
