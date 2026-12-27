'use client';
import Link from 'next/link';
import { useEffect, useId, useState } from 'react';
import { getServices, type Service } from '@/services/services';
import { price, sorted } from './treatments';

const blades = [
  'M0 140C36 110 24 57 100 32S228 39 320 2C272 41 305 118 213 138C140 156 74 120 0 140Z',
  'M0 140C52 106 24 39 125 26S242 42 320 7C289 36 292 99 244 123C165 165 100 112 0 140Z',
  'M0 140C28 117 37 38 112 24C183 10 248 46 320 9C259 69 313 124 194 141C123 152 89 117 0 140Z',
];
function Blade({ i }: { i: number }) {
  const id = useId();
  const d = blades[i % 3];
  return (
    <svg aria-hidden="true" viewBox="0 0 320 160" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x1=".12" y1="0" x2=".83" y2="1">
          <stop stopColor="var(--wash)" />
          <stop offset=".55" stopColor="#fff8ec" />
          <stop offset="1" stopColor="var(--wash)" />
        </linearGradient>
        <clipPath id={id + 'clip'}>
          <path d={d} />
        </clipPath>
      </defs>
      <path
        d={d}
        fill={'url(#' + id + ')'}
        stroke="currentColor"
        strokeOpacity=".7"
        strokeWidth="1.3"
      />
      <g clipPath={'url(#' + id + 'clip)'} fill="currentColor">
        <path opacity=".12" d="M0 142 Q45 98 149 114 T320 0L320 160H0Z" />
        <path opacity=".08" d="M0 91Q94 4 203 42T320 0V0H0Z" />
        <path d={d} filter="url(#pigment)" opacity=".16" />
        <g
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          opacity=".65"
        >
          <path d="M0 141 Q46 115 103 122 T243 105 Q273 86 319 6" />
          <path d="M37 123 Q58 108 66 77M55 119 Q73 122 95 131M243 93Q268 89 284 71M269 68Q278 45 270 34M222 104Q253 108 271 91" />
        </g>
      </g>
    </svg>
  );
}
export function PriceBranch() {
  const [services, set] = useState<Service[] | null>(null);
  const [failed, fail] = useState(false);
  useEffect(() => {
    let live = true;
    getServices()
      .then((list) => {
        if (live) set(sorted(list));
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, []);
  return (
    <section className="tariffs wrap" aria-labelledby="tariff-title">
      <h2 id="tariff-title">
        Serviços <em>e preços</em>
      </h2>
      {!!services?.length && (
        <p>Escolha uma folha para consultar os horários.</p>
      )}
      {!services?.length ? (
        <p role="status">
          {failed ? (
            <Link className="underline" href="/agendamento">
              Consultar serviços na agenda
            </Link>
          ) : services ? (
            'Sem serviços disponíveis de momento.'
          ) : (
            'A consultar os preços…'
          )}
        </p>
      ) : (
        <div className="spray" data-full={services.length === 5}>
          <svg
            className="bough"
            aria-hidden="true"
            viewBox="0 0 1000 400"
            preserveAspectRatio="none"
          >
            <defs>
              <filter id="pigment" colorInterpolationFilters="sRGB">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency=".055 .15"
                  numOctaves="3"
                  stitchTiles="stitch"
                />
                <feColorMatrix type="saturate" values="0" />
              </filter>
            </defs>
            <g
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path
                d="M4 223 C252 159 353 186 510 201 S786 238 972 184 Q764 241 510 204 C351 190 250 162 4 223"
                fill="currentColor"
              />
              <path d="M5 223Q32 199 10 156 M107 201Q150 205 170 240 M286 186Q320 177 340 140 M437 195Q480 211 500 248 M613 212Q655 205 670 164" />
              <path
                d="M836 211 Q896 268 960 242 Q919 211 836 211Z M912 200Q962 198 990 143 Q941 150 912 200Z"
                fill="#e6c2a84f"
              />
            </g>
          </svg>
          {services.map((s, i) => (
            <Link
              key={s.id}
              className="priceLeaf"
              href={'/agendamento?servico=' + encodeURIComponent(s.id)}
            >
              <Blade i={i} />
              <span>
                {s.name.trim()}
                <strong>{price(s)}</strong>
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
