import { ValidationPipe } from '@nestjs/common';
import { SecurityFilter } from './common/security/security.filter';
import { getRequiredEnv } from './common/security/env';
import { json, urlencoded, Request, Response, NextFunction } from 'express';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { NestExpressApplication } from '@nestjs/platform-express';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });

  app.disable('x-powered-by');
  // Only configure known proxy CIDRs; never trust every forwarding header.
  if (process.env.TRUST_PROXY)
    app.set(
      'trust proxy',
      process.env.TRUST_PROXY.split(',').map((value) => value.trim()),
    );
  app.use(json({ limit: '32kb' }));
  app.use(urlencoded({ extended: false, limit: '32kb' }));
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      validationError: { target: false, value: false },
    }),
  );
  app.useGlobalFilters(new SecurityFilter());
  const production = process.env.NODE_ENV === 'production';
  const configuredOrigins =
    process.env.CORS_ORIGINS ||
    (production
      ? getRequiredEnv('FRONTEND_URL')
      : 'http://localhost:3000,http://localhost:3001');
  const corsOrigins = configuredOrigins.split(',').map((value) => {
    const url = new URL(value.trim());
    if (
      url.origin !== value.trim() ||
      (production && url.protocol !== 'https:')
    )
      throw new Error(
        'CORS_ORIGINS deve conter origens HTTPS exatas, sem caminhos.',
      );
    return url.origin;
  });
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=()',
    );
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    );
    if (production)
      res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    if (!req.path.startsWith('/uploads/'))
      res.setHeader('Cache-Control', 'no-store');
    if (req.headers.origin && !corsOrigins.includes(req.headers.origin)) {
      res.status(403).json({
        ok: false,
        code: 'FORBIDDEN',
        error: 'Você não tem permissão para acessar este recurso.',
      });
      return;
    }
    next();
  });
  app.enableCors({
    origin: corsOrigins,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  });

  const uploadsPath = join(process.cwd(), 'uploads');

  if (!existsSync(uploadsPath)) {
    mkdirSync(uploadsPath, { recursive: true });
  }

  app.useStaticAssets(uploadsPath, {
    prefix: '/uploads/',
  });

  const port = process.env.PORT || 3001;

  await app.listen(port, '0.0.0.0');

  console.log(`🚀 Backend rodando na porta ${port}`);
}

void bootstrap();
