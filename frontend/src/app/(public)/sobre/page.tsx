'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
const albums = [
  ['Formação', 'diploma', 3],
  ['Podologia · antes e depois', 'podologia', 2],
  ['Pedicure com verniz gel', 'pedicure', 2],
  ['Manicure com verniz gel', 'manicure', 2],
] as const;
export default function Sobre() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [photo, setPhoto] = useState({ src: '', alt: '' });
  return (
    <main className="wrap">
      <section className="about">
        <div>
          <p className="eyebrow">Sobre a Sublime Pés</p>
          <h1>
            Conheça <em>a Roseli.</em>
          </h1>
          <p>
            É a Roseli quem a recebe em Montechoro, Albufeira. Na Sublime Pés,
            trata de unhas e calosidades e faz também reflexologia, spa dos pés,
            manicure e pedicure.
          </p>
          <p>
            Se sentir dor ou tiver dúvidas sobre o tratamento, conte à Roseli o
            que se passa antes de marcar. O valor da consulta de podologia
            depende da avaliação.
          </p>
          <div className="actions">
            <Link className="cta" href="/agendamento">
              Agendar <ArrowRight size={18} />
            </Link>
            <a className="textlink" href="https://wa.me/351922296253">
              Falar no WhatsApp
            </a>
          </div>
        </div>
        <Image
          src="/roseli.jpg"
          width={775}
          height={1087}
          priority
          alt="Roseli na Sublime Pés"
        />
      </section>
      <section className="gallery">
        <h2>Formação e resultados</h2>
        {albums.map(([name, slug, n]) => (
          <details key={slug}>
            <summary>{name}</summary>
            <div className="grid grid-cols-2 gap-4 mt-5 md:grid-cols-3">
              {Array.from({ length: n }, (_, i) => {
                const src = '/' + slug + '-' + (i + 1) + '.jpg',
                  alt = name + ' ' + (i + 1);
                return (
                  <button
                    key={src}
                    onClick={() => {
                      setPhoto({ src, alt });
                      dialog.current?.showModal();
                    }}
                  >
                    <Image width={420} height={380} src={src} alt={alt} />
                  </button>
                );
              })}
            </div>
          </details>
        ))}
        <dialog
          ref={dialog}
          onClick={() => dialog.current?.close()}
          aria-label="Fotografia ampliada"
        >
          {photo.src && (
            <Image src={photo.src} alt={photo.alt} width={960} height={900} />
          )}
          <button className="cta" onClick={() => dialog.current?.close()}>
            <X size={16} />
            Fechar
          </button>
        </dialog>
      </section>
    </main>
  );
}
