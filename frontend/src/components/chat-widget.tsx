'use client';

import { ArrowUpRight, MessageCircle, Send, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  getCustomerConversation,
  markCustomerMessagesAsRead,
  sendCustomerMessage,
  type ChatMessage,
} from '@/services/messages';

const messagesPath = '/cliente/painel/mensagens';
const subscribe = (notify: () => void) => {
  window.addEventListener('storage', notify);
  return () => window.removeEventListener('storage', notify);
};
const session = () => {
  if (!localStorage.getItem('customer_token')) return null;
  try {
    return (
      (JSON.parse(localStorage.getItem('customer_data') || '{}')
        .id as string) || 'signed'
    );
  } catch {
    return null;
  }
};

export function ChatWidget({ booking = false }: { booking?: boolean }) {
  const path = usePathname() || '/';
  if (path === messagesPath || (path === '/agendamento' && !booking))
    return null;
  return <SessionChat key={path} path={path} />;
}

function SessionChat({ path }: { path: string }) {
  const userId = useSyncExternalStore(subscribe, session, () => null);
  if (!userId && (path === '/' || path === '/sobre'))
    return (
      <div className="messenger">
        <Link
          className="chatIcon"
          aria-label="Entrar para falar com a Roseli"
          href={'/cliente/login?redirect=' + encodeURIComponent(messagesPath)}
        >
          <MessageCircle />
        </Link>
      </div>
    );
  return <Chat key={userId || 'guest'} signed={!!userId} path={path} />;
}

function Chat({ signed, path }: { signed: boolean; path: string }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState('');
  const [offline, setOffline] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const history = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const revision = useRef(0);
  const last = messages.at(-1)?.id;
  const login =
    '/cliente/login?redirect=' +
    encodeURIComponent(path === '/agendamento' ? path : messagesPath);
  useEffect(() => {
    if (!signed) return;
    let active = true,
      busy = false;
    async function sync() {
      if (document.hidden || busy) return;
      busy = true;
      const request = revision.current;
      try {
        const data = await getCustomerConversation();
        if (!active || request !== revision.current) return;
        setOffline(false);
        setUnread(data.unreadCount);
        if (open) {
          setMessages(data.messages.slice(-30));
          if (data.unreadCount && !document.hidden) {
            await markCustomerMessagesAsRead();
            if (active) setUnread(0);
          }
        }
      } catch {
        if (active) setOffline(true);
      } finally {
        busy = false;
      }
    }
    sync();
    const poll = setInterval(sync, open ? 10000 : 60000);
    document.addEventListener('visibilitychange', sync);
    return () => {
      active = false;
      clearInterval(poll);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [open, signed]);
  useEffect(() => {
    if (!open) return;
    input.current?.focus({ preventScroll: true });
    const v = window.visualViewport;
    if (!v) return;
    const fit = () => {
      document.documentElement.style.setProperty(
        '--chatHeight',
        v.height + 'px',
      );
      document.documentElement.style.setProperty(
        '--keyboard',
        Math.max(0, innerHeight - v.height - v.offsetTop) + 'px',
      );
    };
    fit();
    v.addEventListener('resize', fit);
    v.addEventListener('scroll', fit);
    return () => {
      v.removeEventListener('resize', fit);
      v.removeEventListener('scroll', fit);
    };
  }, [open]);
  useEffect(() => {
    const el = history.current;
    if (open && el) el.scrollTop = el.scrollHeight;
  }, [last, open]);
  function close() {
    setOpen(false);
    launcher.current?.focus({ preventScroll: true });
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    if (!signed) {
      window.open(
        'https://wa.me/351922296253?text=' + encodeURIComponent(text),
        '_blank',
        'noopener,noreferrer',
      );
      return;
    }
    setSending(true);
    setError('');
    try {
      const sent = await sendCustomerMessage(text);
      revision.current++;
      setMessages((prev) =>
        prev.some((m) => m.id === sent.id) ? prev : [...prev.slice(-29), sent],
      );
      setDraft('');
      setOffline(false);
    } catch {
      setError(
        'Não foi possível enviar. A sua mensagem ficou aqui para tentar de novo.',
      );
    } finally {
      setSending(false);
      input.current?.focus({ preventScroll: true });
    }
  }
  return (
    <div
      className="messenger"
      onKeyDown={(e) => {
        if (e.key === 'Escape') close();
      }}
    >
      {open && (
        <section
          className="flyout"
          role="dialog"
          aria-label="Falar com a Roseli"
        >
          <header>
            <Image src="/roseli.jpg" width={44} height={44} alt="" />
            <div>
              <strong>Roseli</strong>
              <span>Sublime Pés</span>
            </div>
            {signed && (
              <Link
                href={messagesPath}
                aria-label="Abrir conversa completa"
                title="Abrir conversa completa"
              >
                <ArrowUpRight />
              </Link>
            )}
            <button aria-label="Fechar conversa" onClick={close}>
              <X />
            </button>
          </header>
          <div className="history" ref={history} role="log" aria-live="polite">
            {!signed ? (
              <p>
                Escreva a sua dúvida e continue no WhatsApp. Para conversar aqui
                e guardar o histórico,{' '}
                <Link href={login}>entre na sua conta</Link>.
              </p>
            ) : messages.length ? (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={m.senderType === 'CUSTOMER' ? 'mine' : 'theirs'}
                >
                  {m.content}
                  <time dateTime={m.createdAt}>
                    {new Date(m.createdAt).toLocaleString('pt-PT', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </time>
                </div>
              ))
            ) : (
              <p>
                Tem dúvidas sobre um serviço ou horário? Deixe uma mensagem para
                a Roseli.
              </p>
            )}
          </div>
          {signed && offline && (
            <p role="alert">
              Não foi possível atualizar a conversa.{' '}
              <Link href={login}>Voltar a entrar</Link>
            </p>
          )}
          {error && <p role="alert">{error}</p>}
          <form onSubmit={submit}>
            <textarea
              ref={input}
              aria-label="Mensagem para Roseli"
              placeholder="Escreva uma mensagem…"
              rows={2}
              maxLength={2000}
              readOnly={sending}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (
                  signed &&
                  e.key === 'Enter' &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
            />
            <button
              type="submit"
              disabled={!draft.trim() || sending}
              aria-label={signed ? 'Enviar mensagem' : 'Continuar no WhatsApp'}
            >
              {signed ? (
                <Send size={19} />
              ) : (
                <>
                  WhatsApp <ArrowUpRight size={16} />
                </>
              )}
            </button>
          </form>
          {signed && (
            <Link className="fullChat" href={messagesPath}>
              Ver todas as mensagens
            </Link>
          )}
        </section>
      )}
      <button
        className="chatIcon"
        ref={launcher}
        aria-label={open ? 'Minimizar conversa' : 'Falar com a Roseli'}
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
      >
        {open ? <X /> : <MessageCircle />}
        {!open && unread > 0 && <b>{unread}</b>}
      </button>
    </div>
  );
}
