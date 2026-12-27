'use client';
import { ChatWidget } from '@/components/chat-widget';
import { Sprout } from '@/components/sprout';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { CalendarDays, UserRound } from 'lucide-react';

export function SiteHeader() {
  const path = usePathname();

  const [signed, setSigned] = useState(false);
  useEffect(() => {
    const sync = () =>
      setSigned(
        Boolean(
          localStorage.getItem('customer_token') &&
          localStorage.getItem('customer_data'),
        ),
      );
    const frame = requestAnimationFrame(sync);
    window.addEventListener('storage', sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('storage', sync);
    };
  }, [path]);
  return (
    <header className="topbar">
      <div className="wrap bar">
        <Link href="/" className="wordmark">
          <Image src="/logo.png" width={52} height={52} alt="" />
          Sublime Pés <Sprout />
        </Link>
        <nav aria-label="Principal">
          {[
            ['/', 'Início'],
            ['/agendamento', 'Agendamentos'],
            ['/sobre', 'Sobre'],
          ].map(([url, title]) => (
            <Link
              key={url}
              href={url}
              aria-current={path === url ? 'page' : undefined}
            >
              {title}
            </Link>
          ))}
        </nav>
        <div className="tools">
          <ChatWidget />
          <Link
            className="profile"
            aria-label={signed ? 'Minha conta' : 'Entrar'}
            href={signed ? '/cliente/painel' : '/cliente/login'}
          >
            <UserRound size={19} />
            <span>{signed ? 'Minha conta' : 'Entrar'}</span>
          </Link>
          {path !== '/agendamento' && (
            <Link className="cta" href="/agendamento">
              <CalendarDays size={17} />
              Agendar
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
