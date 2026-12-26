'use client';

/* eslint-disable react-hooks/set-state-in-effect */

import './admin.css';
import Image from 'next/image';
import {
  LayoutDashboard,
  CalendarDays,
  ClipboardList,
  MessagesSquare,
  Store,
  LogOut,
  ArrowUpRight,
  Menu,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getAdminMe } from '@/services/admin-auth';
import { listAdminConversations } from '@/services/messages';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [menu, setMenu] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === '/admin/login';

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [unreadMessages, setUnreadMessages] = useState(0);

  useEffect(() => {
    let active = true;
    if (isLoginPage) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    getAdminMe()
      .then(() => {
        if (active) setIsAuthenticated(true);
      })
      .catch(() => {
        if (active) {
          setIsAuthenticated(false);
          router.replace(
            window.location.pathname === '/admin/mensagens'
              ? '/admin/login?next=mensagens'
              : '/admin/login',
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [router, isLoginPage]);

  useEffect(() => {
    if (!isAuthenticated || isLoginPage) return;

    function loadUnreadMessages() {
      listAdminConversations()
        .then((data) => setUnreadMessages(data.unreadCount))
        .catch(() => setUnreadMessages(0));
    }

    loadUnreadMessages();

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadUnreadMessages();
      }
    }, 10000);

    return () => window.clearInterval(interval);
  }, [isAuthenticated, isLoginPage]);

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_data');
    router.push('/admin/login');
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F5F1]">
        <p className="text-[#7A624D]">Carregando...</p>
      </div>
    );
  }

  if (!isAuthenticated && !isLoginPage) {
    return null;
  }

  if (isLoginPage) return <div className="studio adminLogin">{children}</div>;
  const pages = [
    ['dashboard', 'Visão geral', LayoutDashboard],
    ['agenda', 'Agenda', CalendarDays],
    ['solicitacoes', 'Solicitações', ClipboardList],
    ['mensagens', 'Mensagens', MessagesSquare],
    ['meu-negocio', 'Meu negócio', Store],
  ] as const;
  return (
    <div
      className="studio desk"
      onKeyDown={(e) => {
        if (e.key === 'Escape') setMenu(false);
      }}
    >
      <aside className="side">
        <div className="sideTop">
          <Link href="/admin/dashboard" onClick={() => setMenu(false)}>
            <Image src="/logo.png" alt="" width={44} height={44} />
            Sublime Pés
          </Link>
          <button
            aria-label={menu ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={menu}
            aria-controls="adminnav"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
        <nav
          id="adminnav"
          aria-label="Administração"
          className={menu ? 'opened' : ''}
          onClick={() => setMenu(false)}
        >
          <p>Gestão do espaço</p>
          {pages.map(([slug, title, Icon]) => (
            <Link
              key={slug}
              aria-current={pathname === '/admin/' + slug ? 'page' : undefined}
              href={'/admin/' + slug}
            >
              <Icon />
              {title}
              {slug === 'mensagens' && unreadMessages > 0 && (
                <b>{unreadMessages}</b>
              )}
            </Link>
          ))}
          <Link href="/" className="viewSite">
            <ArrowUpRight />
            Ver site
          </Link>
          <button onClick={handleLogout}>
            <LogOut />
            Sair
          </button>
        </nav>
      </aside>
      <div className="workspace">{children}</div>
    </div>
  );
}
