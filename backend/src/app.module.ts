import { APP_GUARD } from '@nestjs/core';
import { SecurityGuard } from './common/security/security.guard';
import { getRequiredEnv } from './common/security/env';
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { ServicesModule } from './services/services.module';
import { AvailabilityModule } from './availability/availability.module';
import { AppointmentsModule } from './appointments/appointments.module';
import { CustomerAuthModule } from './customer-auth/customer-auth.module';
import { UploadModule } from './upload/upload.module';
import { MailModule } from './mail/mail.module';
import { AdminAuthModule } from './admin-auth/admin-auth.module'; // ✅ NOVO
import { MessagesModule } from './messages/messages.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    JwtModule.registerAsync({
      global: true,

      useFactory: () => {
        const jwtSecret = getRequiredEnv('JWT_SECRET');
        return {
          secret: jwtSecret,
          signOptions: { expiresIn: '7d' },
        };
      },
    }),

    PrismaModule,
    ServicesModule,
    AvailabilityModule,
    AppointmentsModule,
    CustomerAuthModule,
    UploadModule,
    MailModule,
    AdminAuthModule, // ✅ NOVO
    MessagesModule,
  ],
  controllers: [],
  providers: [{ provide: APP_GUARD, useClass: SecurityGuard }],
})
export class AppModule {}
