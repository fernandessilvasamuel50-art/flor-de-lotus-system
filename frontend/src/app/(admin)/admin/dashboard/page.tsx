'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Download } from 'lucide-react';
import { civilLabel, lisbonDay } from '@/services/clinic-date';
import { API_URL } from '@/services/api';

type Stats = ReturnType<
  typeof import('../../../../../server/src/appointments/report').report
> & { unread: number };
type Visit = Stats['operation']['remaining'][number];
const euro = new Intl.NumberFormat('pt-PT', {
  style: 'currency',
  currency: 'EUR',
});
const money = (n: number | null) => (n == null ? '—' : euro.format(n));
const month = (s: string) =>
  civilLabel(s.slice(0, 7) + '-01', { month: 'long', year: 'numeric' });
const href = (v: Visit) =>
  '/admin/agenda?marcacao=' + encodeURIComponent(v.id || '');
function Daily({ stats: s }: { stats: Stats }) {
  const op = s.operation,
    n = op.next;
  return (
    <section className="daily">
      <div className="nextVisit">
        <h2>Próximo atendimento</h2>
        {n ? (
          <Link href={href(n)}>
            <time>{n.time}</time>
            <span>
              {n.customerName && (
                <strong className="block">{n.customerName}</strong>
              )}
              {n.day === op.day
                ? 'Hoje'
                : civilLabel(n.day, {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}{' '}
              · {n.isReturn ? 'Retorno · ' : ''}
              {n.service}
            </span>
            <ArrowUpRight />
          </Link>
        ) : (
          <p>Sem marcações confirmadas para as próximas horas ou dias.</p>
        )}
        <Link className="dayFacts" href="/admin/agenda">
          <span>
            <b>{op.today}</b>Marcações de hoje
          </span>
          <span>
            <b>{op.completed}</b>Concluídas
          </span>
          <span>
            <b>{op.remaining.length}</b>Por concluir
          </span>
        </Link>
      </div>
      <nav aria-label="A tratar">
        <Link href="/admin/solicitacoes">
          Pedidos pendentes <b>{op.pending}</b>
        </Link>
        <Link href="/admin/mensagens">
          Mensagens por ler <b>{s.unread}</b>
        </Link>
        <Link
          href={
            op.overdueReturns.length
              ? href(op.overdueReturns[0])
              : op.pendingReturns
                ? '/admin/solicitacoes'
                : '/admin/agenda'
          }
        >
          Retornos a verificar{' '}
          <b>{op.pendingReturns + op.overdueReturns.length}</b>
        </Link>
        {(op.pendingReturns > 0 || op.overdueReturns.length > 0) && (
          <p>
            {op.pendingReturns} por confirmar · {op.overdueReturns.length} sem
            conclusão após a hora de fim
          </p>
        )}
      </nav>
      {!!op.remaining.length && (
        <details>
          <summary>
            Agenda de hoje · por concluir ({op.remaining.length})
          </summary>
          {op.remaining.map((v) => (
            <Link key={v.id} href={href(v)}>
              {v.time} · {v.customerName && v.customerName + ' · '}
              {v.isReturn ? 'Retorno · ' : ''}
              {v.service}
            </Link>
          ))}
        </details>
      )}
      {op.overdueReturns.length > 1 && (
        <details>
          <summary>Retornos sem conclusão</summary>
          {op.overdueReturns.map((v) => (
            <Link key={v.id} href={href(v)}>
              {civilLabel(v.day)} · {v.time} · {v.service}
            </Link>
          ))}
        </details>
      )}
    </section>
  );
}
function metrics(s: Stats) {
  return {
    'Faturação registada': money(
      s.completed > s.missing ? s.monthRevenue : null,
    ),
    'Consultas concluídas': s.completed,
    'Clientes únicos': s.unique,
    'Média com valor': money(s.average),
  };
}
function activity(s: Stats) {
  return {
    Marcações: s.monthCount,
    Pendentes: s.pendingCount,
    Cancelamentos: s.cancelled,
    Faltas: s.absent,
    'Retornos ativos ou concluídos': s.returns,
    'Clientes novos': s.unique - s.repeat,
    Recorrentes: s.repeat,
    'Concluídas sem valor': s.missing,
  };
}
function exportCsv(s: Stats) {
  const rows = [
    ['Mês', s.date.slice(0, 7)],
    ...Object.entries(metrics(s)),
    ...Object.entries(activity(s)),
    [
      'Período ou combinação',
      'Consultas concluídas',
      'Com valor',
      'Faturação registada (€)',
    ],
    ...[...s.trend, ...s.groups].map((g) => [
      g.name,
      g.count,
      g.priced,
      g.priced ? g.value.toFixed(2).replace('.', ',') : '',
    ]),
    ['Serviço', 'Marcações que incluem o serviço'],
    ...s.demand.map((item) => [item.name, item.count]),
    ['Início da hora', 'Marcações não canceladas'],
    ...s.hours.map((g) => [g.hour, g.count]),
  ];
  const csv = rows
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            String(v)
              .replace(/^([\s]*[=+@-])/, "'$1")
              .replaceAll('"', '""') +
            '"',
        )
        .join(';'),
    )
    .join('\r\n');
  const a = document.createElement('a');
  a.download = 'sublime-pes-' + s.date.slice(0, 7) + '.csv';
  a.href = URL.createObjectURL(
    new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function Performance({ s }: { s: Stats }) {
  const { days, current, previous } = s.comparison;
  return (
    <>
      <h2>Desempenho · {month(s.date)}</h2>
      <dl className="primaryStats">
        {Object.entries(metrics(s)).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p>
        Valores cobrados em consultas concluídas. Não confirmam pagamentos. O
        traço indica ausência de valor.
      </p>
      {s.missing > 0 && (
        <p className="warning">
          {s.missing === 1
            ? '1 consulta sem valor registado'
            : s.missing + ' consultas sem valor registado'}{' '}
          ·{' '}
          <Link href="/admin/solicitacoes?estado=COMPLETED">
            Consultar concluídas
          </Link>
        </p>
      )}
      {days > 0 && (
        <p className="contrastLine">
          Dias 1 a {days} de {month(current.name)} face a {month(previous.name)}{' '}
          · {current.count} vs. {previous.count} consultas.{' '}
          {current.priced && previous.priced
            ? 'Variação da faturação registada de ' +
              money(current.value - previous.value) +
              '.'
            : 'Faltam valores para comparar a faturação.'}
        </p>
      )}
    </>
  );
}
function Analysis({ s }: { s: Stats }) {
  return (
    <>
      <h2>Consultas concluídas e faturação registada (€) em seis meses</h2>
      {s.trend.some((g) => g.count) ? (
        <div className="trend">
          {s.trend.map((g) => (
            <div key={g.name}>
              <span>
                {civilLabel(g.name + '-01', {
                  month: 'short',
                  year: '2-digit',
                })}
              </span>
              <i aria-hidden>
                <i
                  style={{
                    width:
                      (g.value /
                        Math.max(0.01, ...s.trend.map((g) => g.value))) *
                        100 +
                      '%',
                  }}
                />
              </i>
              <b>{money(g.priced ? g.value : null)}</b>
              <small>
                {g.count} {g.count === 1 ? 'consulta' : 'consultas'}
              </small>
            </div>
          ))}
        </div>
      ) : (
        <p>Sem consultas concluídas nestes meses.</p>
      )}

      <h2>Atividade do mês</h2>
      <dl>
        {Object.entries(activity(s)).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p>
        Clientes novos tiveram a primeira consulta concluída neste mês. Os
        recorrentes já tinham uma consulta concluída antes deste mês. Retornos
        excluem cancelamentos.
      </p>
      <h2>Faturação por período</h2>
      <dl>
        {Object.entries({
          'Dia escolhido': money(s.dayPriced ? s.todayRevenue : null),
          'Semana de segunda a domingo': money(
            s.weekPriced ? s.weekRevenue : null,
          ),
        }).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <h2>Serviços mais procurados</h2>
      <p>Marcações que incluem cada serviço, excluindo cancelamentos.</p>
      {s.demand.length ? (
        s.demand.map((item) => (
          <div className="breakdown" key={item.name}>
            <strong>{item.name}</strong>
            <span>
              {item.count} {item.count === 1 ? 'marcação' : 'marcações'}
            </span>
          </div>
        ))
      ) : (
        <p>Sem marcações no período.</p>
      )}
      <h2>Faturação por serviço ou combinação</h2>
      <p>
        O valor de uma consulta com vários serviços pertence à combinação
        completa.
      </p>
      {!s.groups.length && <p>Sem consultas concluídas neste mês.</p>}
      {s.groups.map((g) => (
        <div className="breakdown" key={g.name}>
          <strong>{g.name}</strong>
          <span>
            {g.count} {g.count === 1 ? 'consulta' : 'consultas'} · {g.priced}{' '}
            com valor
          </span>
          <b>{money(g.priced ? g.value : null)}</b>
        </div>
      ))}
      <h2>Horas mais procuradas</h2>
      <p>Marcações por hora de início, sem cancelamentos. Hora de Lisboa.</p>
      {s.hours.length ? (
        s.hours.map((h) => (
          <div className="hour" key={h.hour}>
            <time>{h.hour}</time>
            <span>
              <i style={{ width: (h.count / s.hours[0].count) * 100 + '%' }} />
            </span>
            <b>{h.count}</b>
          </div>
        ))
      ) : (
        <p>Sem marcações neste período.</p>
      )}
      <button className="export" onClick={() => exportCsv(s)}>
        <Download size={18} />
        Exportar relatório mensal (CSV)
      </button>
    </>
  );
}
export default function Dashboard() {
  const [s, set] = useState<Stats | null>(null),
    [error, fail] = useState(false),
    [filter, change] = useState(''),
    [retry, repeat] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let busy = false;
    async function load() {
      if (document.hidden || busy) return;
      busy = true;
      try {
        const res = await fetch(
          API_URL +
            '/appointments/dashboard/stats?date=' +
            (filter || lisbonDay()),
          {
            signal: controller.signal,
            cache: 'no-store',
            headers: {
              Authorization: 'Bearer ' + localStorage.getItem('admin_token'),
            },
          },
        );
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!controller.signal.aborted) {
          set(data);
          fail(false);
        }
      } catch {
        if (!controller.signal.aborted) fail(true);
      } finally {
        busy = false;
      }
    }
    void load();
    const timer = setInterval(load, 60000);
    document.addEventListener('visibilitychange', load);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', load);
    };
  }, [filter, retry]);
  return (
    <main className="management">
      <div className="dashHead">
        <div>
          <p className="dateLabel">
            {civilLabel(lisbonDay(), {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </p>
          <h1>Visão geral</h1>
        </div>
        <Link href="/admin/agenda">
          Abrir agenda <ArrowUpRight size={18} />
        </Link>
      </div>
      {error ? (
        <p role="alert">
          Não foi possível atualizar o painel.{' '}
          <button
            className="underline"
            onClick={() => {
              fail(false);
              repeat(retry + 1);
            }}
          >
            Tentar novamente
          </button>
        </p>
      ) : !s ? (
        <p role="status">A carregar o painel…</p>
      ) : (
        <>
          <Daily stats={s} />
          <section className="report">
            <div className="period">
              <label>
                Data de referência
                <input
                  type="date"
                  value={filter || s.date}
                  onChange={(e) => change(e.target.value)}
                />
              </label>
              <button className="underline" onClick={() => change('')}>
                Hoje
              </button>
            </div>
            {(filter || lisbonDay()) !== s.date ? (
              <p role="status">A atualizar…</p>
            ) : (
              <Performance s={s} />
            )}
            <details className="fullReport">
              <summary>Relatório completo</summary>
              {(filter || lisbonDay()) === s.date && <Analysis s={s} />}
            </details>
          </section>
        </>
      )}
    </main>
  );
}
