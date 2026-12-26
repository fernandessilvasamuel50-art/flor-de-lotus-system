import { execFile } from 'child_process';
import { promisify } from 'util';
import { join } from 'path';
import type { AddressInfo } from 'net';
import type { Server } from 'http';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { AppModule } from '../../app.module';
import { PrismaService } from '../../prisma/prisma.service';
import { AppointmentsService } from '../../appointments/appointments.service';
import { CustomerAuthService } from '../../customer-auth/customer-auth.service';
import { MessagesService } from '../../messages/messages.service';
import { ServicesService } from '../../services/services.service';
import { SecurityFilter } from './security.filter';
import { RateLimiter } from './rate-limit';
import { getRequiredEnv } from './env';

describe('Security boundaries (isolated database and mail)', () => {
  let app: INestApplication<Server>;
  let jwt: JwtService;
  const appointments = {
    findAll: jest.fn().mockResolvedValue([]),
    create: jest.fn().mockResolvedValue({ id: 'booking' }),
    confirm: jest.fn().mockResolvedValue({ status: 'CONFIRMED' }),
  };
  const customer = {
    getDashboard: jest.fn().mockResolvedValue({ appointments: [] }),
  };
  const messages = {
    getCustomerConversation: jest.fn().mockResolvedValue({ messages: [] }),
    sendCustomerMessage: jest.fn().mockResolvedValue({ content: 'hello' }),
  };

  beforeAll(async () => {
    process.env.JWT_SECRET = 'security-tests-only-not-a-deployment-secret';
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({
        admin: {
          findUnique: jest
            .fn()
            .mockImplementation(({ where }: { where: { id: string } }) =>
              where.id === 'deleted' ? null : { id: where.id },
            ),
        },
        customer: {
          findUnique: jest
            .fn()
            .mockImplementation(({ where }: { where: { id: string } }) => ({
              id: where.id,
            })),
        },
      })
      .overrideProvider(AppointmentsService)
      .useValue(appointments)
      .overrideProvider(CustomerAuthService)
      .useValue(customer)
      .overrideProvider(MessagesService)
      .useValue(messages)
      .overrideProvider(ServicesService)
      .useValue({ findAll: () => [] })
      .compile();
    app = module.createNestApplication();
    app.useLogger(false);
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    app.useGlobalFilters(new SecurityFilter());
    jwt = app.get(JwtService);
    await app.init();
  });
  afterAll(async () => {
    await app.close();
  });

  const routes: Array<[string, string]> = [
    ['get', '/appointments'],
    ['get', '/appointments/dashboard/stats'],
    ['get', '/appointments/dashboard/today-schedule'],
    ['get', '/appointments/dashboard/notifications'],
    ...[
      'confirm',
      'cancel',
      'complete',
      'no-show',
      'delete',
      'reschedule',
      'analyze',
    ].map(
      (action) =>
        ['patch', `/appointments/another-customer/${action}`] as [
          string,
          string,
        ],
    ),
    ['get', '/services/admin/all'],
    ['post', '/services'],
    ['patch', '/services/id'],
    ['delete', '/services/id'],
    ['get', '/admin-auth/me'],
    ['get', '/customer-auth/me'],
    ['patch', '/customer-auth/me'],
    ['get', '/customer-auth/dashboard'],
    ['get', '/messages/customer'],
    ['post', '/messages/customer'],
    ['patch', '/messages/customer/read'],
    ['get', '/messages/admin/conversations'],
    ['get', '/messages/admin/conversations/id'],
    ['post', '/messages/admin/conversations/id'],
    ['patch', '/messages/admin/conversations/id/read'],
    ...[
      'customer',
      'admin',
      'confirmed',
      'cancelled',
      'rescheduled',
      'no-show',
    ].map((action) => ['get', `/mail/test-${action}`] as [string, string]),
  ];
  test.each(routes)(
    '%s %s denies anonymous requests before touching data',
    async (method, path) => {
      const client = request(app.getHttpServer());
      const response = await client[method as 'get'](path);
      expect(response.status).toBe(401);
      expect(response.body).toMatchObject({ ok: false, code: 'UNAUTHORIZED' });
    },
  );
  test('customer cannot act as admin or change another appointment', async () => {
    const token = jwt.sign({ sub: 'customer-a', role: 'customer' });
    for (const path of [
      '/appointments',
      '/services/admin/all',
      '/messages/admin/conversations',
    ]) {
      await request(app.getHttpServer())
        .get(path)
        .auth(token, { type: 'bearer' })
        .expect(403);
    }
    await request(app.getHttpServer())
      .patch('/appointments/customer-b/confirm')
      .auth(token, { type: 'bearer' })
      .expect(403);
    expect(appointments.confirm).not.toHaveBeenCalled();
  });
  test('valid admin works; removed admin no longer works', async () => {
    await request(app.getHttpServer())
      .get('/appointments')
      .auth(jwt.sign({ sub: 'admin-a', role: 'admin' }), { type: 'bearer' })
      .expect(200);
    await request(app.getHttpServer())
      .get('/appointments')
      .auth(jwt.sign({ sub: 'deleted', role: 'admin' }), { type: 'bearer' })
      .expect(401);
  });
  test('expired, malformed, and wrong-role tokens are rejected', async () => {
    await request(app.getHttpServer())
      .get('/appointments')
      .auth('invalid', { type: 'bearer' })
      .expect(401);
    await request(app.getHttpServer())
      .get('/appointments')
      .auth(jwt.sign({ sub: 'admin-a', role: 'admin' }, { expiresIn: -1 }), {
        type: 'bearer',
      })
      .expect(401);
    await request(app.getHttpServer())
      .get('/customer-auth/dashboard')
      .auth(jwt.sign({ sub: 'admin-a', role: 'admin' }), { type: 'bearer' })
      .expect(403);
  });
  test('customer identity comes from JWT; foreign query does not change owner', async () => {
    const token = jwt.sign({ sub: 'customer-a', role: 'customer' });
    await request(app.getHttpServer())
      .get('/customer-auth/dashboard?customerId=customer-b')
      .auth(token, { type: 'bearer' })
      .expect(200);
    expect(customer.getDashboard).toHaveBeenLastCalledWith('customer-a');
    await request(app.getHttpServer())
      .get('/messages/customer?customerId=customer-b')
      .auth(token, { type: 'bearer' })
      .expect(200);
    expect(messages.getCustomerConversation).toHaveBeenLastCalledWith(
      'customer-a',
    );
    await request(app.getHttpServer())
      .post('/messages/customer')
      .auth(token, { type: 'bearer' })
      .send({ customerId: 'customer-b', content: 'hello' })
      .expect(400);
    expect(messages.sendCustomerMessage).not.toHaveBeenCalled();
  });
  test('rejects empty and oversized messages', async () => {
    const token = jwt.sign({ sub: 'message-validation', role: 'customer' });
    for (const content of ['   ', 'a'.repeat(2001)]) {
      await request(app.getHttpServer())
        .post('/messages/customer')
        .auth(token, { type: 'bearer' })
        .send({ content })
        .expect(400);
    }
  });
  test('public services remain accessible', async () => {
    await request(app.getHttpServer()).get('/services').expect(200, []);
  });
  test('malicious image content is rejected before storage', async () => {
    await request(app.getHttpServer())
      .post('/upload')
      .attach('file', Buffer.from('<script>alert(1)</script>'), {
        filename: 'photo.png',
        contentType: 'image/png',
      })
      .expect(400);
  });
  test('rate limit returns safe 429 after repeated invalid logins', async () => {
    for (let i = 0; i < 5; i++)
      await request(app.getHttpServer())
        .post('/admin-auth/login')
        .send({ email: 'rate@example.invalid', password: 42 })
        .expect(400);
    const result = await request(app.getHttpServer())
      .post('/admin-auth/login')
      .send({ email: 'rate@example.invalid', password: 42 })
      .expect(429);
    expect(result.body).toMatchObject({ code: 'RATE_LIMITED' });
  });
  test('read-only smoke script passes against the isolated HTTP application', async () => {
    await app.listen(0, '127.0.0.1');
    const address = app.getHttpServer().address() as AddressInfo;
    const result = await promisify(execFile)(
      process.execPath,
      [join(process.cwd(), '../../scripts/security-smoke-test.mjs')],
      {
        env: {
          ...process.env,
          SECURITY_API_URL: 'http://127.0.0.1:' + address.port,
          SECURITY_FRONTEND_URL: '',
        },
      },
    );
    expect(result.stdout).not.toContain('FAIL');
  });
  test('unknown errors do not expose database details', async () => {
    appointments.findAll.mockRejectedValueOnce(
      new Error('DATABASE_URL=private password secret'),
    );
    const result = await request(app.getHttpServer())
      .get('/appointments')
      .auth(jwt.sign({ sub: 'admin-a', role: 'admin' }), { type: 'bearer' })
      .expect(500);
    expect(JSON.stringify(result.body)).not.toMatch(
      /DATABASE_URL|password|secret|stack/,
    );
  });
});

describe('Rate limit store and required environment', () => {
  test('fixed windows expire and identities are independent', () => {
    const limiter = new RateLimiter();
    limiter.consume('a', 1, 1000, 100);
    expect(() => limiter.consume('a', 1, 1000, 101)).toThrow();
    expect(() => limiter.consume('b', 1, 1000, 101)).not.toThrow();
    expect(() => limiter.consume('a', 1, 1000, 1101)).not.toThrow();
  });
  test('missing secret never gets a fallback', () => {
    expect(() => getRequiredEnv('MISSING_SECURITY_TEST_ENV')).toThrow(
      'MISSING_SECURITY_TEST_ENV',
    );
  });
});
