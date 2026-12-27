'use client';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

import { useEffect, useState } from 'react';
import { lisbonDay, civilLabel } from '@/services/clinic-date';
import { API_URL } from '@/services/api';

type DashboardStats = ReturnType<
  typeof import('../../../../../server/src/appointments/report').report
>;
type TodayScheduleItem = {
  time: string;
  appointment: {
    id: string;
    status: string;
    startTime: string;
    customer?: {
      name?: string;
    };
    service?: {
      name?: string;
    };
  } | null;
};

type NotificationItem = {
  type: string;
  title: string;
  description: string;
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-PT', {
    style: 'currency',
    currency: 'EUR',
  }).format(value);
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [todaySchedule, setTodaySchedule] = useState<TodayScheduleItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [filter, change] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function get(path: string) {
      const response = await fetch(
        API_URL + '/appointments/dashboard/' + path,
        {
          cache: 'no-store',
          signal,
          headers: {
            Authorization: 'Bearer ' + localStorage.getItem('admin_token'),
          },
        },
      );
      if (!response.ok)
        throw new Error('Não foi possível carregar os indicadores.');
      return response.json();
    }
    const frame = requestAnimationFrame(async () => {
      setLoading(true);
      setErrorMessage('');
      try {
        const [data, today, alerts] = await Promise.all([
          get('stats?date=' + (filter || lisbonDay())),
          get('today-schedule'),
          get('notifications'),
        ]);
        if (signal.aborted) return;
        setStats(data);
        setTodaySchedule(today);
        setNotifications(alerts);
      } catch {
        if (!signal.aborted)
          setErrorMessage(
            'Não foi possível carregar o painel. Tente novamente.',
          );
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    });
    return () => {
      controller.abort();
      cancelAnimationFrame(frame);
    };
  }, [filter]);

  const todayAppointments = todaySchedule.filter(
    (item) =>
      item.appointment &&
      !['CANCELLED', 'NO_SHOW'].includes(item.appointment.status),
  );

  return (
    <main className="text-[#7A624D]">
      <div className="mb-8">
        <div className="dashHead">
          <div>
            <p className="dateLabel">
              {new Intl.DateTimeFormat('pt-PT', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                timeZone: 'Europe/Lisbon',
              }).format(new Date())}
            </p>
            <h1>Visão geral</h1>
          </div>
          <Link href="/admin/agenda">
            Abrir agenda <ArrowUpRight size={18} />
          </Link>
        </div>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
        >
          {errorMessage}
        </div>
      ) : null}

      {errorMessage ? (
        <button className="underline" onClick={() => window.location.reload()}>
          Tentar novamente
        </button>
      ) : loading ? (
        <div
          role="status"
          className="rounded-3xl border border-[#E8DDD1] bg-white p-6 shadow-sm"
        >
          A carregar o painel…
        </div>
      ) : (
        <div className="overview">
          <section className="space-y-6">
            <section className="report">
              <div className="period">
                <label>
                  Data de referência
                  <input
                    type="date"
                    value={filter || stats?.date || ''}
                    onChange={(e) => change(e.target.value)}
                  />
                </label>
                <button className="underline" onClick={() => change('')}>
                  Hoje
                </button>
              </div>
              {stats && (
                <>
                  <dl className="primaryStats">
                    <div>
                      <dt>Marcações no dia</dt>
                      <dd>{stats.todayCount}</dd>
                    </div>
                    <div>
                      <dt>Faturação registada no mês</dt>
                      <dd>
                        {stats.completed > stats.missing
                          ? formatCurrency(stats.monthRevenue)
                          : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt>Clientes únicos no mês</dt>
                      <dd>{stats.unique}</dd>
                    </div>
                    <div>
                      <dt>Consultas concluídas no mês</dt>
                      <dd>{stats.completed}</dd>
                    </div>
                  </dl>
                  <p>
                    Valores cobrados, sem confirmação de pagamento. O traço
                    indica ausência de registos.
                  </p>
                  <div className="operations">
                    <aside className="today">
                      <div className="mb-5">
                        <h2 className="text-2xl font-semibold">
                          Atendimentos do dia
                        </h2>
                      </div>

                      {todayAppointments.length === 0 ? (
                        <div className="rounded-2xl bg-[#FBF8F4] px-4 py-4 text-sm text-[#8B735C]">
                          Nenhum atendimento marcado para hoje.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {todayAppointments.map((item) => (
                            <div
                              key={item.appointment?.id}
                              className="flex items-center justify-between rounded-2xl border border-[#EFE4D8] bg-[#FCFAF8] px-4 py-3"
                            >
                              <p className="min-w-0 break-words pr-3 font-medium text-[#7A624D]">
                                {item.appointment?.customer?.name ?? 'Cliente'}
                              </p>

                              <span className="shrink-0 rounded-full bg-[#F1E7DD] px-3 py-1 text-xs font-medium text-[#7A624D]">
                                {item.time}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </aside>{' '}
                    <div className="alerts">
                      <div className="mb-5">
                        <h2 className="text-2xl font-semibold">Avisos</h2>
                        <Link
                          className="text-sm underline"
                          href="/admin/solicitacoes"
                        >
                          Ver pedidos
                        </Link>
                      </div>

                      {notifications.length === 0 ? (
                        <div className="rounded-2xl bg-[#FBF8F4] px-4 py-4 text-sm text-[#8B735C]">
                          Nenhuma notificação no momento.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {notifications.map((notification, index) => (
                            <div
                              key={`${notification.type}-${index}`}
                              className="rounded-2xl border border-[#EFE4D8] bg-[#FCFAF8] px-4 py-4"
                            >
                              <p className="font-semibold text-[#7A624D]">
                                {notification.title}
                              </p>
                              <p className="mt-1 text-sm leading-6 text-[#8B735C]">
                                {notification.description}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <h2>Atividade no período</h2>
                  <dl>
                    {Object.entries({
                      'Na semana': stats.weekCount,
                      Marcações: stats.monthCount,

                      Pendentes: stats.pendingCount,
                      Canceladas: stats.cancelled,
                      Faltas: stats.absent,
                      Retornos: stats.returns,

                      Novos: stats.unique - stats.repeat,
                      Recorrentes: stats.repeat,
                    }).map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <p>
                    Indicadores mensais, salvo indicação em contrário. Clientes
                    novos tiveram a primeira consulta concluída neste mês. A
                    semana começa à segunda-feira.
                  </p>
                  {stats.unique > 0 && (
                    <figure className="clients">
                      <figcaption>
                        Clientes no mês · {stats.unique - stats.repeat} novos e{' '}
                        {stats.repeat} recorrentes
                      </figcaption>
                      <div aria-hidden>
                        <span
                          style={{
                            width:
                              (100 * (stats.unique - stats.repeat)) /
                                stats.unique +
                              '%',
                          }}
                        />
                      </div>
                    </figure>
                  )}
                  <h2>Faturação registada</h2>
                  <p>
                    Valores cobrados em consultas concluídas. O sistema não
                    confirma pagamentos.
                  </p>
                  <dl>
                    {Object.entries({
                      Dia: stats.dayPriced ? stats.todayRevenue : null,
                      Semana: stats.weekPriced ? stats.weekRevenue : null,
                      Mês:
                        stats.completed > stats.missing
                          ? stats.monthRevenue
                          : null,
                      'Média por consulta com valor': stats.average,
                    }).map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd>{v == null ? '—' : formatCurrency(v)}</dd>
                      </div>
                    ))}
                  </dl>
                  <p>
                    {stats.missing === 1
                      ? '1 consulta concluída sem valor registado.'
                      : stats.missing +
                        ' consultas concluídas sem valor registado.'}
                  </p>
                  {stats.trend[4].priced > 0 && stats.trend[5].priced > 0 ? (
                    <p>
                      Variação da faturação registada face ao mês anterior ·{' '}
                      {formatCurrency(
                        stats.monthRevenue - stats.trend[4].value,
                      )}
                    </p>
                  ) : (
                    <p>
                      Comparação indisponível até haver valores registados nos
                      dois meses.
                    </p>
                  )}
                  {[stats.trend, stats.groups].map((list, i) => (
                    <div key={i}>
                      <h2>
                        {i ? 'Serviços e combinações' : 'Evolução mensal'}
                      </h2>
                      {list.some((g) => g.count) && (
                        <p>
                          Barra superior · consultas &nbsp; / &nbsp; inferior ·
                          valor cobrado
                        </p>
                      )}
                      {!list.some((g) => g.count) && (
                        <p>Sem consultas concluídas.</p>
                      )}
                      {list.some((g) => g.count) &&
                        list.map((g) => (
                          <div key={g.name} className="bar">
                            <span>
                              {i
                                ? g.name
                                : civilLabel(g.name + '-01', {
                                    month: 'long',
                                    year: 'numeric',
                                  })}
                            </span>
                            <span>
                              {g.count}{' '}
                              {g.count === 1 ? 'consulta' : 'consultas'} ·{' '}
                              {g.priced
                                ? formatCurrency(g.value)
                                : g.count
                                  ? 'sem valor'
                                  : '—'}
                            </span>
                            <i
                              style={{
                                width:
                                  (100 * g.count) /
                                    Math.max(1, ...list.map((t) => t.count)) +
                                  '%',
                              }}
                            />
                            <i
                              className="moneyBar"
                              style={{
                                width:
                                  (100 * g.value) /
                                    Math.max(1, ...list.map((t) => t.value)) +
                                  '%',
                              }}
                            />
                          </div>
                        ))}
                    </div>
                  ))}
                  <h2>Próximas marcações confirmadas</h2>
                  <Link href="/admin/agenda">
                    {stats.upcoming
                      .map(
                        (value) =>
                          civilLabel(value.slice(0, 10)) + value.slice(10),
                      )
                      .join(' / ') || 'Ver agenda'}
                  </Link>
                </>
              )}
            </section>
          </section>
        </div>
      )}
    </main>
  );
}
