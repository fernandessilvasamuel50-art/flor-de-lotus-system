'use client';

import type { Service } from '@/services/services';
import { Illustration } from './illustration';
import { Check, Leaf } from 'lucide-react';
const items = [
  {
    name: 'podologia',
    text: 'Avaliação das unhas, da pele e das calosidades.',
  },
  {
    name: 'reflexologia',
    text: 'Pressão manual em pontos da planta do pé.',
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
export function selectionPrice(services: Service[]) {
  let cents = 0;
  let hasFixedPrice = false;
  const variable: string[] = [];
  for (const service of services) {
    const label = price(service);
    const exact = label.match(/^(\d+(?:[.,]\d{1,2})?)\s*€$/);
    if (exact) {
      cents += Math.round(Number(exact[1].replace(',', '.')) * 100);
      hasFixedPrice = true;
    } else {
      variable.push(
        service.name.trim() + ' ' + label.toLocaleLowerCase('pt-PT'),
      );
    }
  }
  const fixed = new Intl.NumberFormat('pt-PT', {
    style: 'currency',
    currency: 'EUR',
  }).format(cents / 100);
  return [...(hasFixedPrice ? [fixed] : []), ...variable].join(' + ');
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

  const supplied = (s.description || '')
    .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '')
    .trim();
  let details = supplied;
  if (
    item?.name === 'reflexologia' &&
    supplied.includes('equilíbrio energético')
  ) {
    details =
      'A sessão inclui pressão manual em diferentes zonas dos pés. A reflexologia associa essas zonas a partes do corpo segundo um mapa tradicional. É uma prática de bem-estar e não substitui uma avaliação clínica.';
  } else if (
    item?.name === 'spa' &&
    supplied.includes('relaxamento profundo')
  ) {
    details =
      'O cuidado começa com a higienização e um banho de água morna. Seguem-se a esfoliação da pele e uma massagem dos pés, num momento dedicado ao descanso.';
  }
  const body = (
    <>
      <span className="lineIcon">
        {item ? <Illustration kind={item.name} /> : <Leaf />}
      </span>
      <span className="serviceCopy">
        <strong>{s.name.trim()}</strong>
        <small>
          {item?.text || supplied.split('\n')[0]}
          {s.requiresImage && ' Inclua uma fotografia no pedido.'}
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
    <div className="treatmentRow">
      <button
        type="button"
        className="treatment"
        aria-pressed={selected}
        onClick={toggle}
      >
        {body}
      </button>
      {details && details !== item?.text && (
        <details className="treatmentDetails">
          <summary>
            Detalhes <span className="sr-only">de {s.name}</span>
          </summary>
          <p>{details}</p>
        </details>
      )}
    </div>
  );
}
