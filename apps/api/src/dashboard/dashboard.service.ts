import { Injectable } from '@nestjs/common';
import { AssignmentStatus, TaskStatus } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(userId: string) {
    const visibleToUser = {
      OR: [
        { userId },
        {
          assignments: {
            some: {
              assignedToId: userId,
              status: { in: [AssignmentStatus.ACTIVE, AssignmentStatus.COMPLETED] },
            },
          },
        },
      ],
    };
    const [total, todo, inProgress, done] = await Promise.all([
      this.prisma.task.count({ where: visibleToUser }),
      this.prisma.task.count({ where: { AND: [visibleToUser, { status: TaskStatus.TODO }] } }),
      this.prisma.task.count({ where: { AND: [visibleToUser, { status: TaskStatus.IN_PROGRESS }] } }),
      this.prisma.task.count({ where: { AND: [visibleToUser, { status: TaskStatus.DONE }] } }),
    ]);
    return { total, todo, inProgress, done };
  }
}
