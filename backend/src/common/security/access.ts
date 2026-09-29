import {
  ForbiddenException,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import type { AuthTokenPayload } from '../types/auth-token-payload';

export const Access = (role: 'public' | 'customer' | 'admin') =>
  SetMetadata('access', role);

export async function requireRole(
  request: Request,
  jwt: JwtService,
  role: 'admin' | 'customer',
) {
  const header = request.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw new UnauthorizedException();
  let payload: AuthTokenPayload;
  try {
    payload = await jwt.verifyAsync<AuthTokenPayload>(header.slice(7), {
      algorithms: ['HS256'],
    });
  } catch {
    throw new UnauthorizedException();
  }
  if (!payload.sub) throw new UnauthorizedException();
  if (payload.role !== role) throw new ForbiddenException();
  return payload;
}

export const requireAdmin = (request: Request, jwt: JwtService) =>
  requireRole(request, jwt, 'admin');
