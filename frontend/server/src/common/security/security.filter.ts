import { Prisma } from '@prisma/client';
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import type { AdminRequest } from '../types/auth-token-payload';
import { privateKey } from './rate-limit';

@Catch()
export class SecurityFilter implements ExceptionFilter {
  private readonly logger = new Logger('Security');
  catch(error: unknown, host: ArgumentsHost) {
    const req = host.switchToHttp().getRequest<AdminRequest>();
    const res = host.switchToHttp().getResponse<Response>();
    const status =
      error instanceof HttpException
        ? error.getStatus()
        : error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === 'P2025'
          ? 404
          : error instanceof Prisma.PrismaClientKnownRequestError &&
              error.code === 'P2002'
            ? 409
            : 500;
    const messages: Record<number, [string, string]> = {
      400: ['BAD_REQUEST', 'Verifique os dados informados.'],
      401: ['UNAUTHORIZED', 'Faça login para continuar.'],
      403: ['FORBIDDEN', 'Você não tem permissão para acessar este recurso.'],
      404: ['NOT_FOUND', 'Recurso não encontrado.'],
      409: ['CONFLICT', 'Não foi possível concluir com os dados informados.'],
      413: ['PAYLOAD_TOO_LARGE', 'O conteúdo enviado é muito grande.'],
      429: [
        'RATE_LIMITED',
        'Muitas tentativas. Aguarde alguns minutos e tente novamente.',
      ],
      500: [
        'INTERNAL_ERROR',
        'Não foi possível concluir agora. Tente novamente em instantes.',
      ],
    };
    const [code, defaultMessage] = messages[status] ?? messages[500];
    const message =
      status === 400 &&
      error instanceof HttpException &&
      typeof error.getResponse() === 'object' &&
      !Array.isArray((error.getResponse() as { message?: unknown }).message)
        ? error.message
        : defaultMessage;
    // Route template only: never log query, raw URL, headers, body or exception details.
    const route = req.route as { path?: string } | undefined;
    this.logger.warn(
      JSON.stringify({
        route: route?.path ?? 'unmatched',
        method: req.method,
        status,
        userId: req.admin?.sub,
        ipHash: privateKey(req.ip ?? 'unknown').slice(0, 16),
        reason: code,
      }),
    );
    if (status === 429) res.setHeader('Retry-After', '600');
    res.status(status).json({ ok: false, code, error: message, message });
  }
}
