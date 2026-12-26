import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service';
import type { AdminRequest } from '../types/auth-token-payload';
import { requireRole } from './access';
import { rateLimiter } from './rate-limit';

@Injectable()
export class SecurityGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<AdminRequest>();
    const role =
      this.reflector.getAllAndOverride<'public' | 'admin' | 'customer'>(
        'access',
        [context.getHandler(), context.getClass()],
      ) ?? 'admin';
    const path = req.path.toLowerCase().replace(/\/$/, '');
    const ip = req.ip ?? req.socket.remoteAddress ?? 'unknown';
    // Applied before expensive JWT/database/validation work; never trust raw X-Forwarded-For.
    rateLimiter.consume(`all:${ip}`, 300, 60000);
    if (path.startsWith('/mail/') && process.env.NODE_ENV === 'production')
      throw new NotFoundException();
    if (role !== 'public') {
      const payload = await requireRole(req, this.jwt, role);
      const account =
        role === 'admin'
          ? await this.prisma.admin.findUnique({
              where: { id: payload.sub },
              select: { id: true },
            })
          : await this.prisma.customer.findUnique({
              where: { id: payload.sub },
              select: { id: true },
            });
      if (!account) throw new UnauthorizedException();
      req.admin = payload;
      rateLimiter.consume(
        `${role}:${payload.sub}`,
        role === 'admin' ? 60 : 120,
        60000,
      );
    }
    const body: unknown = req.body;
    const field = (key: string) => {
      if (!body || typeof body !== 'object') return '';
      const value: unknown = (body as Record<string, unknown>)[key];
      return typeof value === 'string'
        ? value.trim().toLowerCase().slice(0, 254)
        : '';
    };
    if (req.method === 'POST' && /\/(login|register)$/.test(path)) {
      rateLimiter.consume(`auth-ip:${ip}`, 10, 600000);
      if (field('email'))
        rateLimiter.consume(`auth-email:${field('email')}`, 5, 900000);
    }
    if (path === '/appointments' && req.method === 'POST') {
      rateLimiter.consume(`booking-ip:${ip}`, 10, 600000);
      for (const [key, value] of [
        ['email', field('customerEmail')],
        ['phone', field('customerPhone').replace(/\D/g, '')],
      ]) {
        if (value) rateLimiter.consume(`booking-${key}:${value}`, 3, 1800000);
      }
    }
    if (path === '/availability')
      rateLimiter.consume(`availability:${ip}`, 60, 60000);
    if (path === '/upload') rateLimiter.consume(`upload:${ip}`, 5, 600000);
    if (path.startsWith('/messages') && req.method === 'POST')
      rateLimiter.consume(`message:${req.admin?.sub ?? ip}`, 5, 600000);
    return true;
  }
}
