import { Illustration } from '@/components/illustration';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, MapPin, ArrowUpRight } from 'lucide-react';

import { mapUrl } from '@/components/site-footer';
function Branch() {
  return (
    <svg
      className="sprig"
      viewBox="0 0 220 420"
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
    >
      <path d="M10 420 Q154 288 139 98" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g
          key={i}
          transform={`translate(${[56, 92, 116, 132, 140][i]} ${[370, 314, 258, 202, 146][i]}) rotate(${30 - i * 8})`}
        >
          <path d="M0 0Q-59 -27 -66 -99Q-18 -83 0 0Q-47 -34 -66 -99M0 -24Q12 -91 65 -112Q53 -42 0 -24Q45 -69 65 -112" />
        </g>
      ))}
      <path d="M140 99Q109 56 136 3Q163 61 140 99L136 3" />
    </svg>
  );
}
export default function HomePage() {
  return (
    <main>
      <section className="hero">
        <div className="wrap intro">
          <div className="hello">
            <p className="eyebrow">Podologia em Albufeira</p>
            <h1>
              Saúde e beleza
              <br />
              <em>para os seus pés.</em>
            </h1>
            <p>
              Da avaliação de uma unha encravada à escolha do verniz. Marque o
              seu atendimento com Roseli, em Montechoro.
            </p>
            <div className="actions">
              <Link className="cta" href="/agendamento">
                Agendar agora <ArrowRight size={19} />
              </Link>
              <Link className="textlink" href="/sobre">
                Sobre a Roseli
              </Link>
            </div>
          </div>
          <div className="portrait">
            <Branch />
            <Image
              src="/roseli.jpg"
              alt="Roseli, profissional da Sublime Pés, com os instrumentos de podologia"
              priority
              fill
              sizes="(max-width:760px) 85vw, 480px"
            />
            <Link href="/sobre" className="seal" aria-label="Conheça Roseli">
              <svg viewBox="0 0 120 120" aria-hidden>
                <defs>
                  <path
                    id="circle"
                    d="M60,60m-45,0a45,45 0 1,1 90,0a45,45 0 1,1 -90,0"
                  />
                </defs>
                <text>
                  <textPath href="#circle" textLength="280">
                    SUBLIME PÉS ✦ ALBUFEIRA ✦{' '}
                  </textPath>
                </text>
              </svg>
              <ArrowUpRight strokeWidth={1.15} size={42} />
            </Link>
          </div>
        </div>
      </section>
      <section className="moments wrap">
        <p className="eyebrow">Os nossos serviços</p>
        <h2>
          Um momento <em>para si</em>
        </h2>
        <div>
          {[
            [
              'podologia',
              'Podologia',
              'Avaliação das unhas e da pele dos pés, com cuidados para aliviar o desconforto ao caminhar.',
            ],
            [
              'spa',
              'Bem-estar',
              'A pressão localizada da reflexologia podal ou o banho morno e a massagem do SPA dos pés.',
            ],
            [
              'manicure',
              'Estética',
              'Manicure e pedicure com verniz gel, da preparação das unhas ao acabamento na cor que escolher.',
            ],
          ].map(([kind, title, text]) => (
            <article key={kind}>
              <Illustration kind={kind} full />
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
        <Link href="/agendamento" className="textlink">
          Ver preços e horários <ArrowRight size={18} />
        </Link>
        <Branch />
      </section>
      <div className="location">
        <div className="wrap">
          <a href={mapUrl}>
            <MapPin size={18} /> Rua Mouzinho de Albuquerque, Loja D{' '}
            <span>· Albufeira</span>
          </a>
        </div>
      </div>
    </main>
  );
}
