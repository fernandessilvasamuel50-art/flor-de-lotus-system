import { clinicDate, clinicTime, dayKey } from './clinic';
type Row = {
  status: string;
  customerId: string;
  appointmentDate: Date;
  startTime: string;
  originalId: string | null;
  finalPrice: number | null;
  services: { service: { name: string } }[];
};
export function report(rows: Row[], date: string, now = new Date()) {
  const day = new Date(date);
  const monday = new Date(day);
  monday.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  const next = new Date(+monday + 604800000);
  const visits = rows.map((r) => ({ ...r, key: dayKey(r.appointmentDate) }));
  const week = visits.filter(
    (v) => v.appointmentDate >= monday && v.appointmentDate < next,
  );
  const month = date.slice(0, 7);
  const current = visits.filter((v) => v.key.startsWith(month));
  const done = (v: Row) => v.status === 'COMPLETED';
  const billed = (v: Row) => done(v) && v.finalPrice != null;
  const sum = (list: Row[]) =>
    list
      .filter(billed)
      .reduce((a, v) => a + Math.round(v.finalPrice! * 100), 0) / 100;
  const completed = current.filter(done);
  const unique = new Set(completed.map((v) => v.customerId));
  const prior = new Set(
    visits.filter((v) => done(v) && v.key < month).map((v) => v.customerId),
  );
  const repeat = [...unique].filter((id) => prior.has(id)).length;
  const priced = completed.filter(billed);
  function group(name: string, list: Row[]) {
    return {
      name,
      count: list.length,
      value: sum(list),
      priced: list.filter(billed).length,
    };
  }
  const combination = (r: Row) =>
    r.services
      .map((i) => i.service.name)
      .sort()
      .join(' + ') || 'Sem serviço';
  const groups = [...new Set(completed.map(combination))].map((name) =>
    group(
      name,
      completed.filter((v) => combination(v) === name),
    ),
  );
  const trend = Array.from({ length: 6 }, (_, i) => {
    const name = dayKey(
      new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + i - 5, 1)),
    ).slice(0, 7);
    return group(
      name,
      visits.filter((v) => done(v) && v.key.startsWith(name)),
    );
  });
  const instant = clinicDate(now) + clinicTime(now);
  const upcoming = visits
    .filter(
      (v) =>
        ['CONFIRMED', 'RESCHEDULED'].includes(v.status) &&
        v.key + v.startTime >= instant,
    )
    .map((v) => v.key + ' · ' + v.startTime)
    .sort()
    .slice(0, 4);
  return {
    date,
    upcoming,
    todayCount: visits.filter((v) => v.key === date).length,
    weekCount: week.length,
    monthCount: current.length,
    pendingCount: current.filter((v) => v.status === 'PENDING').length,
    cancelled: current.filter((v) => v.status === 'CANCELLED').length,
    absent: current.filter((v) => v.status === 'NO_SHOW').length,
    returns: current.filter((v) => v.originalId && v.status !== 'CANCELLED')
      .length,
    completed: completed.length,
    unique: unique.size,
    repeat,
    missing: completed.length - priced.length,
    average: priced.length ? sum(priced) / priced.length : null,
    dayPriced: current.filter((v) => v.key === date && billed(v)).length,
    weekPriced: week.filter(billed).length,
    todayRevenue: sum(current.filter((v) => v.key === date)),
    weekRevenue: sum(week),
    monthRevenue: sum(completed),
    groups,
    trend,
  };
}
