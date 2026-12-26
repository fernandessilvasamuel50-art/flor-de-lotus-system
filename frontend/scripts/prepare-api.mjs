import { execFileSync } from 'node:child_process';

const production = process.env.VERCEL_ENV === 'production';
if (production) {
  for (const key of [
    'DATABASE_URL',
    'JWT_SECRET',
    'BREVO_API_KEY',
    'MAIL_FROM',
    'ADMIN_NOTIFICATION_EMAIL',
  ]) {
    if (!process.env[key]?.trim()) throw new Error('Variável ausente: ' + key);
  }
  const url = new URL(process.env.DATABASE_URL);
  if (
    !url.hostname.endsWith('.render.com') ||
    !url.hostname.startsWith('dpg-d6s5qsp5pdvs73ffsc60-a.')
  ) {
    throw new Error('Configure a URL externa do PostgreSQL do Flor de Lótus.');
  }
  url.searchParams.set('sslmode', 'require');
  process.env.DATABASE_URL = url.href;
}
execFileSync('npm', ['run', 'build', '-w', 'lotus-api'], { stdio: 'inherit' });
if (production) {
  execFileSync(
    'npx',
    ['prisma', 'migrate', 'deploy', '--schema=server/prisma/schema.prisma'],
    { stdio: 'inherit' },
  );
}
