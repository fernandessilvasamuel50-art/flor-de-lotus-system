'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { CalendarDays, Menu, X, UserRound } from 'lucide-react';

export function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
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
    <header
      className="topbar"
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false);
      }}
    >
      <div className="wrap bar">
        <Link href="/" className="wordmark" onClick={() => setOpen(false)}>
          <Image src="/logo.png" width={52} height={52} alt="" />
          Sublime Pés
        </Link>
        <nav
          id="navigation"
          className={open ? 'expanded' : ''}
          aria-label="Principal"
          onClick={() => setOpen(false)}
        >
          {[
            ['/', 'Início'],
            ['/#servicos', 'Serviços'],
            ['/sobre', 'Sobre'],
            ['#contactos', 'Contactos'],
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
          <Link
            className="profile"
            aria-label={signed ? 'Minha conta' : 'Entrar'}
            href={signed ? '/cliente/painel' : '/cliente/login'}
            onClick={() => setOpen(false)}
          >
            <UserRound size={19} />
            <span>{signed ? 'Minha conta' : 'Entrar'}</span>
          </Link>
          {path !== '/agendamento' && (
            <Link
              className="cta"
              href="/agendamento"
              onClick={() => setOpen(false)}
            >
              <CalendarDays size={17} />
              Agendar
            </Link>
          )}
          <button
            className="mobileMenu"
            aria-label={open ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={open}
            aria-controls="navigation"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
