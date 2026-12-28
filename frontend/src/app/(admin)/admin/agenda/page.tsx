'use client';
import { VisitActions } from '@/components/visit-actions';

import { useEffect, useState } from 'react';
import { Calendar } from './calendar';
import { civilLabel as formatDateLabel } from '@/services/clinic-date';
import { API_URL } from '@/services/api';
import {
  cancelAppointment,
  deleteAppointment,
  markNoShow,
} from '@/services/admin-appointments';
import { ConfirmModal } from '@/components/confirm-modal';
import { UiToast } from '@/components/ui-toast';

// ✅ TIPO CORRIGIDO com services[] e finalPrice
export type Appointment = {
  originalId?: string | null;
  internalNote?: string | null;
  customerId?: string;
  contactPhone?: string | null;
  id: string;
  appointmentDate: string;
  startTime: string;
  status: string;
  finalPrice?: number | null;
  customer?: {
    name?: string;
    phone?: string;
    email?: string;
  };
  services?: Array<{
    service?: {
      name?: string;
      price?: number | null;
      priceText?: string | null;
    };
  }>;
};

function getStatusLabel(status: string) {
  if (status === 'PENDING') return 'Pendente';
  if (status === 'CONFIRMED') return 'Confirmado';
  if (status === 'RESCHEDULED') return 'Reagendado';
  if (status === 'COMPLETED') return 'Concluído';
  if (status === 'CANCELLED') return 'Cancelado';
  if (status === 'NO_SHOW') return 'Não compareceu';
  return status;
}

function getEventColor(status: string) {
  if (status === 'PENDING') return '#DCCDBE';
  if (status === 'CONFIRMED') return '#BFA58A';
  if (status === 'RESCHEDULED') return '#CDB8A3';
  if (status === 'COMPLETED') return '#A98C72';
  if (status === 'CANCELLED') return '#E7D6C7';
  if (status === 'NO_SHOW') return '#CFC6BC';
  return '#BFA58A';
}

