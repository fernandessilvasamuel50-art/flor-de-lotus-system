'use client';
import { useEffect, useState } from 'react';
import { getServices, type Service } from '@/services/services';
import {
  ArrowUpRight,
  Footprints,
  Flower2,
  Hand,
  Paintbrush,
  Shell,
  Leaf,
  Check,
} from 'lucide-react';
import Link from 'next/link';

const items = [
  {
    name: 'podologia',
    Icon: Footprints,
    text: 'Avaliação e cuidado de calosidades, unhas encravadas e outras alterações dos pés.',
  },
  {
    name: 'reflexologia',
    Icon: Shell,
    text: 'Massagem com pressão em pontos específicos da planta do pé.',
  },
  {
    name: 'spa',
    Icon: Flower2,
    text: 'Banho morno, esfoliação e massagem dos pés.',
  },
  {
    name: 'pedicure',
    Icon: Paintbrush,
    text: 'Preparação das unhas dos pés e aplicação de verniz gel.',
  },
  {
    name: 'manicure',
    Icon: Hand,
    text: 'Cuidado das cutículas e acabamento em verniz gel nas mãos.',
  },
];
const rank = (s: Service) => {
  const i = items.findIndex((x) => s.name.toLowerCase().includes(x.name));
  return i < 0 ? items.length : i;
};
export const sorted = (s: Service[]) =>
  [...s].sort((a, b) => rank(a) - rank(b));
export function price(s: Service) {
  return (
    s.priceText?.trim().replace(/^por avaliação$/i, 'Sob avaliação') ||
    (s.price != null
      ? Number(s.price).toLocaleString('pt-PT') + ' €'
      : 'Sob avaliação')
  );
}
export function Treatment({
  service: s,
  selected,
  toggle,
}: {
  service: Service;
  selected?: boolean;
  toggle?: () => void;
}) {
  const item = items[rank(s)];
  const Icon = item?.Icon || Leaf;
  const body = (
    <>
      <span className="lineIcon">
        <Icon strokeWidth={1.35} />
      </span>
      <span className="serviceCopy">
        <strong>{s.name.trim()}</strong>
        <small>
          {item?.text || s.description}
          {s.requiresImage && ' Inclua uma foto no pedido.'}
        </small>
      </span>
      <span className="cost">
        {price(s)}
        <small>{s.durationMinutes} min</small>
      </span>
      {toggle ? (
        <span className="tick">{selected && <Check size={16} />}</span>
      ) : (
        <ArrowUpRight className="out" />
      )}
    </>
  );
  return toggle ? (
    <button
      type="button"
      className="treatment"
      aria-pressed={selected}
      onClick={toggle}
    >
      {body}
    </button>
  ) : (
    <Link
      className="treatment"
      href={'/agendamento?servico=' + encodeURIComponent(s.id)}
    >
      {body}
    </Link>
  );
}
export function Treatments() {
  const [list, setList] = useState<Service[] | null>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    getServices()
      .then((s) => {
        if (active) setList(sorted(s));
      })
      .catch(() => {
        if (active) setList([]);
      });
    return () => {
      active = false;
    };
  }, [retry]);
  return (
    <section id="servicos" className="wrap offerings">
      <div>
        <p className="eyebrow">Serviços</p>
        <h2>
          Escolha o seu
          <br />
          <em>cuidado.</em>
        </h2>
        <p>
          Selecione um serviço para ver os horários. Pode combinar vários na
          mesma visita.
        </p>
      </div>
      <div>
        {list === null ? (
          <p role="status">A consultar serviços…</p>
        ) : list.length ? (
          list.map((s) => <Treatment key={s.id} service={s} />)
        ) : (
          <p>
            Serviços indisponíveis.{' '}
            <button
              className="underline"
              onClick={() => {
                setList(null);
                setRetry(retry + 1);
              }}
            >
              Tentar novamente
            </button>{' '}
            ou{' '}
            <a className="underline" href="https://wa.me/351922296253">
              falar pelo WhatsApp
            </a>
            .
          </p>
        )}
      </div>
    </section>
  );
}
