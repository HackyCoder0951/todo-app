import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { AuthService } from '../src/auth/auth.service';
import { TasksService } from '../src/tasks/tasks.service';
import { UsersService } from '../src/users/users.service';
import { DashboardService } from '../src/dashboard/dashboard.service';
import { PreferencesService } from '../src/preferences/preferences.service';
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
      .useValue({ getMe: async () => ({ id: 'user-1', email: 'test@example.com' }) })
      .overrideProvider(DashboardService)
      .useValue({ summary: async () => ({ total: 0, todo: 0, inProgress: 0, done: 0 }) })
      .overrideProvider(PreferencesService)
      .useValue({
        get: async () => ({ theme: 'dark', compactTasks: false, defaultPriority: 'LOW' }),
        update: async () => ({ theme: 'light', compactTasks: true, defaultPriority: 'HIGH' }),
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
    expect(response.body.paths['/api/tasks'].get.security).toContainEqual({ 'access-token': [] });
    expect(
      response.body.paths['/api/tasks'].get.responses['200'].content['application/json'].schema
        .items.$ref,
    ).toContain('TaskResponseDto');
    expect(response.body.components.securitySchemes['access-token'].scheme).toBe('bearer');
  });

  it('protects task, user, dashboard, and preferences endpoints and serves them with a token', async () => {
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
  });
});