export default function AdminAgendaPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [selectedAppointment, setSelectedAppointment] =
    useState<Appointment | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const [toastOpen, setToastOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error'>('success');

  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalDescription, setModalDescription] = useState('');
  const [modalAction, setModalAction] = useState<null | (() => Promise<void>)>(
    null,
  );
  const [modalLoading, setModalLoading] = useState(false);

  function showToast(message: string, type: 'success' | 'error' = 'success') {
    setToastMessage(message);
    setToastType(type);
    setToastOpen(true);

    setTimeout(() => {
      setToastOpen(false);
    }, 3000);
  }

  function openConfirmModal(
    title: string,
    description: string,
    action: () => Promise<void>,
  ) {
    setModalTitle(title);
    setModalDescription(description);
    setModalAction(() => action);
    setModalOpen(true);
  }

  async function loadAppointments() {
    try {
      const res = await fetch(`${API_URL}/appointments`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('admin_token') || ''}`,
        },
        cache: 'no-store',
      });

      if (!res.ok) {
        throw new Error('Não foi possível carregar as marcações.');
      }

      const data = await res.json();
      setAppointments(data);
      const url = new URL(window.location.href);
      const target = url.searchParams.get('marcacao');
      if (target) {
        const item = data.find((v: Appointment) => v.id === target);
        if (item) {
          setSelectedAppointment(item);
          setDetailOpen(true);
        } else setErrorMessage('A marcação já não está disponível.');
        url.searchParams.delete('marcacao');
        history.replaceState(history.state, '', url);
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Não foi possível carregar as marcações.';
      setErrorMessage(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const initialLoad = requestAnimationFrame(() => {
      void loadAppointments();
    });
    return () => cancelAnimationFrame(initialLoad);
  }, []);

  // ✅ EVENTS CORRIGIDO com múltiplos serviços e cálculo de preço
  async function handleNoShow(id: string) {
    openConfirmModal(
      'Marcar não comparecimento',
      'Confirma que o cliente faltou à consulta?',
      async () => {
        try {
          setModalLoading(true);
          await markNoShow(id);
          setModalOpen(false);
          setDetailOpen(false);
          setSelectedAppointment(null);
          showToast('Falta registada.', 'success');
          await loadAppointments();
        } catch {
          showToast('Erro ao marcar não comparecimento.', 'error');
        } finally {
          setModalLoading(false);
        }
      },
    );
  }

  async function handleCancel(id: string) {
    openConfirmModal(
      'Cancelar marcação',
      'Confirma o cancelamento desta marcação?',
      async () => {
        try {
          setModalLoading(true);
          await cancelAppointment(id);
          setModalOpen(false);
          setDetailOpen(false);
          setSelectedAppointment(null);
          showToast('Marcação cancelada.', 'success');
          await loadAppointments();
        } catch {
          showToast('Não foi possível cancelar a marcação.', 'error');
        } finally {
          setModalLoading(false);
        }
      },
    );
  }

  async function handleDelete(id: string) {
    openConfirmModal(
      'Eliminar marcação',
      'Eliminar esta marcação? Esta ação é irreversível.',
      async () => {
        try {
          setModalLoading(true);
          await deleteAppointment(id);
          setModalOpen(false);
          setDetailOpen(false);
          setSelectedAppointment(null);
          showToast('Marcação eliminada.', 'success');
          await loadAppointments();
        } catch (err) {
          setModalOpen(false);
          showToast(
            err instanceof Error
              ? err.message
              : 'Não foi possível alterar a marcação.',
            'error',
          );
        } finally {
          setModalLoading(false);
        }
      },
    );
  }

  function renderActionButtons() {
    if (!selectedAppointment) return null;

    const status = selectedAppointment.status;

    if (status === 'CONFIRMED' || status === 'RESCHEDULED') {
      return (
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => handleNoShow(selectedAppointment.id)}
            className="rounded-full bg-[#F8F5F1] px-5 py-2.5 text-sm font-medium text-[#7A624D] ring-1 ring-[#DCCDBE] transition hover:bg-[#F1E7DD]"
          >
            Não compareceu
          </button>

          <button
            onClick={() => handleCancel(selectedAppointment.id)}
            className="rounded-full bg-[#EFE4D8] px-5 py-2.5 text-sm font-medium text-[#7A624D] transition hover:bg-[#E7D6C7]"
          >
            Cancelar
          </button>
        </div>
      );
    }

    return (
      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => handleDelete(selectedAppointment.id)}
          className="rounded-full bg-[#EFE4D8] px-5 py-2.5 text-sm font-medium text-[#7A624D] transition hover:bg-[#E7D6C7]"
        >
          Eliminar
        </button>
      </div>
    );
  }

  return (
    <main className="text-[#7A624D]">
      <div className="mb-8">
        <p className="mb-2 text-sm uppercase tracking-[0.3em] text-[#A98C72]">
          Agenda
        </p>
        <h1 className="text-4xl font-semibold">Marcações</h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-[#8B735C]">
          Hora de Lisboa · Selecione um dia para ver todas as marcações.
        </p>
      </div>

      {errorMessage ? (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          {errorMessage}
        </div>
      ) : null}

      <div className="rounded-[28px] border border-[#E8DDD1] bg-white p-4 shadow-sm sm:p-6">
        {loading ? (
          <div className="rounded-2xl bg-[#FBF8F4] px-4 py-6 text-sm text-[#8B735C]">
            A carregar agenda...
          </div>
        ) : (
          <Calendar
            items={appointments}
            open={(item) => {
              setSelectedAppointment(item);
              setDetailOpen(true);
            }}
          />
        )}
      </div>

      {detailOpen && selectedAppointment ? (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/30 px-4">
          <div className="max-h-[90dvh] overflow-y-auto w-full max-w-xl rounded-[28px] border border-[#E8DDD1] bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="mb-2 text-sm uppercase tracking-[0.25em] text-[#A98C72]">
                  Detalhes do atendimento
                </p>
                <h2 className="text-2xl font-semibold">
                  {selectedAppointment.customer?.name ?? 'Cliente'}
                </h2>
              </div>

              <button
                onClick={() => {
                  setDetailOpen(false);
                  setSelectedAppointment(null);
                }}
                className="rounded-full border border-[#DCCDBE] px-3 py-2 text-sm text-[#7A624D] transition hover:bg-[#F8F5F1]"
              >
                Fechar
              </button>
            </div>

            <div className="grid gap-4 rounded-3xl bg-[#FCFAF8] p-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-full bg-[#F1E7DD] px-3 py-1 text-xs font-medium text-[#7A624D]">
                  {selectedAppointment.startTime}
                </span>

                <span
                  className="rounded-full px-3 py-1 text-xs font-medium text-[#39241f]"
                  style={{
                    backgroundColor: getEventColor(selectedAppointment.status),
                  }}
                >
                  {getStatusLabel(selectedAppointment.status)}
                </span>
              </div>

              <p className="text-sm text-[#8B735C]">
                <strong>Serviços:</strong>{' '}
                {selectedAppointment.services?.length
                  ? selectedAppointment.services
                      .map((item) => item.service?.name)
                      .filter(Boolean)
                      .join(', ')
                  : 'Não informado'}
              </p>

              <p className="text-sm text-[#8B735C]">
                <strong>Data:</strong>{' '}
                {formatDateLabel(selectedAppointment.appointmentDate)}
              </p>

              <p className="text-sm text-[#8B735C]">
                <strong>Telefone:</strong>{' '}
                {selectedAppointment.contactPhone ??
                  selectedAppointment.customer?.phone ??
                  'Não informado'}
              </p>

              <p className="text-sm text-[#8B735C]">
                <strong>Email:</strong>{' '}
                {selectedAppointment.customer?.email ?? 'Não informado'}
              </p>

              <p className="text-sm text-[#8B735C]">
                <strong>Valor cobrado:</strong>{' '}
                {selectedAppointment.finalPrice != null
                  ? `${selectedAppointment.finalPrice} €`
                  : 'Não registado'}
              </p>
            </div>

            <div className="mt-6">
              <VisitActions
                visit={selectedAppointment}
                done={() => {
                  setDetailOpen(false);
                  void loadAppointments();
                }}
              />
              {renderActionButtons()}
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmModal
        open={modalOpen}
        title={modalTitle}
        description={modalDescription}
        confirmText="Sim, continuar"
        cancelText="Voltar"
        loading={modalLoading}
        onCancel={() => {
          if (!modalLoading) {
            setModalOpen(false);
          }
        }}
        onConfirm={() => {
          if (modalAction) {
            modalAction();
          }
        }}
      />

      <UiToast open={toastOpen} message={toastMessage} type={toastType} />
    </main>
  );
}
