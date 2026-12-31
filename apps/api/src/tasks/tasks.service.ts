import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AssignmentStatus, TaskStatus } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AssignmentsService } from '../assignments/assignments.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly assignments: AssignmentsService,
  ) {}

  create(userId: string, dto: CreateTaskDto) {
    return this.prisma.task.create({
      data: { ...dto, dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined, userId },
    });
  }

  findAll(userId: string) {
    return this.prisma.task
      .findMany({
        where: {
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
        },
        orderBy: { createdAt: 'desc' },
      })
      .then((tasks) => tasks.map((task) => ({ ...task, isAssignedToMe: task.userId !== userId })));
  }

  async findOne(userId: string, id: string) {
    const task = await this.prisma.task.findFirst({
      where: {
        id,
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
      },
    });
    if (!task) throw new NotFoundException('Task not found');
    return { ...task, isAssignedToMe: task.userId !== userId };
  }

  async update(userId: string, id: string, dto: UpdateTaskDto) {
    const task = await this.prisma.task.findUnique({ where: { id }, select: { userId: true } });
    if (!task) throw new NotFoundException('Task not found');

    const isCreator = task.userId === userId;
    const isActiveAssignee = !isCreator && (await this.assignments.canRecipientUpdateTask(userId, id));
    if (!isCreator && !isActiveAssignee) throw new NotFoundException('Task not found');
    if (isActiveAssignee && Object.keys(dto).some((key) => key !== 'status')) {
      throw new ForbiddenException('Assignees can update task progress but cannot edit task details');
    }

    let emailDeliveryIds: string[] = [];
    await this.prisma.$transaction(async (tx) => {
      const result = await tx.task.updateMany({
        where: isCreator
          ? { id, userId }
          : { id, assignments: { some: { assignedToId: userId, status: AssignmentStatus.ACTIVE } } },
        data: {
          ...dto,
          dueDate: dto.dueDate ? new Date(dto.dueDate) : dto.dueDate,
        },
      });
      if (result.count === 0) throw new NotFoundException('Task not found');

      if (dto.status === TaskStatus.DONE) {
        emailDeliveryIds = await this.assignments.completeActiveAssignment(tx, id, userId);
      }
    });
    await this.assignments.enqueueCompletionEmails(emailDeliveryIds);

    return this.findOne(userId, id);
  }

  async remove(userId: string, id: string) {
    const task = await this.findOne(userId, id);
    if (task.userId !== userId) {
      throw new ForbiddenException('Only the task creator can delete this task');
    }
    await this.prisma.task.delete({ where: { id } });
    return { success: true, id };
  }
}
