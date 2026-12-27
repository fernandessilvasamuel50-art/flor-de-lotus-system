import assert from 'node:assert/strict';
import { report } from '../server/dist/src/appointments/report.js';
const row = (day, price, status = 'COMPLETED', time = '09:00') => ({
  appointmentDate: new Date(day),
  startTime: time,
  endTime: '10:00',
  status,
  customerId: 'sample',
  services: ['Podologia', 'SPA'].map((name) => ({ service: { name } })),
  finalPrice: price,
  originalId: null,
});
const data = report(
  [
    row('2026-02-27', 29.01),
    row('2026-03-27', 0),
    row('2026-03-28', null),
    row('2026-03-29', 15),
    row('2026-03-30', 1000, 'CANCELLED'),
    { ...row('2026-03-31', null, 'CONFIRMED'), originalId: 'sample' },
    row('2026-03-31', null, 'RESCHEDULED', '15:00'),
    row('2026-03-31', null, 'PENDING', '16:00'),
  ],
  '2026-03-31',
  new Date('2026-03-31T12:00:00Z'),
);
assert.equal(data.comparison.days, 28);
assert.equal(data.comparison.previous.value, 29.01);
assert.equal(data.comparison.current.value, 0);
assert.equal(data.comparison.current.priced, 1);
assert.equal(data.completed, 3);
assert.equal(data.missing, 1);
assert.equal(data.unique, 1);
assert.equal(data.repeat, 1);
assert.equal(data.average, 7.5);
assert.equal(data.groups.length, 1);
assert.equal(data.groups[0].value, 15);
assert.equal(data.hours[0].count, 4);
assert.equal(data.operation.overdueReturns.length, 1);
assert.equal(data.operation.next.time, '15:00');
assert.equal(data.operation.pending, 1);
assert.equal(data.operation.remaining.length, 2);
console.log(
  'Comparison, multi-service totals, zero, missing values, returns and demand OK',
);
