'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { getServices, type Service } from '@/services/services';
import { price, sorted } from './treatments';

import { OliveSpray } from './botanical';
import { ArrowUpRight } from 'lucide-react';
export function PriceBranch() {
  const [services, set] = useState<Service[] | null>(null);
  const host = useRef<HTMLElement>(null);
  const [failed, fail] = useState(false);
  useEffect(() => {
    let live = true;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          host.current?.classList.add('appeared');
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    if (host.current) observer.observe(host.current);
    getServices()
      .then((list) => {
        if (live) set(sorted(list));
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
      observer.disconnect();
    };
  }, []);
  return (
    <section ref={host} className="tariffs wrap" aria-labelledby="tariff-title">
      <div className="tariffHeading">
        <h2 id="tariff-title">
          Serviços <em>e preços</em>
        </h2>
        <OliveSpray />
      </div>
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
        <>
          <div className="serviceRates">
            {services.map((s) => (
              <Link
                className="rateCard"
                key={s.id}
                href={'/agendamento?servico=' + encodeURIComponent(s.id)}
              >
                <span className="rateTime">{s.durationMinutes} min</span>
                <strong>{s.name.trim()}</strong>
                <span className="rateValue">
                  {price(s)}
                  <ArrowUpRight size={17} />
                </span>
              </Link>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
