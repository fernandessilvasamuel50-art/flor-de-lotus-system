import {
  CompleteAppointmentDto,
  ReturnDto,
  RescheduleAppointmentDto,
} from './dto/update-appointment.dto';
import { Access } from '../common/security/access';
import {
  Query,
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AppointmentsService } from './appointments.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { AnalyzeAppointmentDto } from './dto/analyze-appointment.dto';
import type { AuthTokenPayload } from '../common/types/auth-token-payload';

@Controller('appointments')
export class AppointmentsController {
  constructor(
    private readonly appointmentsService: AppointmentsService,
    private readonly jwtService: JwtService,
  ) {}

  @Get()
  async findAll() {
    return this.appointmentsService.findAll();
  }

  @Get('dashboard/stats')
  async getDashboardStats(@Query('date') date?: string) {
    return this.appointmentsService.getDashboardStats(date);
  }

  @Get('dashboard/today-schedule')
  async getTodaySchedule() {
    return this.appointmentsService.getTodaySchedule();
  }

  @Get('dashboard/notifications')
  async getNotifications() {
    return this.appointmentsService.getNotifications();
  }

  @Access('public')
  @Post()
  async create(
    @Body() data: CreateAppointmentDto,
    @Headers('authorization') authorization?: string,
  ) {
    let authenticatedCustomerId: string | undefined;

    if (authorization?.startsWith('Bearer ')) {
      try {
        const token = authorization.replace('Bearer ', '');
        const payload =
          await this.jwtService.verifyAsync<AuthTokenPayload>(token);

        if (payload?.role === 'customer' && payload?.sub) {
          authenticatedCustomerId = payload.sub;
        }
      } catch {
        console.log(
          'Token de cliente inválido, expirado ou incompatível. Seguindo como solicitação pública.',
        );
      }
    }

    return this.appointmentsService.create(data, authenticatedCustomerId);
  }

  @Access('admin')
  @Post(':id/return')
  bookReturn(@Param('id') id: string, @Body() body: ReturnDto) {
    return this.appointmentsService.bookReturn(id, body);
  }
  @Access('admin')
  @Patch(':id/price')
  correct(@Param('id') id: string, @Body() body: CompleteAppointmentDto) {
    return this.appointmentsService.correct(id, body.finalPrice);
  }

  @Patch(':id/confirm')
  async confirm(@Param('id') id: string) {
    return this.appointmentsService.confirm(id);
  }

  @Patch(':id/cancel')
  async cancel(@Param('id') id: string) {
    return this.appointmentsService.cancel(id);
  }

  @Patch(':id/complete')
  async completeAppointment(
    @Param('id') id: string,
    @Body() body: CompleteAppointmentDto,
  ) {
    return this.appointmentsService.completeAppointment(id, body.finalPrice);
  }

  @Patch(':id/no-show')
  async markNoShow(@Param('id') id: string) {
    return this.appointmentsService.markNoShow(id);
  }

  @Patch(':id/delete')
  async deleteAppointment(@Param('id') id: string) {
    return this.appointmentsService.deleteAppointment(id);
  }

  @Patch(':id/reschedule')
  async reschedule(
    @Param('id') id: string,
    @Body() body: RescheduleAppointmentDto,
  ) {
    return this.appointmentsService.reschedule(id, body.date, body.startTime);
  }

  @Patch(':id/analyze')
  async analyze(@Param('id') id: string, @Body() data: AnalyzeAppointmentDto) {
    return this.appointmentsService.analyzeAppointment(id, data);
  }
}
