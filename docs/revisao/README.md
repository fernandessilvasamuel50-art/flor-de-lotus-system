# Sublime Pés · revisão da agenda e do site

As capturas mostram dados fictícios. Os nomes, valores e contadores servem apenas para verificar a interface. A [lista de ficheiros da implementação](ficheiros.txt) inclui as novas aquarelas.

| Ecrã | Telemóvel · WebKit | Computador · Chromium |
| --- | --- | --- |
| Agenda | [390 px](agenda390webkit.jpg) | [1366 px](agenda1366chromium.jpg) |
| Início | [390 px](inicio390webkit.jpg) | [1366 px](inicio1366chromium.jpg) |
| Marcação | [Seleção](agendamento390webkit.jpg) | [Serviços](agendamento1366chromium.jpg) · [Valor da consulta](valorchromium.jpg) |
| Sobre | | [Gabinete](sobre1366chromium.jpg) |
| Gestão | [Marcar retorno em Chromium](retorno.jpg) | [Painel](dashboard1366chromium.jpg) |

As cinco aquarelas foram geradas para a interface. A ilustração de podologia usa o gesto da referência enviada, com luva, instrumento rotativo e apoio. Os ficheiros WebP têm canal alfa e são servidos em tamanhos adaptados ao ecrã.

## Diagnóstico e alterações

- As células do calendário tentavam mostrar mais texto do que comportavam. A grelha atual apresenta dois resumos e um acesso às restantes marcações, ou um contador em ecrãs estreitos. A lista do dia contém todos os atendimentos por ordem cronológica.
- O dia da consulta é armazenado à meia-noite UTC e a hora é guardada em separado. Ao converter a meia-noite para o fuso do Brasil, a interface podia mostrar a véspera. A aplicação preserva o dia civil e usa Europe/Lisbon para determinar o dia e a hora atuais. Nenhuma data histórica foi reescrita.
- Os preços de catálogo podiam entrar nos totais sem uma cobrança registada. Os totais usam apenas consultas concluídas com valor informado. Zero entra na média. A ausência de valor fica sinalizada. Um conjunto de serviços é contabilizado em conjunto para evitar repartir o valor sem fundamento. O nome mostrado acompanha o catálogo atual. A comparação usa meses civis, incluindo o mês corrente ainda incompleto.
- A primeira mensagem por ler desencadeia um aviso. O servidor serializa as operações por conversa e consulta mensagens por ler persistidas. A leitura pelo painel indica as mensagens vistas. O aviso não contém o texto da conversa e conduz ao painel protegido. Falha de entrega ou interrupção após a gravação pode deixar o ciclo sem aviso. Não há fila de reenvio.
- Os retornos usam o cliente original e a duração atual do serviço ativo de podologia. Exigem uma consulta concluída, uma data posterior e disponibilidade. O preço é opcional na conclusão. O reagendamento e o cancelamento continuam disponíveis nos pedidos.
- A imagem do gabinete foi retirada do vídeo enviado, aos 14 segundos. A marcação do SPA conserva a opção de anexar uma fotografia. O carregamento deixou de ser obrigatório para este serviço.

## Verificação local

- PostgreSQL isolado, sem credenciais do fornecedor de correio. Migrações aplicadas localmente. Build Next.js e NestJS, TypeScript e 45 testes Jest aprovados. ESLint com cinco avisos e zero erros.
- Chromium em Europe/Lisbon e WebKit em America/Sao_Paulo. Larguras e alturas de 320×568, 375×667, 390×844, 430×932, 768×1024, 1080×1920, 1366×768, 1920×1080 e 2560×1080. Medição da largura do documento em 13 páginas, incluindo área do cliente e administração. Sem deslocamento horizontal do documento. Inspeção visual por amostragem.
- Agenda simulada com 0, 1, 8 e 12 marcações, nomes e serviços extensos, estados mistos e retorno. Navegação de mês, semana e dia, regresso a hoje, detalhe, conclusão, correção para zero, criação de retorno e abertura de conversa no painel.
- Marcação sem conta, seleção múltipla, SPA com e sem fotografia, confirmação explícita com edição do telefone, conversa e histórico. No ensaio do anexo o endereço da imagem foi normalizado para a origem autorizada antes da validação local.
- O script frontend/scripts/clinic-test.mjs usa uma base local descartável com um serviço ativo de podologia. Cria dados de teste. Verifica transições de horário de verão, 70 envios concorrentes, leitura e novo ciclo, valores ausentes, zero, correção, cancelamentos, duplicações, conflitos e privacidade da nota.

- O ensaio com dois rascunhos e resposta atrasada confirmou o isolamento entre conversas. A interceção local de pedidos ao fornecedor de correio validou o destinatário de teste, a ausência de dados do cliente e o link para a área administrativa. A navegação por esse link sem sessão abriu o início de sessão e regressou às mensagens após autenticação.
- A API devolveu 403 ao cliente que tentou criar um retorno ou corrigir uma cobrança. A administração recebeu 400 ao tentar usar uma data passada, um preço negativo ou casas decimais a mais. O histórico do cliente omitiu a nota interna. Uma consulta com retorno associado não pode ser eliminada.

## Antes de aprovar

Verificar o teclado virtual e os gestos no Safari de um iPhone físico. Confirmar a entrega numa caixa de teste autorizada. A prévia da Vercel não substitui estes ensaios. A publicação em produção executa as migrações Prisma para os retornos e a configuração do SPA.
