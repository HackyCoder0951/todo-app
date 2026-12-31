import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AssignmentStatus, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateAssignmentDto } from './dto/create-assignment.dto';
import { AssignmentDecision, RespondAssignmentDto } from './dto/respond-assignment.dto';
import { ReassignAssignmentDto } from './dto/reassign-assignment.dto';

const assignmentInclude = {
  task: {
    select: {
      id: true,
      title: true,
      description: true,
      status: true,
      priority: true,
      dueDate: true,
    },
  },
  assignedBy: { select: { id: true, name: true, email: true } },
  assignedTo: { select: { id: true, name: true, email: true } },
} satisfies Prisma.TaskAssignmentInclude;

const openStatuses = [AssignmentStatus.PENDING, AssignmentStatus.ACTIVE];

@Injectable()
export class AssignmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async create(assignedById: string, dto: CreateAssignmentDto) {
    const requiresAcceptance = dto.requiresAcceptance ?? false;
    const recipient = await this.prisma.user.findUnique({
      where: { id: dto.assignedToId },
      select: { id: true },
    });
    if (!recipient) throw new NotFoundException('Recipient not found');
    if (assignedById === recipient.id) {
      throw new BadRequestException('A task cannot be assigned to its creator');
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const task = await tx.task.create({
        data: {
          title: dto.title,
          description: dto.description,
          priority: dto.priority,
          dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
          userId: assignedById,
        },
      });

      const assignment = await tx.taskAssignment.create({
        data: {
          taskId: task.id,
          assignedById,
          assignedToId: dto.assignedToId,
          requiresAcceptance,
          status: requiresAcceptance ? AssignmentStatus.PENDING : AssignmentStatus.ACTIVE,
        },
        include: assignmentInclude,
      });
      const emailDeliveryId = await this.notifications.createInTransaction(tx, {
        userId: dto.assignedToId,
        assignmentId: assignment.id,
        kind: 'ASSIGNMENT_RECEIVED',
        title: 'You received a task assignment',
        message: `${assignment.assignedBy.name} assigned you “${task.title}”.`,
      });
      return { assignment, emailDeliveryId };
    });
    await this.notifications.enqueue(created.emailDeliveryId);
    return created.assignment;
  }

  incoming(userId: string) {
    return this.prisma.taskAssignment.findMany({
      where: { assignedToId: userId },
      include: assignmentInclude,
      orderBy: { assignedAt: 'desc' },
    });
  }

  outgoing(userId: string) {
    return this.prisma.taskAssignment.findMany({
      where: { assignedById: userId },
      include: assignmentInclude,
      orderBy: { assignedAt: 'desc' },
    });
  }

  async findOne(userId: string, id: string) {
    const assignment = await this.prisma.taskAssignment.findUnique({
      where: { id },
      include: assignmentInclude,
    });
    if (!assignment) throw new NotFoundException('Assignment not found');
    if (assignment.assignedById !== userId && assignment.assignedToId !== userId) {
      throw new ForbiddenException('You cannot access this assignment');
    }

    return assignment;
  }

  async respond(userId: string, id: string, dto: RespondAssignmentDto) {
    const nextStatus =
      dto.decision === AssignmentDecision.ACCEPT ? AssignmentStatus.ACTIVE : AssignmentStatus.REJECTED;
    const emailDeliveryId = await this.prisma.$transaction(async (tx) => {
      const current = await tx.taskAssignment.findUnique({
        where: { id },
        select: { assignedToId: true, assignedById: true, status: true, task: { select: { title: true } } },
      });
      if (!current) throw new NotFoundException('Assignment not found');
      if (current.assignedToId !== userId) throw new ForbiddenException('Only the recipient can respond');
      if (current.status !== AssignmentStatus.PENDING) {
        throw new ConflictException('This assignment is no longer awaiting your response');
      }

      const result = await tx.taskAssignment.updateMany({
        where: {
          id,
          assignedToId: userId,
          status: AssignmentStatus.PENDING,
          requiresAcceptance: true,
        },
        data: { status: nextStatus, respondedAt: new Date() },
      });
      if (result.count === 0) {
        throw new ConflictException('This assignment is no longer awaiting your response');
      }
      const accepted = dto.decision === AssignmentDecision.ACCEPT;
      return this.notifications.createInTransaction(tx, {
        userId: current.assignedById,
        assignmentId: id,
        kind: accepted ? 'ASSIGNMENT_ACCEPTED' : 'ASSIGNMENT_REJECTED',
        title: accepted ? 'Task assignment accepted' : 'Task assignment rejected',
        message: `${current.task.title} was ${accepted ? 'accepted' : 'rejected'} by the recipient.`,
      });
    });
    await this.notifications.enqueue(emailDeliveryId);
    return this.findOne(userId, id);
  }

  async reassign(userId: string, id: string, dto: ReassignAssignmentDto) {
    const requiresAcceptance = dto.requiresAcceptance ?? false;
    try {
      const reassigned = await this.prisma.$transaction(async (tx) => {
        const current = await tx.taskAssignment.findUnique({
          where: { id },
          select: {
            id: true,
            taskId: true,
            assignedToId: true,
            status: true,
            task: { select: { userId: true, title: true } },
          },
        });
        if (!current) throw new NotFoundException('Assignment not found');
        if (current.task.userId !== userId) {
          throw new ForbiddenException('Only the task creator can reassign it');
        }
        const recipient = await tx.user.findUnique({
          where: { id: dto.assignedToId },
          select: { id: true },
        });
        if (!recipient) throw new NotFoundException('Recipient not found');
        if (recipient.id === userId) {
          throw new BadRequestException('A task cannot be assigned to its creator');
        }
        if (recipient.id === current.assignedToId) {
          throw new BadRequestException('Choose a different recipient when reassigning a task');
        }

        const wasOpen =
          current.status === AssignmentStatus.PENDING || current.status === AssignmentStatus.ACTIVE;
        const isReassignable =
          wasOpen ||
          current.status === AssignmentStatus.REJECTED ||
          current.status === AssignmentStatus.CANCELLED;
        if (!isReassignable) {
          throw new ConflictException('A completed assignment cannot be reassigned');
        }

        const emailDeliveryIds: string[] = [];
        if (wasOpen) {
          const cancelled = await tx.taskAssignment.updateMany({
            where: { id, status: { in: openStatuses } },
            data: { status: AssignmentStatus.CANCELLED, respondedAt: new Date() },
          });
          if (cancelled.count === 0) {
            throw new ConflictException('Only an open assignment can be reassigned');
          }
          emailDeliveryIds.push(await this.notifications.createInTransaction(tx, {
            userId: current.assignedToId,
            assignmentId: id,
            kind: 'ASSIGNMENT_CANCELLED',
            title: 'Task assignment cancelled',
            message: `The assignment for “${current.task.title}” was cancelled by its creator.`,
          }));
        }
        const nextAssignment = await tx.taskAssignment.create({
          data: {
            taskId: current.taskId,
            assignedById: userId,
            assignedToId: dto.assignedToId,
            requiresAcceptance,
            status: requiresAcceptance ? AssignmentStatus.PENDING : AssignmentStatus.ACTIVE,
          },
          include: assignmentInclude,
        });
        const nextEmailId = await this.notifications.createInTransaction(tx, {
          userId: dto.assignedToId,
          assignmentId: nextAssignment.id,
          kind: 'ASSIGNMENT_RECEIVED',
          title: 'You received a task assignment',
          message: `${nextAssignment.assignedBy.name} assigned you “${current.task.title}”.`,
        });
        emailDeliveryIds.push(nextEmailId);
        return { assignment: nextAssignment, emailDeliveryIds };
      });
      await this.notifications.enqueueMany(reassigned.emailDeliveryIds);
      return reassigned.assignment;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('This task already has a pending or active assignment');
      }
      throw error;
    }
  }

  async cancel(userId: string, id: string) {
    await this.prisma.$transaction(async (tx) => {
      const assignment = await tx.taskAssignment.findUnique({
        where: { id },
        select: {
          assignedToId: true,
          task: { select: { userId: true, title: true } },
        },
      });
      if (!assignment) throw new NotFoundException('Assignment not found');
      if (assignment.task.userId !== userId) {
        throw new ForbiddenException('Only the task creator can cancel the assignment');
      }

      const result = await tx.taskAssignment.updateMany({
        where: { id, status: { in: openStatuses } },
        data: { status: AssignmentStatus.CANCELLED, respondedAt: new Date() },
      });
      if (result.count === 0) {
        throw new ConflictException('Only a pending or active assignment can be cancelled');
      }
      return this.notifications.createInTransaction(tx, {
        userId: assignment.assignedToId,
        assignmentId: id,
        kind: 'ASSIGNMENT_CANCELLED',
        title: 'Task assignment cancelled',
        message: `The assignment for “${assignment.task.title}” was cancelled by its creator.`,
      });
    }).then((emailDeliveryId) => this.notifications.enqueue(emailDeliveryId));
    return this.findOne(userId, id);
  }

  async completeActiveAssignment(tx: Prisma.TransactionClient, taskId: string, completedById: string) {
    const assignment = await tx.taskAssignment.findFirst({
      where: { taskId, status: AssignmentStatus.ACTIVE },
      select: {
        id: true,
        assignedById: true,
        assignedToId: true,
        task: { select: { title: true } },
      },
    });
    if (!assignment) return [];

    const completed = await tx.taskAssignment.updateMany({
      where: { id: assignment.id, status: AssignmentStatus.ACTIVE },
      data: { status: AssignmentStatus.COMPLETED, respondedAt: new Date() },
    });
    if (completed.count === 0) return [];

    const recipientId = completedById === assignment.assignedById
      ? assignment.assignedToId
      : assignment.assignedById;
    const emailDeliveryId = await this.notifications.createInTransaction(tx, {
      userId: recipientId,
      assignmentId: assignment.id,
      kind: 'TASK_COMPLETED',
      title: 'Assigned task completed',
      message: `“${assignment.task.title}” has been completed.`,
    });
    return [emailDeliveryId];
  }

  async canRecipientUpdateTask(userId: string, taskId: string) {
    const activeAssignment = await this.prisma.taskAssignment.findFirst({
      where: { taskId, assignedToId: userId, status: AssignmentStatus.ACTIVE },
      select: { id: true },
    });
    return Boolean(activeAssignment);
  }

  enqueueCompletionEmails(emailDeliveryIds: string[]) {
    return this.notifications.enqueueMany(emailDeliveryIds);
  }

}
