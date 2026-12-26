'use client';

import type { Service } from '@/services/services';
import { Illustration } from './illustration';
import { Check, Leaf } from 'lucide-react';
const items = [
  {
    name: 'podologia',
    text: 'Avaliação e cuidado de calosidades, unhas encravadas e outras alterações dos pés.',
  },
  {
    name: 'reflexologia',
    text: 'Massagem com pressão em pontos específicos da planta do pé.',
  },
  {
    name: 'spa',
    text: 'Banho morno, esfoliação e massagem dos pés.',
  },
  {
    name: 'pedicure',
    text: 'Preparação das unhas dos pés e aplicação de verniz gel.',
  },
  {
    name: 'manicure',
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
  selected: boolean;
  toggle: () => void;
}) {
  const item = items[rank(s)];

  const body = (
    <>
      <span className="lineIcon">
        {item ? <Illustration kind={item.name} /> : <Leaf />}
      </span>
      <span className="serviceCopy">
        <strong>{s.name.trim()}</strong>
        <small>
          {s.description?.trim() || item?.text}
          {s.requiresImage && ' Inclua uma foto no pedido.'}
        </small>
      </span>
      <span className="cost">
        {price(s)}
        <small>{s.durationMinutes} min</small>
      </span>
      <span className="tick">{selected && <Check size={16} />}</span>
    </>
  );
  return (
    <button
      type="button"
      className="treatment"
      aria-pressed={selected}
      onClick={toggle}
    >
      {body}
    </button>
  );
}
