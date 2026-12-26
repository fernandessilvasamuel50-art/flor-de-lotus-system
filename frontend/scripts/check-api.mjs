// Run only on a dedicated local database with the app running on port 3117.
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'node:crypto';
const db = new URL(process.env.DATABASE_URL);
assert.equal(db.hostname, '127.0.0.1');
assert.equal(db.port, '55432');
assert(!process.env.BREVO_API_KEY);
const prisma = new PrismaClient();
const base = 'http://127.0.0.1:3117/api';
async function call(path, body, token, expected) {
  const headers = {};
  if (token) headers.authorization = 'Bearer ' + token;
  if (body && !(body instanceof FormData)) {
    headers['content-type'] = 'application/json';
    body = JSON.stringify(body);
  }
  const response = await fetch(base + path, {
    method: body ? 'POST' : 'GET',
    headers,
    body,
  });
  console.log(path, response.status);
  const result = await response.json();
  assert(
    expected ? response.status === expected : response.ok,
    JSON.stringify(result),
  );
  return result;
}
const id = randomUUID();
const password = randomUUID();
const email = id + '@example.com';
const admin = { email: 'admin-' + email, password };
await prisma.admin.create({
  data: { ...admin, name: 'Admin', password: await bcrypt.hash(password, 10) },
});
const service = await prisma.service.create({
  data: { name: id, durationMinutes: 30 },
});
assert((await call('/services')).some((s) => s.id === service.id));
await call('/appointments', null, null, 401);
const auth = await call('/admin-auth/login', admin);
await call('/appointments/dashboard/stats', null, auth.accessToken);
const phone = '69999999999';
await call('/customer-auth/register', {
  email,
  password,
  name: 'Teste',
  phone,
});
const customer = await call('/customer-auth/login', { email, password });
await call('/customer-auth/me', null, customer.accessToken);
const date = '2030-01-07';
const slots = await call(
  '/availability?date=' + date + '&serviceIds=' + service.id,
);
const startTime = slots.availableSlots[0];
const form = new FormData();
const bytes = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
  'base64',
);
form.append('file', new Blob([bytes], { type: 'image/png' }), 'sample.png');
const image = await call('/upload', form);
assert.deepEqual(
  Buffer.from(await (await fetch(base + image.url)).arrayBuffer()),
  bytes,
);
const booking = {
  date,
  startTime,
  customerName: 'Teste',
  customerPhone: '69988888888',
  customerEmail: email,
  serviceIds: [service.id],
  imageUrl: process.env.FRONTEND_URL + '/api' + image.url,
};
const created = await call('/appointments', booking, customer.accessToken, 201);
const saved = await prisma.appointment.findUniqueOrThrow({
  where: { id: created.id },
  include: { customer: true },
});
assert.equal(saved.contactPhone, booking.customerPhone);
assert.equal(saved.customer.phone, phone);
await call('/appointments', booking, customer.accessToken, 400);
await prisma.$disconnect();
