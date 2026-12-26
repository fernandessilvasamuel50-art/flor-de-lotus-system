import { report } from './report';
import { clinicDate, clinicTime, dayKey, assertSlot, podology } from './clinic';
import { ReturnDto } from './dto/update-appointment.dto';
import { BadRequestException, Injectable } from '@nestjs/common';
import type { Customer } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { MailService } from '../mail/mail.service';

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  async findAll() {
    return this.prisma.appointment.findMany({
      include: {
        customer: {
          select: { id: true, name: true, email: true, phone: true },
        },
        services: {
          include: {
            service: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async create(data: CreateAppointmentDto, authenticatedCustomerId?: string) {
    const {
      serviceIds,
      date,
      startTime,
      customerName,
      customerPhone,
      customerEmail,
      imageUrl,
      notes,
    } = data;

    if (!serviceIds || serviceIds.length === 0) {
      throw new BadRequestException('Selecione pelo menos um serviço.');
    }

    if (imageUrl) {
      let parsed: URL;
      try {
        parsed = new URL(imageUrl);
      } catch {
        throw new BadRequestException('Imagem inválida.');
      }
      const allowedOrigin =
        process.env.FRONTEND_URL ||
        (process.env.NODE_ENV === 'production'
          ? 'https://sublimepes.agendaclinte.com.br'
          : 'http://localhost:3000');
      if (
        parsed.origin !== new URL(allowedOrigin).origin ||
        !/^\/api\/uploads\/[a-zA-Z0-9-]+\.(jpg|jpeg|png|webp)$/.test(
          parsed.pathname,
        ) ||
        parsed.search ||
        parsed.hash
      )
        throw new BadRequestException('Imagem inválida.');
    }
    const appointment = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${date}))::text`;
      const uniqueServiceIds = [...new Set(serviceIds)];

      const services = await tx.service.findMany({
        where: {
          id: { in: uniqueServiceIds },
          active: true,
        },
      });

      if (services.length !== uniqueServiceIds.length) {
        throw new BadRequestException('Um ou mais serviços são inválidos.');
      }

      if (services.some((service) => service.requiresImage) && !imageUrl)
        throw new BadRequestException(
          'É necessária uma fotografia para este serviço.',
        );
      const totalDuration = services.reduce(
        (total, service) => total + service.durationMinutes,
        0,
      );

      const { appointmentDate, endTime } = await assertSlot(
        tx,
        date,
        startTime,
        totalDuration,
      );

      // BLOCO DE RESOLUÇÃO DO CLIENTE
      let customer: Customer;

      if (authenticatedCustomerId) {
        const existingCustomer = await tx.customer.findUnique({
          where: { id: authenticatedCustomerId },
        });

        if (!existingCustomer) {
          throw new BadRequestException('Cliente autenticado não encontrado.');
        }

        customer = existingCustomer;
        if (customer.email?.toLowerCase() !== customerEmail.toLowerCase())
          throw new BadRequestException(
            'Use os dados da sua conta para este agendamento.',
          );
      } else {
        const customerByPhone = await tx.customer.findFirst({
          where: { phone: customerPhone },
        });

        const customerByEmail = await tx.customer.findFirst({
          where: { email: { equals: customerEmail, mode: 'insensitive' } },
        });

        if (
          customerByPhone &&
          customerByEmail &&
          customerByPhone.id !== customerByEmail.id
        ) {
          throw new BadRequestException(
            'Já existe um cadastro com esse telefone e outro cadastro com esse email. Faça login com sua conta ou use outro telefone/email.',
          );
        }

        const existingCustomer = customerByPhone ?? customerByEmail;

        if (existingCustomer?.password) {
          throw new BadRequestException(
            'Entre na sua conta para agendar com estes dados.',
          );
        }
        customer =
          existingCustomer ??
          (await tx.customer.create({
            data: {
              name: customerName,
              phone: customerPhone,
              email: customerEmail,
            },
          }));
      }

      return tx.appointment.create({
        data: {
          customerId: customer.id,
          contactPhone: customerPhone,
          appointmentDate,
          startTime,
          endTime,
          status: 'PENDING',
          imageUrl,
          notes,
          services: {
            create: uniqueServiceIds.map((serviceId) => ({
              service: {
                connect: { id: serviceId },
              },
            })),
          },
        },
        include: {
          customer: {
            select: { id: true, name: true, email: true, phone: true },
          },
          services: {
            include: {
              service: true,
            },
          },
        },
      });
    });

    // ✅ ENVIAR E-MAILS
    try {
      const serviceNames = appointment.services
        .map((item) => item.service?.name)
        .filter((name): name is string => Boolean(name));

      await this.mailService.sendNewAppointmentToAdmin({
        customerName,
        customerPhone,
        customerEmail,
        date,
        startTime,
        serviceNames,
        notes,
        imageUrl,
      });

      await this.mailService.sendAppointmentCreatedToClient({
        customerName,
        customerEmail,
        date,
        startTime,
      });
    } catch {
      console.error('Erro ao enviar e-mails:');
    }

    return {
      id: appointment.id,
      status: appointment.status,
      appointmentDate: appointment.appointmentDate,
      startTime: appointment.startTime,
    };
  }

  // ✅ CONFIRM com e-mail (com verificação de e-mail)
  async confirm(id: string) {
    const appointment = await this.prisma.appointment.update({
      where: { id, status: { in: ['PENDING'] } },
      data: {
        status: 'CONFIRMED',
      },
      include: {
        customer: {
          select: { id: true, name: true, email: true, phone: true },
        },
        services: {
          include: {
            service: true,
          },
        },
      },
    });

    const formattedDate = appointment.appointmentDate.toLocaleDateString(
      'pt-PT',
      { timeZone: 'UTC' },
    );

    // ✅ Verificar se o cliente tem e-mail antes de enviar
    if (appointment.customer.email) {
      try {
        await this.mailService.sendAppointmentConfirmedToClient({
          customerName: appointment.customer.name,
          customerEmail: appointment.customer.email,
          date: formattedDate,
          startTime: appointment.startTime,
        });
      } catch {
        console.error('Erro ao enviar e-mail de confirmação:');
      }
    } else {
      console.log('Notificação não enviada: cadastro sem e-mail.');
    }

    return appointment;
  }

  // ✅ CANCEL com e-mail (com verificação de e-mail)
  async cancel(id: string) {
    const appointment = await this.prisma.appointment.update({
      where: { id, status: { in: ['CONFIRMED', 'RESCHEDULED', 'PENDING'] } },
      data: {
        status: 'CANCELLED',
      },
      include: {
        customer: {
          select: { id: true, name: true, email: true, phone: true },
        },
        services: {
          include: {
            service: true,
          },
        },
      },
    });

    const formattedDate = appointment.appointmentDate.toLocaleDateString(
      'pt-PT',
      { timeZone: 'UTC' },
    );

    // ✅ Verificar se o cliente tem e-mail antes de enviar
    if (appointment.customer.email) {
      try {
        await this.mailService.sendAppointmentCancelledToClient({
          customerName: appointment.customer.name,
          customerEmail: appointment.customer.email,
          date: formattedDate,
          startTime: appointment.startTime,
        });
      } catch {
        console.error('Erro ao enviar e-mail de cancelamento:');
      }
    } else {
      console.log('Notificação não enviada: cadastro sem e-mail.');
    }

    return appointment;
  }

  async bookReturn(id: string, data: ReturnDto) {
    const { date, startTime, customerId, internalNote } = data;
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${date}))::text`;
      await tx.$queryRaw`SELECT id FROM "Appointment" WHERE id=${id} FOR UPDATE`;
      const original = await tx.appointment.findUnique({
        where: { id },
        include: { services: { include: { service: true } } },
      });
      const services =
        original?.services.filter(
          (i) => podology(i.service.name) && i.service.active,
        ) ?? [];
      if (
        !original ||
        original.customerId !== customerId ||
        original.status !== 'COMPLETED' ||
        !services.length ||
        date + 'T' + startTime <=
          dayKey(original.appointmentDate) + 'T' + original.startTime
      )
        throw new BadRequestException(
          'O retorno exige uma consulta de podologia concluída do mesmo cliente e uma data posterior.',
        );
      if (
        await tx.appointment.findFirst({
          where: {
            originalId: id,
            status: { in: ['CONFIRMED', 'PENDING', 'RESCHEDULED'] },
          },
        })
      )
        throw new BadRequestException(
          'Já existe um retorno ativo para esta consulta.',
        );
      const slot = await assertSlot(
        tx,
        date,
        startTime,
        services.reduce((n, i) => n + i.service.durationMinutes, 0),
      );
      return tx.appointment.create({
        data: {
          ...slot,
          originalId: id,
          customerId,
          internalNote: internalNote?.trim() || null,
          contactPhone: original.contactPhone,
          createdByAdmin: true,
          status: 'CONFIRMED',
          services: {
            create: services.map((i) => ({ serviceId: i.serviceId })),
          },
        },
        select: { id: true },
      });
    });
  }
  async correct(id: string, finalPrice?: number) {
    const result = await this.prisma.appointment.updateMany({
      where: { id, status: 'COMPLETED' },
      data: { finalPrice: finalPrice ?? null },
    });
    if (!result.count)
      throw new BadRequestException(
        'Só pode alterar o valor de uma marcação concluída.',
      );
    return result;
  }

  async completeAppointment(id: string, finalPrice?: number) {
    return this.prisma.appointment.update({
      where: { id, status: { in: ['CONFIRMED', 'RESCHEDULED'] } },
      data: {
        status: 'COMPLETED',
        finalPrice: finalPrice ?? null,
      },
      include: {
        customer: {
          select: { id: true, name: true, email: true, phone: true },
        },
        services: {
          include: {
            service: true,
          },
        },
      },
    });
  }

  // ✅ MARK NO SHOW com e-mail (com verificação de e-mail)
  async markNoShow(id: string) {
    const appointment = await this.prisma.appointment.update({
      where: { id, status: { in: ['CONFIRMED', 'RESCHEDULED'] } },
      data: {
        status: 'NO_SHOW',
      },
      include: {
        customer: {
          select: { id: true, name: true, email: true, phone: true },
        },
        services: {
          include: {
            service: true,
          },
        },
      },
    });

    const formattedDate = appointment.appointmentDate.toLocaleDateString(
      'pt-PT',
      { timeZone: 'UTC' },
    );

    // ✅ Verificar se o cliente tem e-mail antes de enviar
    if (appointment.customer.email) {
      try {
        await this.mailService.sendAppointmentNoShowToClient({
          customerName: appointment.customer.name,
          customerEmail: appointment.customer.email,
          date: formattedDate,
          startTime: appointment.startTime,
        });
      } catch {
        console.error('Erro ao enviar e-mail de não comparecimento:');
      }
    } else {
      console.log('Notificação não enviada: cadastro sem e-mail.');
    }

    return appointment;
  }

  async deleteAppointment(id: string) {
    return this.prisma.appointment.delete({
      where: { id },
    });
  }

  // ✅ RESCHEDULE com e-mail (com verificação de e-mail)
  async reschedule(id: string, date: string, startTime: string) {
    const updatedAppointment = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${date}))::text`;
      await tx.$queryRaw`SELECT id FROM "Appointment" WHERE id=${id} FOR UPDATE`;
      const appointment = await tx.appointment.findUnique({
        where: { id },
        include: { services: { include: { service: true } }, original: true },
      });
      if (
        !appointment ||
        !['PENDING', 'CONFIRMED', 'RESCHEDULED'].includes(appointment.status)
      )
        throw new BadRequestException('A marcação já não pode ser alterada.');
      if (
        appointment.original &&
        date + 'T' + startTime <=
          dayKey(appointment.original.appointmentDate) +
            'T' +
            appointment.original.startTime
      )
        throw new BadRequestException(
          'O retorno deve ser posterior à consulta original.',
        );
      const duration = appointment.services.reduce(
        (n, i) => n + i.service.durationMinutes,
        0,
      );
      const slot = await assertSlot(tx, date, startTime, duration, id);
      return tx.appointment.update({
        where: { id },
        data: { ...slot, status: 'RESCHEDULED' },
        include: {
          customer: {
            select: { id: true, name: true, email: true, phone: true },
          },
          services: { include: { service: true } },
        },
      });
    });
    const formattedDate = updatedAppointment.appointmentDate.toLocaleDateString(
      'pt-PT',
      { timeZone: 'UTC' },
    );

    // ✅ Verificar se o cliente tem e-mail antes de enviar
    if (updatedAppointment.customer.email) {
      try {
        await this.mailService.sendAppointmentRescheduledToClient({
          customerName: updatedAppointment.customer.name,
          customerEmail: updatedAppointment.customer.email,
          date: formattedDate,
          startTime: updatedAppointment.startTime,
        });
      } catch {
        console.error('Erro ao enviar e-mail de reagendamento:');
      }
    } else {
      console.log('Notificação não enviada: cadastro sem e-mail.');
    }

    return updatedAppointment;
  }

  async analyzeAppointment(
    id: string,
    data: {
      estimatedMin?: number;
      estimatedMax?: number;
      evaluationNotes?: string;
    },
  ) {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id },
    });

    if (!appointment) {
      throw new BadRequestException('Agendamento não encontrado.');
    }

    return this.prisma.appointment.update({
      where: { id },
      data: {
        estimatedMin: data.estimatedMin ?? null,
        estimatedMax: data.estimatedMax ?? null,
        evaluationNotes: data.evaluationNotes ?? null,
        analyzedAt: new Date(),
      },
      include: {
        customer: {
          select: { id: true, name: true, email: true, phone: true },
        },
        services: {
          include: {
            service: true,
          },
        },
      },
    });
  }

  async getDashboardStats(date = clinicDate()) {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) ||
      dayKey(new Date(date)) !== date
    )
      throw new BadRequestException('Data inválida.');
    const rows = await this.prisma.appointment.findMany({
      select: {
        customerId: true,
        status: true,
        appointmentDate: true,
        startTime: true,
        originalId: true,
        finalPrice: true,
        services: { select: { service: { select: { name: true } } } },
      },
    });
    return {
      ...report(rows, date),
      totalCustomers: await this.prisma.customer.count(),
    };
  }

  async getTodaySchedule() {
    const now = new Date();

    const startOfToday = new Date(clinicDate(now));
    const endOfToday = new Date(startOfToday.getTime() + 86399999);

    const appointments = await this.prisma.appointment.findMany({
      where: {
        appointmentDate: {
          gte: startOfToday,
          lte: endOfToday,
        },
      },
      include: {
        customer: {
          select: { id: true, name: true, email: true, phone: true },
        },
        services: {
          include: {
            service: true,
          },
        },
      },
      orderBy: {
        startTime: 'asc',
      },
    });

    return appointments.map((appointment) => ({
      time: appointment.startTime,
      appointment,
    }));
  }

  async getNotifications() {
    const now = new Date();

    const startOfToday = new Date(clinicDate(now));
    const endOfToday = new Date(startOfToday.getTime() + 86399999);

    const pendingAppointments = await this.prisma.appointment.findMany({
      where: {
        status: 'PENDING',
      },
      include: {
        customer: {
          select: { id: true, name: true, email: true, phone: true },
        },
        services: {
          include: {
            service: true,
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    const todayAppointments = await this.prisma.appointment.findMany({
      where: {
        appointmentDate: {
          gte: startOfToday,
          lte: endOfToday,
        },
        status: {
          in: ['CONFIRMED', 'RESCHEDULED'],
        },
      },
      include: {
        customer: {
          select: { id: true, name: true, email: true, phone: true },
        },
        services: {
          include: {
            service: true,
          },
        },
      },
      orderBy: {
        startTime: 'asc',
      },
    });

    const overdueAppointments = todayAppointments.filter((appointment) => {
      return appointment.endTime < clinicTime(now);
    });

    const notifications: Array<{
      type: string;
      title: string;
      description: string;
    }> = [];

    if (pendingAppointments.length > 0) {
      notifications.push({
        type: 'pending',
        title: 'Solicitações pendentes',
        description: `Você tem ${pendingAppointments.length} solicitação(ões) aguardando confirmação.`,
      });
    }

    if (todayAppointments.length > 0) {
      notifications.push({
        type: 'today',
        title: 'Atendimentos agendados para hoje',
        description: `Hoje há ${todayAppointments.length} atendimento(s) confirmado(s) ou reagendado(s).`,
      });
    }

    if (overdueAppointments.length > 0) {
      notifications.push({
        type: 'overdue',
        title: 'Consultas por concluir',
        description: `${overdueAppointments.length} atendimento(s) de hoje já passaram do horário e ainda não foram concluídos.`,
      });
    }

    return notifications;
  }
}
