# Auditoria de segurança — Sublime Pés / Flor de Lótus

Data: 2026-09-29. Repositório: fernandessilvasamuel50-art/flor-de-lotus-system. Branding preservado como Sublime Pés; não foi renomeado para Sunshine.

## Escopo e limites

Mudanças locais incrementais em NestJS/Next.js. Nenhuma alteração de schema, migration, seed, credencial, configuração de cloud ou dado de produção foi executada. Os testes usam serviços/banco simulados; não comprovam o funcionamento do banco real, entrega Brevo ou deploy. As limitações abaixo impedem classificar o sistema inteiro como totalmente endurecido.

## Inventário de rotas

As classificações indicam a permissão pretendida. O guard global nega por padrão (admin), com exceções públicas e de cliente explícitas. As rotas da API são do NestJS, sem prefixo /api. Não existem controladores próprios para clientes, business settings ou contato público; o atendimento é o módulo messages autenticado. AppController não está registrado no AppModule. /dashboard, /painel e /api/admin/* não existem.

| Rota | Método | Tipo | Proteção anterior | Risco | Correção feita | Pendência |
| --- | --- | --- | --- | --- | --- | --- |
| /admin-auth/login | POST | PUBLIC_BUT_RATE_LIMITED | Sem limite; validação incompleta | Força bruta/spam | 10/IP/10 min; 5/email/15 min; validação; cadastro com honeypot | WAF/limite compartilhado |
| /admin-auth/me | GET | ADMIN_REQUIRED | Guard admin por endpoint | Validar papel e existência da conta | Guard global + requireAdmin; 401/403; 60/admin/min | Homologar fluxo admin |
| /appointments | GET | ADMIN_REQUIRED | Sem autenticação | CRÍTICO: dados pessoais/status expostos | Admin obrigatório; seleção de cliente sem senha; DTO allowlist | Homologar fluxo admin |
| /appointments/dashboard/stats | GET | ADMIN_REQUIRED | Sem autenticação | CRÍTICO: dados pessoais/status expostos | Admin obrigatório; seleção de cliente sem senha; DTO allowlist | Homologar fluxo admin |
| /appointments/dashboard/today-schedule | GET | ADMIN_REQUIRED | Sem autenticação | CRÍTICO: dados pessoais/status expostos | Admin obrigatório; seleção de cliente sem senha; DTO allowlist | Homologar fluxo admin |
| /appointments/dashboard/notifications | GET | ADMIN_REQUIRED | Sem autenticação | CRÍTICO: dados pessoais/status expostos | Admin obrigatório; seleção de cliente sem senha; DTO allowlist | Homologar fluxo admin |
| /appointments | POST | PUBLIC_BUT_RATE_LIMITED | Público; atualizava cadastro por contato | CRÍTICO: alteração de cadastro e retorno de hash | 10/IP/10 min; 3/contato/30 min; sem atualizar cadastro; resposta mínima; trava por dia | Testar concorrência PostgreSQL em staging |
| /appointments/:id/confirm | PATCH | ADMIN_REQUIRED | Sem autenticação | CRÍTICO: dados pessoais/status expostos | Admin obrigatório; seleção de cliente sem senha; DTO allowlist | Homologar fluxo admin |
| /appointments/:id/cancel | PATCH | ADMIN_REQUIRED | Sem autenticação | CRÍTICO: dados pessoais/status expostos | Admin obrigatório; seleção de cliente sem senha; DTO allowlist | Homologar fluxo admin |
| /appointments/:id/complete | PATCH | ADMIN_REQUIRED | Sem autenticação | CRÍTICO: dados pessoais/status expostos | Admin obrigatório; seleção de cliente sem senha; DTO allowlist | Homologar fluxo admin |
| /appointments/:id/no-show | PATCH | ADMIN_REQUIRED | Sem autenticação | CRÍTICO: dados pessoais/status expostos | Admin obrigatório; seleção de cliente sem senha; DTO allowlist | Homologar fluxo admin |
| /appointments/:id/delete | PATCH | ADMIN_REQUIRED | Sem autenticação | CRÍTICO: dados pessoais/status expostos | Admin obrigatório; seleção de cliente sem senha; DTO allowlist | Homologar fluxo admin |
| /appointments/:id/reschedule | PATCH | ADMIN_REQUIRED | Sem autenticação | CRÍTICO: dados pessoais/status expostos | Admin obrigatório; seleção de cliente sem senha; DTO allowlist | Homologar fluxo admin |
| /appointments/:id/analyze | PATCH | ADMIN_REQUIRED | Sem autenticação | CRÍTICO: dados pessoais/status expostos | Admin obrigatório; seleção de cliente sem senha; DTO allowlist | Homologar fluxo admin |
| /availability | GET | PUBLIC_BUT_RATE_LIMITED | Público sem limite | Consulta cara/duração zero | 60/IP/min; validar data/IDs/serviços ativos/duração | WAF/limite compartilhado |
| /customer-auth/register | POST | PUBLIC_BUT_RATE_LIMITED | Sem limite; validação incompleta | Força bruta/spam | 10/IP/10 min; 5/email/15 min; validação; cadastro com honeypot | WAF/limite compartilhado |
| /customer-auth/login | POST | PUBLIC_BUT_RATE_LIMITED | Sem limite; validação incompleta | Força bruta/spam | 10/IP/10 min; 5/email/15 min; validação; cadastro com honeypot | WAF/limite compartilhado |
| /customer-auth/me | GET | AUTH_REQUIRED | JWT manual, sem papel obrigatório | Papel não verificado | JWT customer + conta existente; ID derivado do token | Sessão Bearer preservada |
| /customer-auth/me | PATCH | AUTH_REQUIRED | JWT manual, sem papel obrigatório | Papel não verificado | JWT customer + conta existente; ID derivado do token | Sessão Bearer preservada |
| /customer-auth/dashboard | GET | AUTH_REQUIRED | JWT manual, sem papel obrigatório | Papel não verificado | JWT customer + conta existente; ID derivado do token | Sessão Bearer preservada |
| /mail/test-customer | GET | ADMIN_REQUIRED | Público; envia emails por GET | ALTO: abuso do provedor | 404 em produção; admin obrigatório fora da produção | Não testar na versão antiga de produção |
| /mail/test-admin | GET | ADMIN_REQUIRED | Público; envia emails por GET | ALTO: abuso do provedor | 404 em produção; admin obrigatório fora da produção | Não testar na versão antiga de produção |
| /mail/test-confirmed | GET | ADMIN_REQUIRED | Público; envia emails por GET | ALTO: abuso do provedor | 404 em produção; admin obrigatório fora da produção | Não testar na versão antiga de produção |
| /mail/test-cancelled | GET | ADMIN_REQUIRED | Público; envia emails por GET | ALTO: abuso do provedor | 404 em produção; admin obrigatório fora da produção | Não testar na versão antiga de produção |
| /mail/test-rescheduled | GET | ADMIN_REQUIRED | Público; envia emails por GET | ALTO: abuso do provedor | 404 em produção; admin obrigatório fora da produção | Não testar na versão antiga de produção |
| /mail/test-no-show | GET | ADMIN_REQUIRED | Público; envia emails por GET | ALTO: abuso do provedor | 404 em produção; admin obrigatório fora da produção | Não testar na versão antiga de produção |
| /messages/customer | GET | AUTH_REQUIRED | JWT customer e dono pelo token | Sem limite de envios | Mantém dono; validação global e limite de envio | Paginar históricos grandes no futuro |
| /messages/customer | POST | AUTH_REQUIRED | JWT customer e dono pelo token | Sem limite de envios | Mantém dono; validação global e limite de envio | Paginar históricos grandes no futuro |
| /messages/customer/read | PATCH | AUTH_REQUIRED | JWT customer e dono pelo token | Sem limite de envios | Mantém dono; validação global e limite de envio | Paginar históricos grandes no futuro |
| /messages/admin/conversations | GET | ADMIN_REQUIRED | Guard admin por endpoint | Validar papel e existência da conta | Guard global + requireAdmin; 401/403; 60/admin/min | Homologar fluxo admin |
| /messages/admin/conversations/:id | GET | ADMIN_REQUIRED | Guard admin por endpoint | Validar papel e existência da conta | Guard global + requireAdmin; 401/403; 60/admin/min | Homologar fluxo admin |
| /messages/admin/conversations/:id | POST | ADMIN_REQUIRED | Guard admin por endpoint | Validar papel e existência da conta | Guard global + requireAdmin; 401/403; 60/admin/min | Homologar fluxo admin |
| /messages/admin/conversations/:id/read | PATCH | ADMIN_REQUIRED | Guard admin por endpoint | Validar papel e existência da conta | Guard global + requireAdmin; 401/403; 60/admin/min | Homologar fluxo admin |
| /services | GET | PUBLIC_OK | Somente serviços ativos | Baixo | Mantido público; limite global 300/IP/min | Nenhuma funcional |
| /services/admin/all | GET | ADMIN_REQUIRED | Guard admin por endpoint | Validar papel e existência da conta | Guard global + requireAdmin; 401/403; 60/admin/min | Homologar fluxo admin |
| /services | POST | ADMIN_REQUIRED | Guard admin por endpoint | Validar papel e existência da conta | Guard global + requireAdmin; 401/403; 60/admin/min | Homologar fluxo admin |
| /services/:id | PATCH | ADMIN_REQUIRED | Guard admin por endpoint | Validar papel e existência da conta | Guard global + requireAdmin; 401/403; 60/admin/min | Homologar fluxo admin |
| /services/:id | DELETE | ADMIN_REQUIRED | Guard admin por endpoint | Validar papel e existência da conta | Guard global + requireAdmin; 401/403; 60/admin/min | Homologar fluxo admin |
| /upload | POST | PUBLIC_BUT_RATE_LIMITED | Público, MIME image/* | Spam de disco/arquivo ativo | 5/IP/10 min; 5MB; JPEG/PNG/WebP com assinatura; UUID | Quota global, retenção e armazenamento privado |
| /admin/agenda | PAGE GET | ADMIN_REQUIRED | Presença de token no navegador | Token falso liberava shell | Valida /admin-auth/me antes de renderizar | HTTP shell pode retornar 200; redirect após hidratação; cookie/SSR pendente |
| /admin/dashboard | PAGE GET | ADMIN_REQUIRED | Presença de token no navegador | Token falso liberava shell | Valida /admin-auth/me antes de renderizar | HTTP shell pode retornar 200; redirect após hidratação; cookie/SSR pendente |
| /admin/login | PAGE GET | PUBLIC_BUT_RATE_LIMITED | Página pública | Limite necessário na API de submissão | Preservada; APIs de submissão limitadas | Teste visual de CSP |
| /admin/mensagens | PAGE GET | ADMIN_REQUIRED | Presença de token no navegador | Token falso liberava shell | Valida /admin-auth/me antes de renderizar | HTTP shell pode retornar 200; redirect após hidratação; cookie/SSR pendente |
| /admin/meu-negocio | PAGE GET | ADMIN_REQUIRED | Presença de token no navegador | Token falso liberava shell | Valida /admin-auth/me antes de renderizar | HTTP shell pode retornar 200; redirect após hidratação; cookie/SSR pendente |
| /admin | PAGE GET | ADMIN_REQUIRED | Presença de token no navegador | Token falso liberava shell | Valida /admin-auth/me antes de renderizar | HTTP shell pode retornar 200; redirect após hidratação; cookie/SSR pendente |
| /admin/solicitacoes | PAGE GET | ADMIN_REQUIRED | Presença de token no navegador | Token falso liberava shell | Valida /admin-auth/me antes de renderizar | HTTP shell pode retornar 200; redirect após hidratação; cookie/SSR pendente |
| /agendamento | PAGE GET | PUBLIC_BUT_RATE_LIMITED | Página pública | Limite necessário na API de submissão | Preservada; APIs de submissão limitadas | Teste visual de CSP |
| /cliente/cadastro | PAGE GET | PUBLIC_BUT_RATE_LIMITED | Página pública | Limite necessário na API de submissão | Preservada; APIs de submissão limitadas | Teste visual de CSP |
| /cliente/login | PAGE GET | PUBLIC_BUT_RATE_LIMITED | Página pública | Limite necessário na API de submissão | Preservada; APIs de submissão limitadas | Teste visual de CSP |
| /cliente/painel/mensagens | PAGE GET | AUTH_REQUIRED | Consulta autenticada no navegador | Sessão em localStorage | APIs reforçadas no backend | HTTP shell pode retornar 200; redirect após hidratação; cookie/SSR pendente |
| /cliente/painel | PAGE GET | AUTH_REQUIRED | Consulta autenticada no navegador | Sessão em localStorage | APIs reforçadas no backend | HTTP shell pode retornar 200; redirect após hidratação; cookie/SSR pendente |
| / | PAGE GET | PUBLIC_OK | Página pública | Limite necessário na API de submissão | Preservada; APIs de submissão limitadas | Teste visual de CSP |
| /sobre | PAGE GET | PUBLIC_OK | Página pública | Limite necessário na API de submissão | Preservada; APIs de submissão limitadas | Teste visual de CSP |
| /uploads/:arquivo | GET | PUBLIC_OK | URL pública | Fotos sensíveis acessíveis por link | Novos arquivos raster; CSP e nosniff | Migrar fotos para armazenamento privado sem quebrar links |

## Falhas corrigidas

- Listagem de agendamentos, dashboard e operações por ID eram públicas: agora exigem admin no backend, incluindo verificação da existência da conta no banco. Cliente recebe 403, ausência/token inválido recebe 401.
- Agendamento público não atualiza mais nome/telefone/email de um cliente existente; conta com senha exige login. Consultas relacionadas selecionam somente id/nome/email/telefone, sem hash de senha. POST público retorna apenas id, status, data e horário.
- Criação usa transação e trava PostgreSQL por dia para serializar a verificação de conflito e gravação entre criações simultâneas. Reagendamento continua com o fluxo existente; concorrência entre reagendamento e criação deve ser homologada e reforçada em uma etapa posterior.
- Validação global transform/whitelist/forbidNonWhitelisted, DTOs completos, conteúdo limitado, normalização de e-mail/telefone, serviço atualizado por allowlist. Honeypot no cadastro e agendamento.
- Disponibilidade rejeita lista excessiva, serviço inexistente/inativo e duração zero, evitando laço sem avanço.
- Mail de teste deixa de existir em produção. HTML de emails escapa nomes, observações e demais valores. Logs não imprimem erro bruto de Brevo, dados de cliente nem senha do seed.
- CORS deixa de aceitar todo *.vercel.app; somente origens exatas configuradas. Headers CSP, HSTS em produção, nosniff, frame denial, Referrer-Policy e Permissions-Policy adicionados. CSP mantém inline necessário pelo Next e origens específicas do Analytics já utilizado; nonce estrito fica para outra etapa.
- Erros padronizados e logs com rota/método/status/userId quando validado e HMAC de IP com sal efêmero. A propriedade message continua por compatibilidade com os serviços do frontend; não há stack/SQL/payload no retorno 500.
- Endereço padronizado no rodapé, Sobre e seed: Rua Mouzinho de Albuquerque, Loja D / Monte Choro, Albufeira / Código Postal 8200-356 / Portugal.

## JWT e sessão: constatações e pendências explícitas

JWT_SECRET já não possuía fallback no AppModule; agora a exigência é centralizada em getRequiredEnv. JWTs expiram em 7 dias; verificação de papel usa HS256 explicitamente. Nenhum JWT_SECRET é enviado ao frontend.

O sistema usa Bearer no Authorization, com token em localStorage e retorno accessToken no JSON de login/cadastro. Essa arquitetura foi preservada para não quebrar clientes em produção. Portanto **não foi atendida a meta de eliminar tokens de JSON/localStorage e usar cookies httpOnly/secure/sameSite**. Também não há revogação de JWT por logout (apenas remoção local) ou SSR que redirecione o shell antes do JavaScript. O painel admin agora valida a sessão na API antes de mostrar seus filhos, e todas as APIs internas estão protegidas independentemente do frontend. A migração de sessão requer cookies, CSRF, logout/revogação e implantação coordenada; não deve ser descrita como já realizada.

O seed tinha credencial administrativa padrão e impressão de senha. Agora exige SEED_ADMIN_PASSWORD e não imprime credenciais. Se o valor antigo foi usado, trocar a senha administrativa real e revisar acessos; não foi feita rotação remota. Esta entrega não limpa o histórico Git.

## Limites

| Operação | Limite |
| --- | --- |
| Qualquer endpoint Nest registrado | 300/IP/min, antes de autenticar |
| Login/cadastro (compartilhado) | 10/IP/10 min e 5/email/15 min |
| Criar agendamento | 10/IP/10 min e 3/email ou telefone/30 min |
| Disponibilidade | 60/IP/min |
| Admin autenticado | 60/admin/min |
| Cliente autenticado | 120/cliente/min |
| Enviar mensagem | 5/conta/10 min |
| Upload público | 5/IP/10 min, 5 MB, 1 arquivo |

Store em memória limitado a 50.000 chaves, com expiração e limpeza. Reinícios zeram limites e instâncias não compartilham estado. TRUST_PROXY precisa corresponder a proxies reais ou usuários podem compartilhar a mesma cota. Não há confiança automática em X-Forwarded-For. WAF/Redis/Upstash é pendência externa; arquivos estáticos e tráfego antes de chegar ao Nest precisam de proteção na borda. Não existe formulário de contato público separado; mensagens exigem login.

## Dependências

npm audit inicial: backend 35 achados (1 crítico); frontend continha achado crítico no Next. Aplicado npm audit fix sem force, atualização explícita Next/eslint-config-next 16.1.6 para 16.3.6 (mesma major), remoção de Nodemailer não usado (Brevo usa fetch), atualização de lockfiles. React manteve 19.2.3; Prisma permanece major 6 (cliente gerado 6.19.3).

Resultado final: frontend zero vulnerabilidades; raiz zero; backend 3 classificações altas na mesma cadeia deepmerge-ts -> @prisma/config -> prisma. A correção automática sugerida exige mudança incompatível/downgrade do Prisma; não foi aplicada. Trata-se de merge de configuração da ferramenta, não de uso direto de payload de cliente neste código; isso não equivale a ausência de risco. Sem críticas restantes. Reavaliar atualização suportada da ferramenta em entrega separada, sem override major não testado.

## Arquivos e configuração

Alterações concentradas em backend/src/common/security, autenticação, appointments, DTOs, upload, disponibilidade, mensagens, mail/logs, main/AppModule, frontend/next.config.ts, layout admin, chamadas de agenda/solicitações, formulários e endereços. Inventário completo do commit pode ser visto com git show --stat.

Variáveis: JWT_SECRET e DATABASE_URL existentes; NODE_ENV=production; FRONTEND_URL e/ou CORS_ORIGINS exatas; PUBLIC_API_URL (recomendado para validação de uploads); NEXT_PUBLIC_API_URL para chamadas e CSP; TRUST_PROXY somente após confirmar topologia. BREVO_API_KEY/MAIL_FROM/MAIL_FROM_NAME/ADMIN_NOTIFICATION_EMAIL preservadas. SEED_ADMIN_PASSWORD apenas para criação deliberada do administrador em ambiente novo; não executar seed em produção.

Se o banco conservar endereço antigo, atualizar manualmente **BusinessSetting.address** para Rua Mouzinho de Albuquerque, Loja D, Monte Choro, Albufeira, Código Postal 8200-356; city=Albufeira; country=Portugal. Não há atualização automática de registro existente.

## Verificação

- npm ci nos dois projetos; prisma generate no build.
- npm audit, npm audit fix (sem force), auditoria final e lockfiles.
- npm run lint: backend sem erros; frontend sem erros, com 12 avisos de código já existente (img/hooks/Analytics/export).
- npm run typecheck: backend e frontend aprovados.
- npm run security:test: 45 testes aprovados, incluindo smoke HTTP local sem banco/e-mail reais.
- npm run build: backend e frontend aprovados (Next 16.3.6).
- npm run security:smoke: comando disponível, sem mutações; executado via subprocesso no teste contra API isolada. Para frontend e produção configurar URLs conforme checklist.
- Busca final de endereços antigos; nenhuma ocorrência esperada em código/seed.

Testes manuais obrigatórios e sequência de deploy: SECURITY_CHECKLIST.md. Fotos públicas, cookies/revogação/SSR, validação em PostgreSQL real, concorrência de reagendamento, logs do provedor e rate limit compartilhado continuam pendentes. Não foi feita varredura invasiva no site em produção.

Referências: [OWASP REST Security](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html) e [OWASP HTTP Headers](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html).
