import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, jest } from '@jest/globals';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { AuthService } from '../src/auth/auth.service';
import { TasksService } from '../src/tasks/tasks.service';
import { UsersService } from '../src/users/users.service';
import { DashboardService } from '../src/dashboard/dashboard.service';
import { PreferencesService } from '../src/preferences/preferences.service';
import { AssignmentsService } from '../src/assignments/assignments.service';
import { NotificationsService } from '../src/notifications/notifications.service';
import { AssignmentStatus, TaskPriority } from '../src/generated/prisma/client';
import { AssignmentDecision } from '../src/assignments/dto/respond-assignment.dto';
import { setupOpenApi } from '../src/openapi';

describe('TaskFlow API routes (e2e)', () => {
  let app: INestApplication;
  let token: string;

  beforeAll(async () => {
    process.env.JWT_SECRET = 'e2e-test-secret';

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({ checkConnection: async () => true })
      .overrideProvider(AuthService)
      .useValue({
        register: async () => ({ accessToken: 'registered' }),
        login: async () => ({ accessToken: 'logged-in' }),
      })
      .overrideProvider(TasksService)
      .useValue({
        create: async () => ({ id: 'task-1' }),
        findAll: async () => [],
        findOne: async () => ({ id: 'task-1' }),
        update: async () => ({ id: 'task-1' }),
        remove: async () => ({ count: 1 }),
      })
      .overrideProvider(UsersService)
      .useValue({
        getMe: async () => ({ id: 'user-1', email: 'test@example.com' }),
        search: async () => [],
      })
      .overrideProvider(DashboardService)
      .useValue({ summary: async () => ({ total: 0, todo: 0, inProgress: 0, done: 0 }) })
      .overrideProvider(PreferencesService)
      .useValue({
        get: async () => ({ theme: 'dark', compactTasks: false, defaultPriority: 'LOW' }),
        update: async () => ({ theme: 'light', compactTasks: true, defaultPriority: 'HIGH' }),
      })
      .overrideProvider(AssignmentsService)
      .useValue({
        create: async () => ({ id: 'assignment-1', status: 'ACTIVE' }),
        incoming: async () => [],
        outgoing: async () => [],
        findOne: async () => ({ id: 'assignment-1', status: 'ACTIVE' }),
        respond: async () => ({ id: 'assignment-1', status: 'ACTIVE' }),
        reassign: async () => ({ id: 'assignment-2', status: 'ACTIVE' }),
        cancel: async () => ({ id: 'assignment-1', status: 'CANCELLED' }),
      })
      .overrideProvider(NotificationsService)
      .useValue({
        list: async () => [],
        markRead: async (_userId: string, id: string) => ({ success: true, id }),
        markAllRead: async () => ({ success: true, updated: 0 }),
      })
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }),
    );
    setupOpenApi(app);
    await app.init();
    token = await new JwtService({ secret: process.env.JWT_SECRET }).signAsync({
      sub: 'user-1',
      email: 'test@example.com',
    });
  });

  afterAll(async () => app?.close());

  const authorized = () => ({ Authorization: `Bearer ${token}` });

  it('serves health and public auth endpoints', async () => {
    await request(app.getHttpServer())
      .get('/api/health')
      .expect(200)
      .expect(({ body }) => expect(body.status).toBe('ok'));
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ name: 'Test User', email: 'test@example.com', password: 'password123' })
      .expect(201);
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'password123' })
      .expect(201);
  });

  it('serves OpenAPI JSON with all API routes and JWT security', async () => {
    const response = await request(app.getHttpServer()).get('/api/openapi.json').expect(200);
    expect(response.body.openapi).toMatch(/^3\./);
    expect(response.body.paths['/api/auth/login']).toBeDefined();
    expect(response.body.paths['/api/tasks']).toBeDefined();
    expect(response.body.paths['/api/assignments'].post).toBeDefined();
    expect(response.body.paths['/api/assignments/incoming'].get).toBeDefined();
    expect(response.body.paths['/api/assignments/{id}/respond'].patch).toBeDefined();
    expect(response.body.paths['/api/notifications'].get).toBeDefined();
    expect(response.body.paths['/api/tasks'].get.security).toContainEqual({ 'access-token': [] });
    expect(
      response.body.paths['/api/tasks'].get.responses['200'].content['application/json'].schema
        .items.$ref,
    ).toContain('TaskResponseDto');
    expect(response.body.components.securitySchemes['access-token'].scheme).toBe('bearer');
  });

  it('protects task, user, assignment, dashboard, and preferences endpoints', async () => {
    const taskId = '550e8400-e29b-41d4-a716-446655440000';
    await request(app.getHttpServer()).get('/api/tasks').expect(401);
    await request(app.getHttpServer()).get('/api/tasks').set(authorized()).expect(200);
    await request(app.getHttpServer())
      .post('/api/tasks')
      .set(authorized())
      .send({ title: 'Task' })
      .expect(201);
    await request(app.getHttpServer()).get(`/api/tasks/${taskId}`).set(authorized()).expect(200);
    await request(app.getHttpServer())
      .patch(`/api/tasks/${taskId}`)
      .set(authorized())
      .send({ title: 'Updated' })
      .expect(200);
    await request(app.getHttpServer()).delete(`/api/tasks/${taskId}`).set(authorized()).expect(200);
    await request(app.getHttpServer()).get('/api/users/me').set(authorized()).expect(200);
    await request(app.getHttpServer()).get('/api/users/search?q=ada').set(authorized()).expect(200);
    await request(app.getHttpServer()).get('/api/dashboard/summary').set(authorized()).expect(200);
    await request(app.getHttpServer())
      .get('/api/users/me/preferences')
      .set(authorized())
      .expect(200);
    await request(app.getHttpServer())
      .patch('/api/users/me/preferences')
      .set(authorized())
      .send({ theme: 'light', compactTasks: true, defaultPriority: 'HIGH' })
      .expect(200);
    await request(app.getHttpServer()).get('/api/users/search?q=ada').expect(401);
    await request(app.getHttpServer()).get('/api/assignments/incoming').expect(401);
    await request(app.getHttpServer()).get('/api/assignments/outgoing').expect(401);
    await request(app.getHttpServer()).get('/api/notifications').expect(401);
    await request(app.getHttpServer()).get('/api/assignments/incoming').set(authorized()).expect(200);
    await request(app.getHttpServer()).get('/api/assignments/outgoing').set(authorized()).expect(200);
    await request(app.getHttpServer())
      .post('/api/assignments')
      .set(authorized())
      .send({
        title: 'Review report',
        priority: 'HIGH',
        assignedToId: '550e8400-e29b-41d4-a716-446655440001',
        requiresAcceptance: true,
      })
      .expect(201);
    await request(app.getHttpServer())
      .patch('/api/assignments/550e8400-e29b-41d4-a716-446655440002/respond')
      .set(authorized())
      .send({ decision: 'ACCEPT' })
      .expect(200);
    await request(app.getHttpServer())
      .patch('/api/assignments/550e8400-e29b-41d4-a716-446655440002/reassign')
      .set(authorized())
      .send({ assignedToId: '550e8400-e29b-41d4-a716-446655440001', requiresAcceptance: false })
      .expect(200);
    await request(app.getHttpServer())
      .patch('/api/assignments/550e8400-e29b-41d4-a716-446655440002/cancel')
      .set(authorized())
      .expect(200);
    await request(app.getHttpServer()).get('/api/notifications').set(authorized()).expect(200);
    await request(app.getHttpServer())
      .patch('/api/notifications/550e8400-e29b-41d4-a716-446655440002/read')
      .set(authorized())
      .expect(200);
    await request(app.getHttpServer())
      .patch('/api/notifications/read-all')
      .set(authorized())
      .expect(200);
  });

  it('validates assignment request bodies and user search queries', async () => {
    await request(app.getHttpServer())
      .post('/api/assignments')
      .set(authorized())
      .send({ title: '', assignedToId: 'invalid', requiresAcceptance: 'yes' })
      .expect(400);
    await request(app.getHttpServer())
      .get('/api/users/search?q=a')
      .set(authorized())
      .expect(400);
  });

  it('creates the task, assignment history, and notification inside one transaction', async () => {
    const taskCreate = jest.fn((input: unknown) => {
      void input;
      return Promise.resolve({ id: 'task-2', title: 'Review a report' });
    });
    const assignmentCreate = jest.fn((input: unknown) => {
      void input;
      return Promise.resolve({ id: 'assignment-2', assignedBy: { name: 'Ada' } });
    });
    const transaction = {
      task: { create: taskCreate },
      taskAssignment: { create: assignmentCreate },
    };
    const prisma = {
      user: { findUnique: jest.fn(() => Promise.resolve({ id: 'recipient-1' })) },
      $transaction: jest.fn((callback: (tx: typeof transaction) => unknown) => callback(transaction)),
    };
    const notifications = {
      createInTransaction: jest.fn(() => Promise.resolve('delivery-2')),
      enqueue: jest.fn((id: string) => {
        void id;
        return Promise.resolve();
      }),
    };
    const service = new AssignmentsService(
      prisma as unknown as PrismaService,
      notifications as unknown as NotificationsService,
    );

    const result = await service.create('creator-1', {
      title: 'Review a report',
      priority: TaskPriority.HIGH,
      assignedToId: 'recipient-1',
      requiresAcceptance: true,
    });

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(taskCreate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ userId: 'creator-1', title: 'Review a report' }),
    }));
    expect(assignmentCreate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ status: AssignmentStatus.PENDING, assignedToId: 'recipient-1' }),
    }));
    expect(notifications.createInTransaction).toHaveBeenCalledTimes(1);
    expect(notifications.enqueue).toHaveBeenCalledWith('delivery-2');
    expect(result.id).toBe('assignment-2');
  });

  it('does not let another user respond to an incoming assignment', async () => {
    const prisma = {
      $transaction: jest.fn((callback: (tx: unknown) => unknown) =>
        callback({
          taskAssignment: {
            findUnique: jest.fn(() => Promise.resolve({
              assignedToId: 'recipient-1',
              assignedById: 'creator-1',
              status: AssignmentStatus.PENDING,
              task: { title: 'Review a report' },
            })),
          },
        }),
      ),
    };
    const notifications = { createInTransaction: jest.fn() };
    const service = new AssignmentsService(
      prisma as unknown as PrismaService,
      notifications as unknown as NotificationsService,
    );

    await expect(
      service.respond('intruder-1', 'assignment-2', { decision: AssignmentDecision.ACCEPT }),
    ).rejects.toThrow('Only the recipient can respond');
    expect(notifications.createInTransaction).not.toHaveBeenCalled();
  });

  it('keeps reassignment history by cancelling the old row and creating a new row', async () => {
    const updateMany = jest.fn((input: unknown) => {
      void input;
      return Promise.resolve({ count: 1 });
    });
    const create = jest.fn((input: unknown) => {
      void input;
      return Promise.resolve({
        id: 'assignment-3',
        status: AssignmentStatus.ACTIVE,
        assignedBy: { name: 'Ada' },
      });
    });
    const transaction = {
      taskAssignment: {
        findUnique: jest.fn(() => Promise.resolve({
          id: 'assignment-2',
          taskId: 'task-2',
          assignedToId: 'recipient-1',
          status: AssignmentStatus.ACTIVE,
          task: { userId: 'creator-1', title: 'Review a report' },
        })),
        updateMany,
        create,
      },
      user: { findUnique: jest.fn(() => Promise.resolve({ id: 'recipient-2' })) },
    };
    const prisma = {
      $transaction: jest.fn((callback: (tx: typeof transaction) => unknown) => callback(transaction)),
    };
    const notifications = {
      createInTransaction: jest.fn((tx: unknown, content: unknown) => {
        void tx;
        void content;
        return Promise.resolve('delivery-id');
      }),
      enqueueMany: jest.fn((ids: string[]) => {
        void ids;
        return Promise.resolve();
      }),
    };
    const service = new AssignmentsService(
      prisma as unknown as PrismaService,
      notifications as unknown as NotificationsService,
    );

    const result = await service.reassign('creator-1', 'assignment-2', {
      assignedToId: 'recipient-2',
    });

    expect(updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'assignment-2', status: { in: [AssignmentStatus.PENDING, AssignmentStatus.ACTIVE] } },
      data: expect.objectContaining({ status: AssignmentStatus.CANCELLED }),
    }));
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        taskId: 'task-2',
        assignedById: 'creator-1',
        assignedToId: 'recipient-2',
        status: AssignmentStatus.ACTIVE,
      }),
    }));
    expect(notifications.createInTransaction).toHaveBeenCalledTimes(2);
    expect(result.id).toBe('assignment-3');
  });

  it('does not let an assignee delete the creator-owned task', async () => {
    const deleteTask = jest.fn(() => Promise.resolve({ id: 'task-2' }));
    const prisma = {
      task: {
        findFirst: jest.fn(() => Promise.resolve({ id: 'task-2', userId: 'creator-1' })),
        delete: deleteTask,
      },
    };
    const service = new TasksService(
      prisma as unknown as PrismaService,
      {} as AssignmentsService,
    );

    await expect(service.remove('recipient-1', 'task-2')).rejects.toThrow(
      'Only the task creator can delete this task',
    );
    expect(deleteTask).not.toHaveBeenCalled();
  });
});
