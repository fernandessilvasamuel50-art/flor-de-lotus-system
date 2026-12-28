import { MailService } from '../server/dist/src/mail/mail.service.js';
import { CustomerAuthService } from '../server/dist/src/customer-auth/customer-auth.service.js';
import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';
import { AppointmentsService } from '../server/dist/src/appointments/appointments.service.js';
import { MessagesService } from '../server/dist/src/messages/messages.service.js';
import { report } from '../server/dist/src/appointments/report.js';
import {
  clinicDate,
  clinicTime,
} from '../server/dist/src/appointments/clinic.js';
assert.equal(new URL(process.env.DATABASE_URL).hostname, '127.0.0.1');
const db = new PrismaClient();
async function run() {
  assert.equal(clinicDate(new Date('2026-07-01T23:30Z')), '2026-07-02');
  assert.equal(clinicTime(new Date('2026-01-01T23:30Z')), '23:30');
  assert.equal(clinicTime(new Date('2026-03-29T01:30Z')), '02:30');
  assert.equal(clinicTime(new Date('2026-10-25T01:30Z')), '01:30');
  const { id: customerId } = await db.customer.create({
    data: { name: 'Exemplo local', phone: '000000000' },
  });
  // Intercept the provider boundary so this test never contacts an inbox.
  process.env.BREVO_API_KEY = 'local-only';
  process.env.MAIL_FROM = 'test@example.invalid';
  process.env.FRONTEND_URL = 'https://example.invalid';
  process.env.ADMIN_NOTIFICATION_EMAIL = 'admin@example.invalid';
  const realFetch = globalThis.fetch;
  const captured = [];
  globalThis.fetch = async (url, init) => {
    assert.equal(url, 'https://api.brevo.com/v3/smtp/email');
    captured.push(JSON.parse(init.body));
    return new Response('{}', { status: 201 });
  };
  const mailer = new MailService();
  let emails = 0;
  const mail = {
    sendNewMessageToAdmin: async () => {
      await mailer.sendNewMessageToAdmin();
      emails++;
    },
  };
  const service = new MessagesService(db, mail);
  const messages = await Promise.all(
    Array.from({ length: 70 }, () =>
      service.sendCustomerMessage(customerId, 'Teste local'),
    ),
  );
  assert.equal(emails, 1);
  await new MessagesService(db, mail).sendCustomerMessage(customerId, 'Teste');
  assert.equal(emails, 1);
  await service.markAdminConversationAsRead(
    messages[0].conversationId,
    messages.map((m) => m.id),
  );
  assert.equal(
    (await service.getAdminConversation(messages[0].conversationId))
      .unreadCount,
    1,
  );
  await service.markAdminConversationAsRead(messages[0].conversationId);
  await service.sendCustomerMessage(customerId, 'Teste');
  globalThis.fetch = realFetch;
  assert.equal(emails, 2);
  assert.equal(captured.length, 2);
  for (const msg of captured) {
    assert.equal(msg.to[0].email, 'admin@example.invalid');
    assert.ok(
      msg.htmlContent.includes(
        'href="https://example.invalid/admin/mensagens"',
      ),
    );
    assert.doesNotMatch(msg.htmlContent, /Teste local|Exemplo local|000000000/);
  }
  console.log('Lisbon DST, 70 simultaneous messages, restart and read OK');
  const visits = new AppointmentsService(db, mail);
  const pod = await db.service.findFirstOrThrow({
    where: { active: true, name: { startsWith: 'Podologia' } },
  });
  const row = await db.appointment.create({
    data: {
      customerId,
      appointmentDate: new Date('2025-02-03'),
      startTime: '10:00',
      endTime: '11:00',
      services: { create: { serviceId: pod.id } },
    },
  });
  await visits.completeAppointment(row.id);
  assert.equal(
    (await db.appointment.findUnique({ where: { id: row.id } })).finalPrice,
    null,
  );
  await visits.correct(row.id, 0);
  assert.equal(
    (await db.appointment.findUnique({ where: { id: row.id } })).finalPrice,
    0,
  );
  await visits.correct(row.id, 12.35);
  const base = { ...row, status: 'COMPLETED', services: [{ service: pod }] };
  const stats = report(
    [null, 0, 12.35]
      .map((finalPrice) => ({ ...base, finalPrice }))
      .concat({ ...base, status: 'CANCELLED', finalPrice: 55 }),
    '2025-02-03',
  );
  assert.equal(stats.monthRevenue, 12.35);
  assert.equal(stats.average, 6.175);
  assert.equal(stats.missing, 1);
  assert.equal(stats.dayPriced, 2);
  assert.equal(stats.weekPriced, 2);
  for (const finalPrice of [null, 0]) {
    const sample = report([{ ...base, finalPrice }], '2025-02-03');
    assert.equal(sample.dayPriced, finalPrice === null ? 0 : 1);
    assert.equal(sample.average, finalPrice);
  }
  const day = new Date('2036-02-04');
  day.setUTCDate(
    day.getUTCDate() +
      7 *
        (await db.appointment.count({ where: { originalId: { not: null } } })),
  );
  const data = {
    customerId,
    date: day.toISOString().slice(0, 10),
    startTime: '10:00',
    internalNote: 'Teste',
  };
  const blocked = await db.appointment.create({
    data: {
      customerId,
      appointmentDate: day,
      startTime: '11:30',
      endTime: '12:30',
      status: 'RESCHEDULED',
    },
  });
  await assert.rejects(
    visits.bookReturn(row.id, { ...data, startTime: '12:00' }),
    /disponível/,
  );
  await visits.cancel(blocked.id);
  const results = await Promise.allSettled([
    visits.bookReturn(row.id, data),
    visits.bookReturn(row.id, data),
  ]);
  if (!results.some((r) => r.status === 'fulfilled')) throw results[0].reason;
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
  const id = results.find((r) => r.status === 'fulfilled').value.id;
  const profile = await new CustomerAuthService(db, {}).getDashboard(
    customerId,
  );
  const follow = profile.appointments.find((v) => v.id === id);
  assert.equal(follow.originalId, row.id);
  assert.ok(!('internalNote' in follow));
  assert.equal(follow.finalPrice, null);
  await assert.rejects(
    visits.bookReturn(row.id, { ...data, customerId: 'other' }),
    /mesmo cliente/,
  );
  await assert.rejects(visits.reschedule(id, data.date, '22:00'), /horário/);
  assert.equal(
    (await visits.findAll()).find((v) => v.id === row.id).returns.length,
    1,
  );
  await assert.rejects(visits.deleteAppointment(row.id), /histórico/);
  await visits.reschedule(id, data.date, '13:00');
  await visits.cancel(id);
  console.log('Revenue, duplicate prevention, rescheduling, cancellation OK');
}
await run().finally(() => db.$disconnect());
