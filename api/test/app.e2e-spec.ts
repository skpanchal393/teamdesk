import { INestApplication, ValidationPipe } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Model } from 'mongoose';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { Role } from '../src/common/role.enum';
import { User } from '../src/users/user.schema';

describe('TeamDesk API (e2e)', () => {
  let app: INestApplication<App>;
  let mongo: MongoMemoryServer | undefined;
  const tokens: Record<string, string> = {};
  const ids: Record<string, string> = {};

  beforeAll(async () => {
    // CI provides a real MongoDB service via MONGODB_TEST_URI; locally we fall back to an in-memory server.
    if (process.env.MONGODB_TEST_URI) {
      process.env.MONGODB_URI = process.env.MONGODB_TEST_URI;
    } else {
      mongo = await MongoMemoryServer.create({
        instance: { launchTimeout: 60000 },
      });
      process.env.MONGODB_URI = mongo.getUri();
    }
    process.env.JWT_SECRET = 'test-secret';

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();

    const users = moduleRef.get<Model<User>>(getModelToken(User.name));
    const passwordHash = await bcrypt.hash('Password@123', 10);
    for (const role of Object.values(Role)) {
      const u = await users.create({
        name: `${role} person`,
        email: `${role}@test.dev`,
        role,
        passwordHash,
      });
      ids[role] = u.id;
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: `${role}@test.dev`, password: 'Password@123' })
        .expect(200);
      tokens[role] = res.body.accessToken;
    }
  });

  afterAll(async () => {
    await app.close();
    await mongo?.stop();
  });

  const as = (role: Role) => ({ Authorization: `Bearer ${tokens[role]}` });

  it('rejects requests without a token', () => {
    return request(app.getHttpServer()).get('/api/projects').expect(401);
  });

  it('rejects a wrong password', () => {
    return request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'admin@test.dev', password: 'wrong-password' })
      .expect(401);
  });

  it('only admins can create users', async () => {
    const body = {
      name: 'New Person',
      email: 'new@test.dev',
      password: 'Password@123',
      role: Role.User,
    };
    await request(app.getHttpServer())
      .post('/api/users')
      .set(as(Role.Manager))
      .send(body)
      .expect(403);
    await request(app.getHttpServer())
      .post('/api/users')
      .set(as(Role.Admin))
      .send(body)
      .expect(201);
  });

  it('runs the project and task workflow with role checks', async () => {
    const server = app.getHttpServer();

    const project = await request(server)
      .post('/api/projects')
      .set(as(Role.Manager))
      .send({ name: 'Website', members: [ids[Role.Agent], ids[Role.User]] })
      .expect(201);
    await request(server)
      .post('/api/projects')
      .set(as(Role.Agent))
      .send({ name: 'Nope' })
      .expect(403);

    const task = await request(server)
      .post('/api/tasks')
      .set(as(Role.Manager))
      .send({
        title: 'Build header',
        project: project.body._id,
        assignee: ids[Role.Agent],
      })
      .expect(201);

    // The agent can move their own task forward, but cannot rename it.
    await request(server)
      .patch(`/api/tasks/${task.body._id}`)
      .set(as(Role.Agent))
      .send({ status: 'in_progress' })
      .expect(200);
    await request(server)
      .patch(`/api/tasks/${task.body._id}`)
      .set(as(Role.Agent))
      .send({ title: 'Renamed' })
      .expect(403);

    // A plain user can see the project's tasks but not change them.
    const list = await request(server)
      .get('/api/tasks')
      .set(as(Role.User))
      .expect(200);
    expect(list.body).toHaveLength(1);
    await request(server)
      .patch(`/api/tasks/${task.body._id}`)
      .set(as(Role.User))
      .send({ status: 'done' })
      .expect(403);

    const dashboard = await request(server)
      .get('/api/dashboard')
      .set(as(Role.Agent))
      .expect(200);
    expect(dashboard.body.tasksByStatus.in_progress).toBe(1);
    expect(dashboard.body.myOpenTasks).toBe(1);
  });
});
