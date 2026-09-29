# Validação e implantação segura

Não foi feito teste de carga, envio de e-mail, alteração de cliente ou agendamento no banco de produção. Não executar seed para atualizar o endereço. As marcações abaixo são tarefas de homologação, não testes já realizados.

## Antes do deploy

- [ ] Revisar `SECURITY_AUDIT.md`, principalmente as limitações de sessão, arquivos e dependências.
- [ ] Render: manter `JWT_SECRET` privado, aleatório e forte, `DATABASE_URL` e as configurações Brevo existentes. O backend não inicia sem JWT_SECRET.
- [ ] Definir `NODE_ENV=production`.
- [ ] Conferir `FRONTEND_URL=https://sublimepes.agendaclinte.com.br`.
- [ ] Definir `CORS_ORIGINS` com origens HTTPS exatas separadas por vírgula. Incluir o domínio oficial e somente os domínios Vercel realmente usados. Não usar `*`, sufixos genéricos, caminhos ou barra final.
- [ ] Conferir `PUBLIC_API_URL=https://api.agendaclinte.com.br` no Render e `NEXT_PUBLIC_API_URL=https://api.agendaclinte.com.br` na Vercel. O primeiro valida URLs de imagens; o segundo também compõe a CSP no build.
- [ ] Verificar a topologia de proxy do Render. Configurar `TRUST_PROXY` apenas com IPs/CIDRs dos proxies confiáveis. Sem isso, o limite pode agrupar clientes sob o IP do proxy. Nunca configurar confiança irrestrita nem copiar X-Forwarded-For diretamente.
- [ ] Se a conta inicial veio do seed antigo, trocar sua senha: havia uma senha padrão versionada e impressa pelo seed. Corrigir o arquivo não revoga a senha antiga nem apaga o histórico.
- [ ] Homologar com uma cópia isolada do banco e envio de e-mail desativado/simulado. A criação agora usa transação e trava PostgreSQL por dia: testar duas solicitações simultâneas para o mesmo horário.
- [ ] Verificar registros legados com e-mails que diferem apenas em maiúsculas/minúsculas e telefones com diferentes formatações. Não foi feita deduplicação destrutiva.
- [ ] Publicar primeiro o frontend compatível, que envia Bearer nas listagens de agenda e solicitações, e depois o backend. Publicar backend antes pode bloquear essas duas telas do frontend antigo.

## Aba anônima

- [ ] `/`, `/sobre` e `/agendamento` abrem; serviços e contato estão nessas páginas, não existem `/servicos` ou `/contato` separados.
- [ ] `/admin`, `/admin/dashboard`, `/admin/agenda`, `/admin/solicitacoes`, `/admin/meu-negocio`, `/admin/mensagens` redirecionam para login após hidratação e não mostram conteúdo interno.
- [ ] `/cliente/painel` e `/cliente/painel/mensagens` exigem login.
- [ ] `/dashboard`, `/painel` e `/api/admin/*` são rotas inexistentes: devem permanecer 404.
- [ ] APIs administrativas e de cliente retornam 401 sem token; token adulterado/expirado também retorna 401.
- [ ] `/mail/test-*` retorna 404 em produção. Não testar endpoints antigos antes de implantar a proteção: eles poderiam enviar e-mail.

## Cliente e administrador

- [ ] Cliente A acessa somente seu perfil, painel e conversa; passar customerId de B em query não muda o dono, e em body é rejeitado.
- [ ] Token de cliente recebe 403 ao listar agendamentos, editar serviços, alterar status e acessar mensagens admin.
- [ ] Admin faz login, abre agenda/solicitações/dashboard, confirma/cancela/reagenda/finaliza e cria/edita serviço.
- [ ] Trocar finalPrice por negativo, enviar role/id/customerId extra e mensagens vazias/maiores que 2000 caracteres resulta em 400.
- [ ] Logout e redirecionamento funcionam. Sessão atual continua Bearer/localStorage: não afirmar que há cookies httpOnly ou revogação instantânea.

## Agendamento e antispam (somente staging para repetições)

- [ ] Convidado novo agenda normalmente; conta já cadastrada com senha precisa entrar para usar seus dados. Visitante não altera cadastro existente.
- [ ] Cliente agenda para si; opção de outra pessoa envia solicitação sem associá-la à conta logada.
- [ ] Cadastro aceita nome/telefone/e-mail válidos e senha de 8 a 72 caracteres; campo invisível preenchido é rejeitado.
- [ ] JPEG/PNG/WebP até 5 MB funciona. SVG/HTML, MIME falso e arquivo maior são rejeitados. Testar upload no celular.
- [ ] Repetir login/cadastro bloqueia por IP (10/10 min) e e-mail (5/15 min); agendamento por IP (10/10 min) e telefone/e-mail (3/30 min).
- [ ] Disponibilidade bloqueia acima de 60/min; mensagens e upload acima de 5/10 min. Não repetir testes de spam na produção.
- [ ] E-mails mantêm aparência e escapam textos fornecidos pelo cliente. Recebimento real é teste manual autorizado com destinatário de teste.

## Produção após deploy

- [ ] Verificar home, login admin/cliente, formulário e imagens; confirmar ausência de violações CSP que afetem funcionalidades, FullCalendar e Analytics.
- [ ] Confirmar endereço no rodapé e Sobre: Rua Mouzinho de Albuquerque, Loja D / Monte Choro, Albufeira / Código Postal 8200-356.
- [ ] Se necessário, atualizar somente `BusinessSetting.address` para `Rua Mouzinho de Albuquerque, Loja D, Monte Choro, Albufeira, Código Postal 8200-356`, mantendo `city=Albufeira` e `country=Portugal`. Selecionar o registro correto; não executar seed nem update sem filtro.
- [ ] Executar smoke somente de leitura: configurar `SECURITY_API_URL` e `SECURITY_FRONTEND_URL` e executar `npm run security:smoke`. O script não testa envio/login nem comprova redirect de páginas renderizadas no cliente.
- [ ] Monitorar 401/403/429/500 e comparar IPs anonimizados para detectar agrupamento pelo proxy. Não registrar token/senha/payload.

## Pendências externas e futuras

Rate limit em memória é provisório: reinícios zeram contadores e réplicas não compartilham estado. Configurar WAF no caminho real da API (Cloudflare ou equivalente) e/ou Redis/Upstash antes de escalar. WAF apenas na Vercel não protege chamadas diretas ao Render.

Migrar Bearer/localStorage para sessão em cookies httpOnly/secure/sameSite, com defesa CSRF e revogação, em uma entrega coordenada e homologada. Hoje o shell HTML privado pode responder 200; a proteção efetiva dos dados é no backend e o redirect é no navegador. Fotos antigas continuam públicas por URL; armazenamento privado com links temporários exige migração dos links já existentes.

Rollback: guardar o commit anterior. Priorizar corrigir a configuração/compatibilidade do frontend; reverter o backend reabre os riscos documentados. Esta entrega não altera schema nem executa migration/seed.
