import { LayeredArt } from '@/components/layered-art';
import { Botanical } from '@/components/botanical';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, MapPin } from 'lucide-react';

import { PriceBranch } from '@/components/price-branch';
import { mapUrl } from '@/components/site-footer';
export default function HomePage() {
  return (
    <main className="home">
      <Botanical />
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
            <Image
              src="/roseli.jpg"
              alt="Roseli, profissional da Sublime Pés, com os instrumentos de podologia"
              priority
              fill
              sizes="(max-width:760px) 85vw, 480px"
            />
          </div>
        </div>
      </section>
      <PriceBranch />
      <section className="moments wrap">
        <h2>
          Um momento <em>para si</em>
        </h2>
        <div>
          {[
            [
              'podologia',
              'Podologia',
              'Cuidado das unhas e da pele, a pensar no conforto de cada passo.',
            ],
            [
              'spa',
              'Bem-estar',
              'Pressão suave na planta dos pés ou um banho morno seguido de massagem.',
            ],
            [
              'manicure',
              'Estética',
              'Manicure e pedicure com verniz gel, na cor que mais gosta de usar.',
            ],
          ].map(([kind, title, text]) => (
            <article key={kind}>
              <LayeredArt kind={kind} />
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
        <Link href="/agendamento" className="textlink">
          Escolher um horário <ArrowRight size={18} />
        </Link>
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
