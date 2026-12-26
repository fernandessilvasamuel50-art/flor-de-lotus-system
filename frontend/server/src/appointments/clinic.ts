import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

export const clinicDate = (now = new Date()) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Lisbon' }).format(now);
export const clinicTime = (now = new Date()) =>
  new Intl.DateTimeFormat('pt-PT', {
    timeZone: 'Europe/Lisbon',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(now);
export const dayKey = (date: Date) => date.toISOString().slice(0, 10);
export const minute = (time: string) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
export const podology = (name: string) => /\bpodologia\b/i.test(name);
export async function assertSlot(
  tx: Prisma.TransactionClient,
  day: string,
  time: string,
  duration: number,
  ignoreId?: string,
) {
  const date = new Date(day + 'T00:00:00Z');
  const now = new Date();
  if (
    !Number.isInteger(duration) ||
    duration <= 0 ||
    duration > 1440 ||
    dayKey(date) !== day ||
    day + 'T' + time <= clinicDate(now) + 'T' + clinicTime(now)
  )
    throw new BadRequestException(
      'Escolha uma data e hora futuras em Portugal.',
    );
  const settings = await tx.businessSetting.findFirst();
  const days = (settings?.workingDays || '1,2,3,4,5').split(',').map(Number);
  const start = minute(time),
    end = start + duration;
  if (
    !days.includes(date.getUTCDay()) ||
    start < minute(settings?.workingHoursStart || '09:00') ||
    end > minute(settings?.workingHoursEnd || '18:00')
  )
    throw new BadRequestException('Fora do horário de atendimento.');
  const endTime =
    String(Math.floor(end / 60)).padStart(2, '0') +
    ':' +
    String(end % 60).padStart(2, '0');
  const overlap = { startTime: { lt: endTime }, endTime: { gt: time } };
  if (
    (await tx.scheduleBlock.findFirst({
      where: { blockDate: date, ...overlap },
    })) ||
    (await tx.appointment.findFirst({
      where: {
        appointmentDate: date,
        ...overlap,
        ...(ignoreId ? { id: { not: ignoreId } } : {}),
        status: { in: ['PENDING', 'CONFIRMED', 'RESCHEDULED'] },
      },
    }))
  )
    throw new BadRequestException('Este horário já não está disponível.');
  return { appointmentDate: date, startTime: time, endTime };
}
