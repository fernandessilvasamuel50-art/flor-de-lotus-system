import { useMemo, useState, useRef } from 'react';
import { ChevronLeft, ChevronRight, Clock3 } from 'lucide-react';
import {
  lisbonDay,
  civilLabel,
  monday,
  shiftDay,
} from '@/services/clinic-date';
import type { Appointment } from './page';

const views = ['Mês', 'Semana', 'Dia'] as const;
const weekdays = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const status: Record<string, string> = {
  PENDING: 'Pendente',
  CONFIRMED: 'Confirmada',
  COMPLETED: 'Concluída',
  CANCELLED: 'Cancelada',
  RESCHEDULED: 'Remarcada',
  NO_SHOW: 'Faltou',
};
function changeMonth(day: string, amount: number) {
  const date = new Date(day.slice(0, 7) + '-01');
  date.setUTCMonth(date.getUTCMonth() + amount);
  const next = date.toISOString().slice(0, 7);
  date.setUTCMonth(date.getUTCMonth() + 1, 0);
  return (
    next +
    '-' +
    String(Math.min(+day.slice(-2), date.getUTCDate())).padStart(2, '0')
  );
}
export function Calendar({
  items,
  open,
}: {
  items: Appointment[];
  open: (item: Appointment) => void;
}) {
  const today = lisbonDay();
  const [day, select] = useState(today);
  const [view, setView] = useState<(typeof views)[number]>('Mês');
  const detail = useRef<HTMLDivElement>(null);
  const first = day.slice(0, 7) + '-01';
  const start = monday(first);
  const days = Array.from({ length: 42 }, (_, i) => shiftDay(start, i)).filter(
    (_, i) => shiftDay(start, Math.floor(i / 7) * 7) < changeMonth(first, 1),
  );
  const groups = useMemo(() => {
    const map = new Map<string, Appointment[]>();
    for (const item of [...items].sort((a, b) =>
      a.startTime.localeCompare(b.startTime),
    )) {
      const key = item.appointmentDate.slice(0, 10);
      const row = map.get(key) ?? [];
      row.push(item);
      map.set(key, row);
    }
    return map;
  }, [items]);
  const week = monday(day);
  const label =
    view === 'Mês'
      ? civilLabel(day, { month: 'long', year: 'numeric' })
      : view === 'Semana'
        ? civilLabel(week) + ' – ' + civilLabel(shiftDay(week, 6))
        : civilLabel(day);
  function move(by: number) {
    select(
      view === 'Mês'
        ? changeMonth(day, by)
        : shiftDay(day, by * (view === 'Semana' ? 7 : 1)),
    );
  }
  function show(key: string) {
    select(key);
    requestAnimationFrame(() =>
      detail.current?.scrollIntoView({ block: 'nearest' }),
    );
  }
  return (
    <div className="cal">
      <div className="calTools">
        <div>
          <button aria-label="Anterior" onClick={() => move(-1)}>
            <ChevronLeft />
          </button>
          <button onClick={() => select(lisbonDay())}>Hoje</button>
          <button aria-label="Seguinte" onClick={() => move(1)}>
            <ChevronRight />
          </button>
        </div>
        <strong aria-live="polite">{label}</strong>
        <div>
          {views.map((v) => (
            <button
              key={v}
              aria-pressed={v === view}
              onClick={() => setView(v)}
            >
              {v}
            </button>
          ))}
        </div>
      </div>
      {view === 'Mês' && (
        <div className="month">
          {weekdays.map((w) => (
            <strong key={w}>{w}</strong>
          ))}
          {days.map((key) => {
            const entries = groups.get(key) ?? [];
            return (
              <div
                key={key}
                className={
                  'cell ' +
                  (key === day ? 'picked ' : '') +
                  (key === today ? 'now ' : '') +
                  (key.slice(0, 7) !== day.slice(0, 7) ? 'other' : '')
                }
              >
                <button
                  className="dayNum"
                  aria-pressed={key === day}
                  aria-current={key === today ? 'date' : undefined}
                  aria-label={
                    civilLabel(key) + ', ' + entries.length + ' marcações'
                  }
                  onClick={() => show(key)}
                >
                  <b>{+key.slice(-2)}</b>
                  {entries.length > 0 && <small>{entries.length}</small>}
                </button>
                {entries.slice(0, 2).map((a) => (
                  <button
                    key={a.id}
                    className="compactEvent"
                    title={
                      a.startTime +
                      ' · ' +
                      a.customer?.name +
                      ' · ' +
                      status[a.status]
                    }
                    onClick={() => {
                      select(key);
                      open(a);
                    }}
                  >
                    <time>{a.startTime}</time>
                    <span>
                      {a.originalId ? '↩ ' : ''}
                      {a.customer?.name}
                    </span>
                  </button>
                ))}
                {entries.length > 2 && (
                  <button className="more" onClick={() => show(key)}>
                    +{entries.length - 2}{' '}
                    {entries.length === 3 ? 'marcação' : 'marcações'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
      <div ref={detail} className="dayList">
        {(view === 'Semana'
          ? Array.from({ length: 7 }, (_, i) => shiftDay(week, i))
          : [day]
        ).map((d) => (
          <section key={d}>
            <h2>
              {civilLabel(d, {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </h2>
            {!groups.get(d)?.length && <p>Sem marcações.</p>}
            {groups.get(d)?.map((a) => (
              <button key={a.id} onClick={() => open(a)}>
                <time>
                  <Clock3 size={15} />
                  {a.startTime}
                </time>
                <span>
                  <b>{a.customer?.name}</b>
                  <small>
                    {a.originalId ? 'Retorno · ' : ''}
                    {a.services?.map((i) => i.service?.name).join(', ')}
                  </small>
                </span>
                <em>{status[a.status]}</em>
              </button>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
