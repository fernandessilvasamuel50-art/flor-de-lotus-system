import { clinicDate, clinicTime, dayKey } from './clinic';
type Row = {
  id?: string;
  endTime?: string;
  status: string;
  customerId: string;
  customer?: { name: string } | null;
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

  const nowDay = clinicDate(now);
  const scheduled = visits
    .filter((v) => ['CONFIRMED', 'RESCHEDULED'].includes(v.status))
    .sort((a, b) => (a.key + a.startTime).localeCompare(b.key + b.startTime));
  const nextVisit = scheduled.find((v) => v.key + v.startTime >= instant);
  const today = visits.filter((v) => v.key === nowDay);
  const remaining = scheduled.filter((v) => v.key === nowDay);
  const overdueReturns = scheduled.filter(
    (v) => v.originalId && v.key + (v.endTime || v.startTime) < instant,
  );
  const pendingReturns = visits.filter(
    (v) => v.originalId && v.status === 'PENDING',
  );
  const summary = (v: (typeof visits)[number]) => ({
    id: v.id,
    day: v.key,
    time: v.startTime,
    service: combination(v),
    customerName: v.customer?.name,
    isReturn: !!v.originalId,
  });
  // Compare equal numbers of civil days, including in February and partial months.
  const prev = trend[4].name;
  const lastDay = (m: string) =>
    new Date(Date.parse(m + '-01') + 32 * 86400000);
  const monthLength = (m: string) => {
    const d = lastDay(m);
    d.setUTCDate(0);
    return d.getUTCDate();
  };
  const days =
    month > nowDay.slice(0, 7)
      ? 0
      : Math.min(
          monthLength(prev),
          month === nowDay.slice(0, 7)
            ? Number(nowDay.slice(-2))
            : monthLength(month),
        );
  const period = (m: string) =>
    group(
      m,
      visits.filter(
        (v) =>
          done(v) && v.key.startsWith(m) && Number(v.key.slice(-2)) <= days,
      ),
    );
  const demand = new Map<string, number>();
  const hours = new Map<string, number>();
  for (const v of current) {
    if (v.status === 'CANCELLED') continue;
    for (const name of new Set(
      v.services.map((item) => item.service.name.trim()),
    )) {
      demand.set(name, (demand.get(name) ?? 0) + 1);
    }
    const hour = v.startTime.slice(0, 2) + ':00';
    hours.set(hour, (hours.get(hour) ?? 0) + 1);
  }
  return {
    date,
    upcoming,
    operation: {
      day: nowDay,
      next: nextVisit ? summary(nextVisit) : null,
      today: today.filter(
        (v) => !['CANCELLED', 'NO_SHOW', 'PENDING'].includes(v.status),
      ).length,
      completed: today.filter(done).length,
      remaining: remaining.map(summary),
      pending: visits.filter((v) => v.status === 'PENDING').length,
      overdueReturns: overdueReturns.map(summary),
      pendingReturns: pendingReturns.length,
    },
    comparison: { days, current: period(month), previous: period(prev) },
    demand: Array.from(demand, ([name, count]) => ({ name, count })).sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pt'),
    ),
    hours: Array.from(hours, ([hour, count]) => ({ hour, count })).sort(
      (a, b) => b.count - a.count || a.hour.localeCompare(b.hour),
    ),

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
