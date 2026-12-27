'use client';

import { ChatWidget } from '@/components/chat-widget';
import { Sprout } from '@/components/sprout';
import { API_URL } from '@/services/api';
import {
  ArrowRight,
  ArrowLeft,
  CalendarDays,
  Check,
  Clock3,
  X,
} from 'lucide-react';
import { Treatment, sorted, price } from '@/components/treatments';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { getServices } from '@/services/services';
import { createAppointment, getAvailability } from '@/services/appointments';

type Service = {
  id: string;
  name: string;
  description?: string | null;
  price?: number | null;
  priceText?: string | null;
  durationMinutes: number;
  active: boolean;
  requiresImage?: boolean;
};

type LoggedCustomer = {
  id: string;
  name: string;
  email: string;
  phone: string;
};

export default function AgendamentoPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [allSlots, setAllSlots] = useState<string[]>([]);
  const [selectedTime, setSelectedTime] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');

  // NOVOS ESTADOS PARA UPLOAD E NOTAS
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [notes, setNotes] = useState('');
  const [website, setWebsite] = useState('');

  // ESTADO PARA PREVIEW DE IMAGEM DA GALERIA
  const [expanded, expand] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [step, setStep] = useState(0);
  const [retry, setRetry] = useState(0);
  const [today, setToday] = useState('');
  const needsPhoto = services.some(
    (s) =>
      (s.requiresImage || /^spa dos pés$/i.test(s.name.trim())) &&
      selectedServiceIds.includes(s.id),
  );
  const [successModalOpen, setSuccessModalOpen] = useState(false);

  const [loggedCustomer, setLoggedCustomer] = useState<LoggedCustomer | null>(
    null,
  );
  const [scheduleForAnotherPerson, setScheduleForAnotherPerson] =
    useState(false);

  const [loadingServices, setLoadingServices] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;
    async function loadServices() {
      try {
        const data = await getServices();
        if (!active) return;
        setToday(
          new Intl.DateTimeFormat('sv-SE', {
            timeZone: 'Europe/Lisbon',
          }).format(new Date()),
        );
        setServices(sorted(data));
        const ids = new URLSearchParams(window.location.search).getAll(
          'servico',
        );
        setSelectedServiceIds(
          data.filter((s) => ids.includes(s.id)).map((s) => s.id),
        );
      } catch {
        if (active) setErrorMessage('Não foi possível carregar os serviços.');
      } finally {
        if (active) setLoadingServices(false);
      }
    }

    loadServices();
    return () => {
      active = false;
    };
  }, [retry]);

  useEffect(() => {
    // Hydrate the saved profile after the first client render.
    const frame = requestAnimationFrame(() => {
      const storedCustomer = localStorage.getItem('customer_data');

      if (!storedCustomer) return;

      try {
        const parsedCustomer = JSON.parse(storedCustomer) as LoggedCustomer;
        setLoggedCustomer(parsedCustomer);

        setCustomerName(parsedCustomer.name || '');
        setCustomerPhone(parsedCustomer.phone || '');
        setCustomerEmail(parsedCustomer.email || '');
      } catch {
        localStorage.removeItem('customer_data');
        localStorage.removeItem('customer_token');
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    let active = true;
    async function loadAvailability() {
      if (!selectedDate || selectedServiceIds.length === 0) {
        setAvailableSlots([]);
        setAllSlots([]);
        setSelectedTime('');
        return;
      }

      setLoadingSlots(true);
      setErrorMessage('');

      try {
        const data = await getAvailability(selectedDate, selectedServiceIds);

        if (!active) return;
        const now = new Intl.DateTimeFormat('pt-PT', {
          timeZone: 'Europe/Lisbon',
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23',
        }).format(new Date());
        setAvailableSlots(
          (data.availableSlots || []).filter(
            (t: string) => selectedDate !== today || t > now,
          ),
        );
        setAllSlots(data.allSlots || []);
        setSelectedTime('');
      } catch {
        if (!active) return;
        setErrorMessage('Não foi possível carregar os horários disponíveis.');
        setAvailableSlots([]);
        setAllSlots([]);
      } finally {
        if (active) setLoadingSlots(false);
      }
    }

    loadAvailability();
    return () => {
      active = false;
    };
  }, [selectedDate, selectedServiceIds, today]);

  function toggleGuestBooking(checked: boolean) {
    setScheduleForAnotherPerson(checked);
    setCustomerName(checked ? '' : loggedCustomer?.name || '');
    setCustomerPhone(checked ? '' : loggedCustomer?.phone || '');
    setCustomerEmail(checked ? '' : loggedCustomer?.email || '');
  }

  const selectedServices = useMemo(
    () => services.filter((service) => selectedServiceIds.includes(service.id)),
    [services, selectedServiceIds],
  );

  const totalDuration = useMemo(() => {
    return selectedServices.reduce(
      (total, service) => total + service.durationMinutes,
      0,
    );
  }, [selectedServices]);

  const finalCustomerName = customerName.trim();
  const finalCustomerPhone = customerPhone.trim();
  const finalCustomerEmail = customerEmail.trim();

  function toggleService(serviceId: string) {
    expand(false);
    if (
      services.find((s) => s.id === serviceId)?.requiresImage &&
      selectedServiceIds.includes(serviceId)
    ) {
      setImageFile(null);
      setNotes('');
    }
    setSelectedTime('');
    setErrorMessage('');
    setSelectedServiceIds((current) =>
      current.includes(serviceId)
        ? current.filter((id) => id !== serviceId)
        : [...current, serviceId],
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (
      step !== 2 ||
      submitting ||
      !reviewed ||
      !(e.nativeEvent instanceof SubmitEvent) ||
      e.nativeEvent.submitter?.id !== 'confirm-booking'
    )
      return;
    const now = new Date();
    const day = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Europe/Lisbon',
    }).format(now);
    const clock = new Intl.DateTimeFormat('pt-PT', {
      timeZone: 'Europe/Lisbon',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(now);
    if (selectedDate < day || (selectedDate === day && selectedTime <= clock)) {
      go(1);
      setToday(day);
      setSelectedTime('');
      setAvailableSlots((slots) => slots.filter((t) => t > clock));
      setErrorMessage('Este horário já passou. Escolha outro horário.');
      return;
    }
    setErrorMessage('');
    setSuccessModalOpen(false);

    if (selectedServiceIds.length === 0) {
      setErrorMessage('Selecione pelo menos um serviço.');
      return;
    }

    if (!selectedDate) {
      setErrorMessage('Selecione uma data.');
      return;
    }

    if (!selectedTime) {
      setErrorMessage('Selecione um horário disponível.');
      return;
    }

    if (!finalCustomerName) {
      setErrorMessage('Indique o nome do cliente.');
      return;
    }

    if (!/^\+?\d{7,15}$/.test(finalCustomerPhone.replace(/[\s().-]/g, ''))) {
      setErrorMessage('Verifique o telefone. Indique entre 7 e 15 algarismos.');
      return;
    }

    if (!finalCustomerEmail) {
      setErrorMessage('Informe o email do cliente.');
      return;
    }

    // VALIDAÇÃO: usa requiresImage em vez de nome do serviço
    const requiresImage = selectedServices.some(
      (service) => service.requiresImage === true,
    );

    if (imageFile && imageFile.size > 4 * 1024 * 1024) {
      setErrorMessage('A fotografia deve ter no máximo 4 MB.');
      return;
    }

    if (requiresImage && !imageFile) {
      setErrorMessage(
        'Este serviço exige o envio de uma fotografia para análise.',
      );
      return;
    }

    setSubmitting(true);

    try {
      // UPLOAD REAL
      let imageUrl = '';

      if (needsPhoto && imageFile) {
        const formData = new FormData();
        formData.append('file', imageFile);

        const response = await fetch(`${API_URL}/upload`, {
          method: 'POST',
          body: formData,
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || 'Erro ao enviar imagem.');
        }

        imageUrl = new URL(API_URL + result.url, window.location.origin).href;
      }

      // Criar agendamento com a URL real da imagem
      await createAppointment(
        {
          serviceIds: selectedServiceIds,
          date: selectedDate,
          startTime: selectedTime,
          customerName: finalCustomerName,
          customerPhone: finalCustomerPhone,
          customerEmail: finalCustomerEmail,
          imageUrl,
          notes: needsPhoto ? notes : '',
          website,
        },
        !scheduleForAnotherPerson,
      );

      // ABRIR MODAL DE SUCESSO (em vez da barrinha)
      setSuccessModalOpen(true);
      window.scrollTo(0, 0);

      // Reset dos campos
      setSelectedServiceIds([]);
      setSelectedDate('');
      setAvailableSlots([]);
      setAllSlots([]);
      setSelectedTime('');
      setImageFile(null);
      setNotes('');

      if (loggedCustomer && !scheduleForAnotherPerson) {
        setCustomerName(loggedCustomer.name || '');
        setCustomerPhone(loggedCustomer.phone || '');
        setCustomerEmail(loggedCustomer.email || '');
      } else {
        setCustomerName('');
        setCustomerPhone('');
        setCustomerEmail('');
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Erro ao enviar a solicitação.';
      setErrorMessage(message);
    } finally {
      setSubmitting(false);
    }
  }

  const labels = ['Serviços', 'Data e hora', 'Dados'];
  function go(n: number) {
    expand(false);
    setReviewed(false);
    setStep(n);
    setErrorMessage('');
    window.scrollTo(0, 0);
  }
  const formatDate = (d: string) =>
    new Date(d + 'T12:00:00').toLocaleDateString('pt-PT', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  function chooseDate(d: string) {
    if (d === selectedDate) return;
    setErrorMessage('');
    setSelectedTime('');
    setAllSlots([]);
    setAvailableSlots([]);
    setSelectedDate(d);
  }
  if (successModalOpen)
    return (
      <main className="wrap bookingDone">
        <ChatWidget booking />
        <Check size={48} />
        <h1>Pedido enviado</h1>
        <p>
          A Roseli vai verificar a disponibilidade. Aguarde a confirmação por
          e-mail antes de se deslocar ao espaço.
        </p>
        <Link className="cta" href="/">
          Voltar ao início
        </Link>
      </main>
    );
  return (
    <main className="wrap book">
      <div className="steps">
        <ChatWidget booking />
        <Sprout />
        {labels.map((title, i) => (
          <button
            type="button"
            key={title}
            aria-current={i === step ? 'step' : undefined}
            disabled={i > step || submitting}
            onClick={() => go(i)}
          >
            <b>{i < step ? <Check size={16} /> : i + 1}</b>
            {title}
          </button>
        ))}
      </div>
      <div className="bookingGrid">
        <div>
          <h1>
            {
              [
                'Escolha os serviços',
                'Escolha o horário',
                'Confirme os seus dados',
              ][step]
            }
          </h1>
          {step === 0 && (
            <>
              <p>
                Pode escolher mais de um serviço. Não precisa de criar conta.
              </p>
              {loadingServices ? (
                <p role="status">A consultar serviços…</p>
              ) : services.length ? (
                <div>
                  {services.map((s) => (
                    <div key={s.id}>
                      <Treatment
                        service={s}
                        selected={selectedServiceIds.includes(s.id)}
                        toggle={() => toggleService(s.id)}
                      />
                      {selectedServiceIds.includes(s.id) && (
                        <a
                          className="jumpRecap"
                          href="#booking-summary"
                          onClick={() => expand(true)}
                        >
                          Ver resumo e horários
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div>
                  <p role={errorMessage ? 'alert' : 'status'} className="mb-3">
                    {errorMessage || 'De momento, não há serviços disponíveis.'}
                  </p>
                  <button
                    className="underline"
                    onClick={() => {
                      setLoadingServices(true);
                      setErrorMessage('');
                      setRetry(retry + 1);
                    }}
                  >
                    Tentar novamente
                  </button>{' '}
                  ou{' '}
                  <Link
                    href={
                      loggedCustomer
                        ? '/cliente/painel/mensagens'
                        : '/cliente/login?redirect=%2Fcliente%2Fpainel%2Fmensagens'
                    }
                    className="underline"
                  >
                    {loggedCustomer
                      ? 'falar com a Roseli'
                      : 'entrar para falar com a Roseli'}
                  </Link>
                  .
                </div>
              )}
            </>
          )}
          {step === 1 && (
            <>
              <p>
                Hora de Portugal continental. Os horários riscados estão
                indisponíveis.
              </p>
              <div className="days">
                {Array.from({ length: 10 }, (_, i) => {
                  const date = new Date(today + 'T12:00:00Z');
                  date.setUTCDate(date.getUTCDate() + i);
                  return date;
                })
                  .filter((d) => ![6, 0].includes(d.getUTCDay()))
                  .slice(0, 5)
                  .map((d) => {
                    const key = d.toISOString().slice(0, 10);
                    return (
                      <button
                        key={key}
                        aria-pressed={selectedDate === key}
                        onClick={() => chooseDate(key)}
                      >
                        {d.toLocaleDateString('pt-PT', {
                          weekday: 'short',
                          timeZone: 'UTC',
                        })}
                        <b>{d.getUTCDate()}</b>
                        {d.toLocaleDateString('pt-PT', {
                          month: 'short',
                          timeZone: 'UTC',
                        })}
                      </button>
                    );
                  })}
              </div>
              <label className="field">
                Escolher outra data
                <input
                  type="date"
                  min={today}
                  value={selectedDate}
                  onChange={(e) => chooseDate(e.target.value)}
                />
              </label>
              {selectedDate && (
                <div aria-live="polite">
                  {selectedDate < today ? (
                    'Escolha uma data a partir de hoje.'
                  ) : loadingSlots ? (
                    'A consultar a agenda…'
                  ) : availableSlots.length ? (
                    <div className="slots">
                      {allSlots.map((t) => (
                        <button
                          key={t}
                          disabled={!availableSlots.includes(t)}
                          aria-label={
                            availableSlots.includes(t)
                              ? t
                              : t + ' · indisponível'
                          }
                          aria-pressed={selectedTime === t}
                          onClick={() => {
                            setSelectedTime(t);
                            setErrorMessage('');
                          }}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  ) : (
                    !errorMessage && (
                      <p>
                        Não há horários disponíveis neste dia. Escolha outra
                        data.
                      </p>
                    )
                  )}
                </div>
              )}
            </>
          )}
          {step === 2 && (
            <>
              {loggedCustomer ? (
                <label className="my-6 block">
                  <input
                    type="checkbox"
                    checked={scheduleForAnotherPerson}
                    onChange={(e) => {
                      setReviewed(false);
                      toggleGuestBooking(e.target.checked);
                    }}
                  />{' '}
                  Agendar para outra pessoa
                </label>
              ) : (
                <p>Verifique o telefone e o e-mail antes de enviar.</p>
              )}
              <form
                id="booking"
                onSubmit={handleSubmit}
                onChange={() => setReviewed(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && e.target instanceof HTMLInputElement)
                    e.preventDefault();
                }}
              >
                <input
                  type="text"
                  aria-hidden="true"
                  tabIndex={-1}
                  autoComplete="off"
                  className="sr-only"
                  name="website"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
                <label className="field">
                  Nome
                  <input
                    required
                    autoComplete="name"
                    placeholder="Nome do cliente"
                    readOnly={!!loggedCustomer && !scheduleForAnotherPerson}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                  />
                </label>
                <label className="field">
                  Telefone
                  <input
                    type="tel"
                    required
                    autoComplete="tel"
                    maxLength={24}
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                  />
                  {loggedCustomer && !scheduleForAnotherPerson && (
                    <small>O número indicado vale só para esta marcação.</small>
                  )}
                </label>
                <label className="field">
                  E-mail
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    readOnly={!!loggedCustomer && !scheduleForAnotherPerson}
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                  />
                </label>
                {needsPhoto && (
                  <>
                    <label className="field">
                      Fotografia para avaliação{' '}
                      {selectedServices.some((s) => s.requiresImage)
                        ? '(obrigatória)'
                        : '(opcional)'}{' '}
                      · até 4 MB
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) =>
                          setImageFile(e.target.files?.[0] || null)
                        }
                      />
                      {imageFile && (
                        <small>Fotografia selecionada · {imageFile.name}</small>
                      )}
                    </label>
                    <label className="field">
                      Observações (opcional)
                      <textarea
                        value={notes}
                        rows={3}
                        onChange={(e) => setNotes(e.target.value)}
                      />
                    </label>
                  </>
                )}
              </form>
            </>
          )}
        </div>
        <aside
          hidden={step === 0 && !services.length}
          className="summary"
          id="booking-summary"
          tabIndex={-1}
          data-dock={step === 0 && selectedServices.length > 0}
          data-expanded={expanded}
        >
          {step === 0 && selectedServices.length > 0 && (
            <button
              className="mobileRecap"
              aria-controls="selected-treatments"
              aria-expanded={expanded}
              onClick={() => expand(!expanded)}
            >
              {expanded ? 'Fechar resumo' : 'Ver resumo'} ·{' '}
              {selectedServices.length}{' '}
              {selectedServices.length === 1 ? 'serviço' : 'serviços'} ·{' '}
              {totalDuration} min
            </button>
          )}
          <div id="selected-treatments">
            <p className="eyebrow">A sua marcação</p>
            {!selectedServices.length ? (
              <p>Escolha um serviço para consultar a agenda.</p>
            ) : (
              <>
                {selectedServices.map((s) => (
                  <div key={s.id} className="recap">
                    <span>{s.name}</span>
                    <strong>{price(s)}</strong>
                    {step === 0 && (
                      <button
                        aria-label={'Remover ' + s.name}
                        onClick={() => toggleService(s.id)}
                      >
                        <X size={17} />
                      </button>
                    )}
                  </div>
                ))}
                <p className="flex gap-2 items-center mt-5">
                  <Clock3 size={17} />
                  {totalDuration} minutos
                </p>
                {selectedDate && (
                  <p className="flex gap-2 items-center mt-2">
                    <CalendarDays size={17} />
                    {formatDate(selectedDate)} {selectedTime}
                  </p>
                )}
              </>
            )}
          </div>
          {errorMessage && (
            <p className="mt-4 text-red-800" role="alert">
              {errorMessage}
            </p>
          )}
          {step === 2 ? (
            <div key="confirmation">
              <p className="pendingNote">
                A marcação fica pendente até receber a confirmação da Roseli.
              </p>
              <label className="review">
                <input
                  type="checkbox"
                  disabled={submitting}
                  checked={reviewed}
                  onChange={(e) => setReviewed(e.target.checked)}
                />
                Confirmo os dados e o horário escolhidos.
              </label>
              <button
                id="confirm-booking"
                type="submit"
                form="booking"
                className="cta"
                disabled={submitting || !reviewed}
              >
                {submitting ? 'A enviar…' : 'Confirmar e enviar pedido'}
                <ArrowRight size={18} />
              </button>
            </div>
          ) : (
            <button
              key={step}
              type="button"
              className="cta"
              disabled={
                step === 0
                  ? !selectedServices.length
                  : !selectedTime || loadingSlots || selectedDate < today
              }
              onClick={() => go(step + 1)}
            >
              {step === 0 ? 'Ver horários' : 'Continuar'}
              <ArrowRight size={18} />
            </button>
          )}
          {step > 0 ? (
            <button
              className="back"
              disabled={submitting}
              onClick={() => go(step - 1)}
            >
              <ArrowLeft size={16} /> Voltar
            </button>
          ) : (
            !loggedCustomer && (
              <Link
                className="back"
                href={
                  '/cliente/login?redirect=' +
                  encodeURIComponent(
                    '/agendamento' +
                      (selectedServiceIds.length
                        ? '?servico=' + selectedServiceIds.join('&servico=')
                        : ''),
                  )
                }
              >
                Já tem conta? Entrar
              </Link>
            )
          )}
        </aside>
      </div>
    </main>
  );
}
