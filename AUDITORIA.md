# Auditoria técnica do MedFreela

Data: 4 de dezembro de 2026. Base analisada: commit `060ee27`, código Next.js,
Prisma, rotas de API, páginas públicas e configuração de deploy.

## Corrigido nesta revisão

| Prioridade | Problema verificado | Correção |
| --- | --- | --- |
| Crítica | Documentos de identidade e credenciais eram gravados em `public/uploads`, acessível directamente por URL e pela configuração Nginx documentada. | Novos documentos ficam em `private/uploads`; a rota `/api/files` verifica o dono/permissão. O deploy migra os ficheiros existentes. O README contém as regras Nginx para bloquear caminhos antigos. |
| Crítica | Multicaixa Express e TPA simulavam aprovações e podiam marcar pagamentos como confirmados sem cobrança real. | O endpoint antigo responde sempre 503; métodos automáticos retirados dos formulários; publicação/reserva rejeita esses métodos na API. Transferência manual só mostra dados bancários confirmados por configuração. |
| Crítica | Cinco rotas financeiras tratavam qualquer administrador como master porque liam `adminRole` de um token que não continha esse campo. | Passaram a consultar `requireAdminAccess` e a função confirma função actual na base de dados. O acesso a recibos e documentos também respeita o módulo administrativo. |
| Alta | O campo `equipamentos` podia sobrescrever campos do plantão, incluindo o estado que condiciona o pagamento. | Apenas dez campos booleanos conhecidos são aceites; valores, vagas, datas e propriedade da sala são validados. |
| Alta | A API de avaliações permitia criar classificações sem vínculo comprovado com o serviço. Os formulários apresentavam sucesso sem gravar dados. | Avaliações limitadas a reserva ou plantão concluído e a autor/destinatário corretos. Os formulários submetem à API e só confirmam após resposta de sucesso. |
| Alta | O repositório público continha `medfreela_dump.sql` com registos de utilizadores, documentos e outros dados. | O dump foi removido da versão actual e ignorado pelo Git. O histórico anterior ainda o contém. |
| Média | A página pública mostrava métricas fictícias; o painel de plantões e as páginas de salas da clínica usavam dados de demonstração; falhas de notificações mostravam avisos inventados. | Métricas e dados fictícios removidos. As páginas consultam/gravam dados reais; falhas de notificações mostram erro. |
| Média | Tokens assinados podiam continuar válidos após as oito horas do cookie. Backups incluíam apenas a base de dados. | Validade temporal verificada no servidor; backup inclui documentos e fotografias com permissões restritas. |
| Alta | O lockfile continha 19 avisos de segurança de produção, incluindo dois críticos. | Next.js, Prisma, Nodemailer, Zod e Sharp actualizados; dependências transitivas corrigidas, incluindo `effect` por override temporário. `npm audit --omit=dev` reporta zero avisos. |

## Antes da publicação no VPS

1. Actualizar o Nginx para devolver 404 em `/uploads/medicos/` e
   `/uploads/clinicas/`, testar com `nginx -t` e recarregar. Isto deve ocorrer
   **antes** do deploy para cortar o acesso directo aos documentos legados.
2. Confirmar se o dump removido continha dados reais. Se sim, avaliar a
   exposição do histórico do Git e os passos de resposta adequados. A limpeza
   desse histórico requer uma decisão separada porque reescreve commits públicos.
3. Investigar pagamentos antigos com `referenciaExt` igual a
   `MCX_APPROVED` ou `TPA_APPROVED`. A aplicação podia tê-los marcado como
   confirmados sem cobrança; os saldos, recibos e serviços associados precisam
   de reconciliação com movimentos bancários reais.
4. Confirmar NIB, banco e titular antes de configurar
   `NEXT_PUBLIC_PAYMENT_BANK_NIB`, `NEXT_PUBLIC_PAYMENT_BANK_NAME` e
   `NEXT_PUBLIC_PAYMENT_BANK_HOLDER`. Sem estes dados, a plataforma orienta
   o utilizador a contactar o suporte.
5. Fazer backup, executar `deploy.sh`, confirmar a migração dos documentos,
   reiniciar o processo e testar os fluxos de clínica, profissional, avaliação,
   administração e transferência manual com contas de teste.

## Trabalho ainda necessário

| Prioridade | Item | Critério de conclusão |
| --- | --- | --- |
| Alta | Integração real de pagamentos | Escolher prestador autorizado, obter credenciais de teste/produção, confirmar pagamentos apenas por callback autenticado ou reconciliação verificável, tratar idempotência, falhas e estornos. Até lá o pagamento automático permanece indisponível. |
| Alta | Validação com base de dados | Executar os testes de integração existentes contra uma base isolada e testar publicação, contratação, reservas, avaliações, pagamentos e saques de ponta a ponta. O clone auditado não tinha `DATABASE_URL`. |
| Alta | Histórico do dump | Decidir se os registos eram reais e, se necessário, planear limpeza do histórico e substituição de credenciais expostas sem interromper outros clones/deploys. |
| Média | Deploy de schema | `deploy.sh` ainda usa `prisma db push`. Conciliar o estado das migrações já existentes no VPS e passar para `prisma migrate deploy` antes de alterações futuras ao schema. |
| Média | Qualidade de código | O lint geral ainda reporta 48 erros e 32 avisos em páginas e rotas não abrangidas por esta correção. Resolver por fluxo, sem desactivar regras globalmente. |
| Média | Operação e recuperação | Testar uma restauração completa do PostgreSQL e dos ficheiros, verificar permissões de `private/uploads`, logs, alertas e a execução do cron no VPS. |
| Média | Conteúdo legal e mensagens financeiras | Rever com a equipa responsável as afirmações de escrow, comissões, compensações e prazos para que correspondam ao fluxo bancário efectivamente utilizado. |
| Média | Dependência transitiva do Prisma | Retirar o override de `effect` quando `@prisma/config` incluir a versão corrigida e repetir o build e os testes. |
| Alta | Porta interna do Next.js | O exemplo de arranque anterior escutava em todas as interfaces. O README e o arranque inicial do PM2 foram corrigidos para `127.0.0.1`; verificar e corrigir o `start-server.sh` já existente no VPS. |

## Validação realizada

- 20 testes focados passaram: autenticação, migração de documentos, bloqueio do
  gateway simulado e rejeição de escritas inválidas.
- `npx tsc --noEmit` passou após as alterações.
- Uma compilação Next.js completa passou com URL de base de dados fictícia,
  apenas para validar build; não houve ligação à base real.
- Lint dos novos componentes, páginas de salas, página administrativa e
  utilitários alterados passou. O lint geral ainda tem os 48 erros e 32 avisos indicados.
- A suíte completa executou os 20 testes unitários com sucesso; duas suítes de
  integração não iniciaram porque este clone não tem `DATABASE_URL` nem base isolada.
- `npm audit --omit=dev`: zero avisos após a actualização das dependências;
  o override de `effect` foi validado pelos testes e pelo build.

Esta é uma auditoria estática e de compilação. Não inclui teste de intrusão,
inspecção da base de dados de produção nem confirmação dos movimentos bancários.
