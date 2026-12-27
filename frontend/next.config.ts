import type { NextConfig } from 'next';
const production = process.env.NODE_ENV === 'production';
const csp = [
  "default-src 'self'",
  "img-src 'self' data: blob: https:",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com" + (production ? '' : " 'unsafe-eval'"),
  "connect-src 'self' https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com" + (production ? '' : ' ws:'),
  "font-src 'self' data:",
  "frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'", "form-action 'self'",
].join('; ');
const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ['lotus-api'],
  outputFileTracingIncludes: {
    '/api/*': ['./server/dist/src/**/*.js', './node_modules/.prisma/client/**'],
  },
  async redirects() {
    if (process.env.VERCEL_ENV !== 'preview' || (process.env.DATABASE_URL && process.env.JWT_SECRET)) return [];
    return ['/agendamento', '/cliente/:path*', '/admin/:path*'].map((source) => ({
      source,
      destination: 'https://sublimepes.agendaclinte.com.br' + source,
      permanent: false,
    }));
  },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      { key: 'Content-Security-Policy', value: csp },
      ...(production ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000' }] : []),
    ] }];
  },
};
export default nextConfig;