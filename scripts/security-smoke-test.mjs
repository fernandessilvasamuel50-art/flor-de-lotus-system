// Read-only probes: no login flood, booking creation, upload or test-email calls.
const api = process.env.SECURITY_API_URL;
const frontend = process.env.SECURITY_FRONTEND_URL;
if (!api) {
  console.error('Configure SECURITY_API_URL e, opcionalmente, SECURITY_FRONTEND_URL. Use staging primeiro.');
  process.exit(1);
}
let failed = 0;
async function probe(base, path, allowed) {
  try {
    const result = await fetch(new URL(base.replace(/\/$/, '') + path), { redirect: 'manual', signal: AbortSignal.timeout(15000) });
    const ok = allowed.includes(result.status);
    console.log(`${ok ? 'PASS' : 'FAIL'} GET ${path}: ${result.status}`);
    if (!ok) failed++;
    // Do not print potentially sensitive response bodies, even when access is broken.
    await result.body?.cancel();
  } catch {
    console.error(`FAIL GET ${path}: não foi possível verificar`);
    failed++;
  }
}
await probe(api, '/services', [200]);
await probe(api, '/availability?date=invalid', [400]);
for (const path of ['/appointments', '/appointments/dashboard/stats', '/appointments/dashboard/today-schedule', '/appointments/dashboard/notifications', '/services/admin/all', '/admin-auth/me', '/customer-auth/me', '/customer-auth/dashboard', '/messages/customer', '/messages/admin/conversations']) {
  await probe(api, path, [401, 403]);
}
if (frontend) {
  for (const path of ['/', '/sobre', '/agendamento', '/cliente/login', '/cliente/cadastro', '/admin/login']) await probe(frontend, path, [200]);
}
console.log('PENDENTE MANUAL: redirect das páginas privadas após hidratação, conta comum/admin, CSP e fluxo real de agendamento. Consulte SECURITY_CHECKLIST.md.');
process.exitCode = failed ? 1 : 0;
