'use client';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

import { useEffect, useState } from 'react';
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
  async function loadStats() {
    const token = localStorage.getItem('admin_token');
    const res = await fetch(
      `${API_URL}/appointments/dashboard/stats?date=${filter || new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Lisbon' }).format(new Date())}`,
      {
        cache: 'no-store',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    if (!res.ok) {
      throw new Error('Erro ao buscar métricas.');
    }

    return res.json();
  }

  async function loadTodaySchedule() {
    const token = localStorage.getItem('admin_token');
    const res = await fetch(
      `${API_URL}/appointments/dashboard/today-schedule`,
      {
        cache: 'no-store',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    if (!res.ok) {
      throw new Error('Erro ao buscar agenda do dia.');
    }

    return res.json();
  }

  async function loadNotifications() {
    const token = localStorage.getItem('admin_token');
    const res = await fetch(`${API_URL}/appointments/dashboard/notifications`, {
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      throw new Error('Erro ao buscar notificações.');
    }

    return res.json();
  }

  async function loadData() {
    try {
      setLoading(true);
      setErrorMessage('');

      const [statsData, todayScheduleData, notificationsData] =
        await Promise.all([
          loadStats(),
          loadTodaySchedule(),
          loadNotifications(),
        ]);

      setStats(statsData);
      setTodaySchedule(todayScheduleData);
      setNotifications(notificationsData);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Erro ao carregar dashboard.';
      setErrorMessage(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const initialLoad = requestAnimationFrame(() => {
      void loadData();
    });
    return () => cancelAnimationFrame(initialLoad);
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
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          {errorMessage}
        </div>
      ) : null}

      {loading ? (
        <div className="rounded-3xl border border-[#E8DDD1] bg-white p-6 shadow-sm">
          A carregar dashboard...
        </div>
      ) : (
        <div className="grid gap-6 2xl:grid-cols-[1.9fr_0.8fr]">
          <section className="space-y-6">
            <section className="report">
              <label>
                Data de referência
                <input
                  type="date"
                  value={filter || stats?.date || ''}
                  onChange={(e) => change(e.target.value)}
                />
              </label>
              {stats && (
                <>
                  <h2>Marcações</h2>
                  <dl>
                    {Object.entries({
                      Dia: stats.todayCount,
                      Semana: stats.weekCount,
                      Mês: stats.monthCount,
                      'Concluídas no mês': stats.completed,
                      Pendentes: stats.pendingCount,
                      Canceladas: stats.cancelled,
                      Faltas: stats.absent,
                      Retornos: stats.returns,
                      'Clientes atendidos': stats.unique,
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
                  <h2>Faturação registada</h2>
                  <p>
                    Valores cobrados em consultas concluídas. O sistema não
                    confirma pagamentos.
                  </p>
                  <dl>
                    {Object.entries({
                      Dia: stats.todayRevenue,
                      Semana: stats.weekRevenue,
                      Mês: stats.monthRevenue,
                      'Média por consulta com valor': stats.average,
                    }).map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd>{v == null ? '—' : formatCurrency(v)}</dd>
                      </div>
                    ))}
                  </dl>
                  <p>
                    {stats.missing} consultas concluídas sem valor registado.
                  </p>
                  {stats.trend[4].priced > 0 && stats.trend[5].priced > 0 && (
                    <p>
                      Diferença face ao mês anterior ·{' '}
                      {formatCurrency(
                        stats.monthRevenue - stats.trend[4].value,
                      )}
                    </p>
                  )}
                  {[stats.trend, stats.groups].map((list, i) => (
                    <div key={i}>
                      <h2>
                        {i ? 'Serviços e combinações' : 'Evolução mensal'}
                      </h2>
                      {!!list.length && (
                        <p>
                          Barra superior · consultas &nbsp; / &nbsp; inferior ·
                          valor cobrado
                        </p>
                      )}
                      {!list.length && <p>Sem consultas concluídas.</p>}
                      {list.map((g) => (
                        <div key={g.name} className="bar">
                          <span>{g.name}</span>
                          <span>
                            {g.count} consultas ·{' '}
                            {g.priced ? formatCurrency(g.value) : 'sem valor'}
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
                    {stats.upcoming.join(' / ') || 'Ver agenda'}
                  </Link>
                </>
              )}
            </section>
            <div className="rounded-[28px] border border-[#E8DDD1] bg-white p-6 shadow-sm">
              <div className="mb-5">
                <p className="mb-2 text-sm uppercase tracking-[0.25em] text-[#A98C72]">
                  Notificações
                </p>
                <h2 className="text-2xl font-semibold">Avisos</h2>
                <Link className="text-sm underline" href="/admin/solicitacoes">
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
          </section>

          <aside className="h-fit rounded-[28px] border border-[#E8DDD1] bg-white p-6 shadow-sm">
            <div className="mb-5">
              <p className="mb-2 text-sm uppercase tracking-[0.25em] text-[#A98C72]">
                Hoje
              </p>
              <h2 className="text-2xl font-semibold">Atendimentos do dia</h2>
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
                    <p className="truncate pr-3 font-medium text-[#7A624D]">
                      {item.appointment?.customer?.name ?? 'Cliente'}
                    </p>

                    <span className="shrink-0 rounded-full bg-[#F1E7DD] px-3 py-1 text-xs font-medium text-[#7A624D]">
                      {item.time}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}
