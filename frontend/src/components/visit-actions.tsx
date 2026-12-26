'use client';
import { useRef, useState } from 'react';
import { saveVisit } from '@/services/admin-appointments';
import { getAvailability } from '@/services/appointments';
import { lisbonDay, civilLabel } from '@/services/clinic-date';

type Visit = {
  id: string;
  status: string;
  customer?: { id?: string; name?: string };
  services?: { service?: { id?: string; name?: string; active?: boolean } }[];
  finalPrice?: number | null;
  returns?: { appointmentDate: string; startTime: string }[];
  originalId?: string | null;
  internalNote?: string | null;
};
export function VisitActions({
  visit: v,
  done,
}: {
  visit: Visit;
  done: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [follow, setFollow] = useState(false);
  const [error, fail] = useState('');
  const [busy, setBusy] = useState(false);
  const [slots, setSlots] = useState<string[] | null>([]);
  const request = useRef(0);
  const scheduled = v.returns?.[0];
  const completed = v.status === 'COMPLETED';
  const services = v.services?.map((i) => i.service) ?? [];
  const ids = services
    .filter((s) => s?.active && /\bpodologia\b/i.test(s.name || ''))
    .map((s) => s!.id!);
  function open(returning: boolean) {
    request.current++;
    setSlots([]);
    fail('');
    dialog.current?.querySelector('form')?.reset();
    setFollow(returning);
    dialog.current?.showModal();
  }
  async function load(day: string) {
    const seq = ++request.current;
    fail('');
    setSlots(null);
    if (!day) {
      setSlots([]);
      return;
    }
    try {
      const data = await getAvailability(day, ids);
      if (seq === request.current) {
        setSlots(data.availableSlots);
        if (!data.availableSlots.length)
          fail('Sem horários disponíveis. Escolha outro dia.');
      }
    } catch {
      if (seq === request.current) {
        fail('Erro ao consultar horários.');
        setSlots([]);
      }
    }
  }
  return (
    <div className="visit">
      {v.originalId && <strong>Retorno de podologia</strong>}
      {v.internalNote && <p>Nota interna · {v.internalNote}</p>}
      {(completed || ['CONFIRMED', 'RESCHEDULED'].includes(v.status)) && (
        <button onClick={() => open(false)}>
          {completed ? 'Corrigir valor' : 'Concluir atendimento'}
        </button>
      )}
      {scheduled && (
        <p>
          Retorno marcado para {civilLabel(scheduled.appointmentDate)} às{' '}
          {scheduled.startTime}
        </p>
      )}
      {completed && !scheduled && ids.length > 0 && (
        <button onClick={() => open(true)}>Marcar retorno</button>
      )}
      <dialog
        ref={dialog}
        aria-label="Atendimento"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <form
          key={String(follow) + String(v.finalPrice)}
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            const data = new FormData(e.currentTarget);
            const amount = String(data.get('amount') || '').replace(',', '.');
            setBusy(true);
            fail('');
            try {
              await saveVisit(
                v.id,
                follow ? 'return' : completed ? 'price' : 'complete',
                follow
                  ? { ...Object.fromEntries(data), customerId: v.customer?.id }
                  : { finalPrice: amount ? Number(amount) : undefined },
              );
              dialog.current?.close();
              done();
            } catch (err) {
              fail(err instanceof Error ? err.message : 'Erro ao guardar.');
            } finally {
              setBusy(false);
            }
          }}
        >
          <h2>
            {follow
              ? 'Marcar retorno'
              : completed
                ? 'Corrigir valor'
                : 'Concluir atendimento'}
          </h2>
          <p>{services.map((s) => s?.name).join(' · ')}</p>
          {follow ? (
            <>
              <label>
                Cliente da consulta
                <select>
                  <option>{v.customer?.name}</option>
                </select>
              </label>
              <label>
                Data
                <input
                  name="date"
                  type="date"
                  required
                  min={lisbonDay()}
                  onChange={(e) => load(e.target.value)}
                />
              </label>
              <label>
                Hora de Lisboa
                <select name="startTime" required>
                  <option value="">
                    {slots ? 'Escolha a hora' : 'A consultar…'}
                  </option>
                  {slots?.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label>
                Observações internas (opcional)
                <textarea name="internalNote" maxLength={500} />
              </label>
            </>
          ) : (
            <>
              <strong>{v.customer?.name}</strong>
              <label>
                Valor cobrado (€) · opcional
                <input
                  inputMode="decimal"
                  name="amount"
                  pattern="[0-9]{1,7}([,.][0-9]{1,2})?"
                  title="Valor positivo ou zero, até duas casas decimais"
                  defaultValue={v.finalPrice ?? ''}
                />
              </label>
              <small>
                Deixe em branco para ficar sem valor registado. Zero indica que
                não houve cobrança.
              </small>
            </>
          )}
          {error && <p role="alert">{error}</p>}
          <button disabled={busy || !!(follow && !slots?.length)}>
            {busy
              ? 'A guardar…'
              : follow
                ? 'Confirmar retorno'
                : completed
                  ? 'Guardar valor'
                  : 'Confirmar conclusão'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => dialog.current?.close()}
          >
            Voltar
          </button>
        </form>
      </dialog>
    </div>
  );
}
