# Deploy do painel de propostas (Cloudflare Workers + D1)
Feito por Michel Brotherhood.

**Caminho rápido (recomendado):** `npm i && npm run setup` faz tudo abaixo sozinho (login, D1, tabelas, segredos, build, deploy, seed) e pode ser repetido. Ele ignora `CLOUDFLARE_API_TOKEN` do ambiente.

**Passo a passo manual:** rode dentro da pasta do projeto, com `CLOUDFLARE_API_TOKEN` **desativado** (`unset CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID`) e logado via `npx wrangler login`.

```bash
npm i

# 1) banco D1 — copie o database_id impresso para wrangler.jsonc (campo d1_databases[0].database_id)
npx wrangler d1 create propostas-behood

# 2) tabelas
npx wrangler d1 migrations apply propostas-behood --remote

# 3) segredos (nunca ficam no repositório)
npx wrangler secret put ADMIN_PASSWORD     # a senha do painel; use algo longo
openssl rand -hex 32 | npx wrangler secret put SESSION_SECRET

# 4) build + deploy
npm run build && npx wrangler deploy

# 5) BRAVUS como rascunho (link NÃO publicado)
npx wrangler d1 execute propostas-behood --remote --file=db/seed-bravus.sql
```

Depois: Worker → Settings → Domains & Routes → Custom domain `propostas.behood.com.br`
(a zona `behood.com.br` precisa estar na Cloudflare).

## Como funciona
- `/` painel (exige senha). Sessão: cookie HttpOnly + SameSite=Strict, 7 dias, 8 tentativas/15 min por IP.
- Cada proposta tem link próprio `/p/<código>` (código aleatório de 10 caracteres). Só existe depois de **Publicar link**.
- Publicar grava um snapshot. Editar depois NÃO muda o que o cliente vê até clicar em **Atualizar link**.
- **Desativar** tira o link do ar (404); o código se mantém se publicar de novo.
- A visão do cliente nunca recebe briefing nem verba informada.
- Métricas: visualizações (sem contar as suas, logado) e cliques em "Aceitar proposta".
- Propostas antigas salvas só no navegador: o painel mostra o botão "Enviar para o servidor".

## Desenvolvimento local
```bash
printf 'ADMIN_PASSWORD=...\nSESSION_SECRET=...\n' > .dev.vars     # não commitar
npx wrangler d1 migrations apply propostas-behood --local
npm run build && npx wrangler dev
```


## Proposta do Projeto Grael

`npm run setup` cria também o **Projeto Grael** como rascunho (`db/seed-grael.sql`, idempotente: rodar de novo não duplica nem altera outras propostas). O link só existe depois de **Publicar link** no painel. Valor, parcelas, prazo, textos e seções são editáveis em Pacotes.


## Contratos (dentro do painel)
Menu **Contratos** (`/contratos/`), com o mesmo login. O cliente assina em `/c/<código>`.
- Cole o texto, marque campos com `{{Nome do campo}}` (linhas `# ` viram título, `## ` subtítulo), gere o link e envie.
- O cliente preenche, pede alteração ou assina (digitada ou desenhada). Ao assinar, o PDF (com hash SHA-256, data/hora, IP e trilha de eventos) vai por e-mail ao cliente e a `webmaster@behood.com.br`.
- Entrega confirmada para as duas partes → texto, assinatura, PDF e e-mail do cliente são apagados; fica só número, título, nome, data e hash. Se falhar, o contrato fica retido, há reenvio diário (cron) e botão "Reenviar agora"; passados 7 dias sem sucesso, o conteúdo é apagado.
- E-mail pela Titan (`smtp.titan.email:465`): ative *Configurações → Configurar apps de terceiros* no webmail da caixa e informe a senha no `npm run setup` (`--reset-smtp` para trocar). O remetente é o próprio `webmaster@behood.com.br`.
- É assinatura eletrônica simples com trilha de auditoria, sem certificado ICP-Brasil. Para contratos de alto valor, valide com um advogado.
- Só texto: .docx/PDF ainda não são lidos.

## Contratos a partir de PDF (v15)

- **Migração nova** `0003_contratos_pdf.sql`: `npm run setup` já aplica (ou `npx wrangler d1 migrations apply propostas-behood --remote`).
- Painel `/contratos/`: **Importar PDF** → Destinatário → Campos → Enviar. O cliente recebe o PDF original com os campos por cima; o PDF final leva os dados nas posições escolhidas, mais o certificado e a trilha de auditoria.
- **Leitura inteligente**: roda no navegador (pdf.js em `public/vendor/pdfjs`, Apache-2.0), por regras sobre o texto do PDF (linhas `____`, rótulos como "CPF:", `[NOME]`, "__ de __ de 20__", linhas de assinatura). Não faz OCR: PDF escaneado exige posicionar os campos à mão. Sempre confira o resultado; em cada linha de assinatura mantenha só a do cliente.
- Limites: PDF até **1 MB**, 40 páginas, sem senha, sem páginas rotacionadas (limite de 2 MB por linha do D1; acima disso o caminho é R2).
- Tipos de campo: assinatura, rubrica, data (automática), nome (automático), texto, observações. "Cobrir texto original" apaga com branco o `[NOME]`/`__ de __` embaixo do valor.
- O original e os campos são apagados na entrega confirmada, como o resto do contrato.

## v16 · edição de contratos em PDF

- Etapa 2: **"cliente só assina"** (campos de texto não aparecem) e **testemunhas (0, 1 ou 2)**. A testemunha informa nome/documento e assina na mesma página do cliente; você posiciona o campo dela na etapa 3 (só PDF importado; contrato em texto não tem testemunha).
- Editor: desfazer/refazer (Ctrl+Z / Ctrl+Shift+Z), duplicar (Ctrl+D), rubrica repetida em todas as páginas, avisos antes de enviar (sobreposição, campo minúsculo, na borda, sem nome, várias assinaturas).
- "Abrir como cliente": com você logado, a página do cliente abre com aviso e botão de assinar desativado, sem registrar visualização.
- Sem migração nova (as opções ficam no JSON do layout).

## v17 · Proposta Zostty
`npm run setup` cria a proposta **Zostty** (Essential R$ 3.500 e Premium R$ 6.500) como **rascunho**, em `db/seed-zostty.sql`. É idempotente: rodar de novo não duplica nem altera outras propostas. O link só existe depois de **Publicar link** no painel.
- Ordem do documento: apresentação → o que está incluído (Essential, Premium) → comparativo → investimento → metodologia, manutenção opcional, responsabilidades e considerações → condições e aceite.
- Pagamento: Essential 50/50 (R$ 1.750 + R$ 1.750); Premium 50/25/25 (R$ 3.250 + R$ 1.625 + R$ 1.625). Manutenção (Essential Care R$ 250/mês, Premium Care R$ 350/mês) está só como texto na seção opcional e nas condições.
- Nenhuma migração nova. Valores, textos e seções são editáveis em Pacotes e Seções.

## v17.1 · Zostty: chatbot no Premium e serviços opcionais
A proposta da Zostty já criada no banco **não** é atualizada pelo `npm run setup` (a seed é idempotente). Para aplicar a nova versão:
`npx wrangler d1 execute propostas-behood --remote --file=db/update-zostty.sql`
- Premium passa a incluir **Chatbot de atendimento no website** (escopo, destaques e comparativo); valor continua R$ 6.500.
- Nova seção **Serviços opcionais**: Agentes de IA e Pentest, ambos com valor mediante consulta (também citado nas condições).
- O SQL reescreve o conteúdo e mantém id, número, status, cliente e slug. Edições manuais feitas no painel nesse conteúdo são perdidas. O link publicado só muda após **Atualizar link**.

## Proposta Vanessa Oliveira (site de busca por psicólogas)
Criada como **rascunho** em `db/seed-vanessa.sql` (idempotente: rodar de novo não duplica nem altera outras propostas). O link só existe após **Publicar link** no painel.
- Dois planos alternativos, cada um com duas condições de pagamento (por etapas 50/30/20 ou à vista com 15% de desconto):
  - **Essencial**: R$ 2.400 por etapa (1.200 + 720 + 480, total não exibido no cartão) ou R$ 2.040 à vista. Sem painel administrativo (a Behood libera os perfis aprovados pela cliente) e sem SEO.
  - **Completo** (recomendado): R$ 4.200 por etapa (2.100 + 1.260 + 840, total não exibido no cartão) ou R$ 3.000 à vista (desconto de R$ 1.200). Painel administrativo + SEO técnico.
  - Prazo de 10 a 15 dias úteis nos dois. Manutenção inclusa por 3 meses após a publicação; depois, negociada.
- Primeira entrega (página de apresentação) na semana do aceite. Operacionalmente, no Essencial cada aprovação de CRP exige uma ação da Behood.
- As migrações `0005` a `0009_update_vanessa.sql` reescrevem o conteúdo da Vanessa já criada pela 0004 (mantém id, número, status, cliente e slug). Se ela já tinha link publicado, use **Atualizar link** no painel.
- Ordem do documento: objetivo → escopo → etapas e prazo → investimento → próximo passo → condições → aceite.
- Para criar no banco: `npx wrangler d1 execute propostas-behood --remote --file=db/seed-vanessa.sql` (ou `npm run setup`).

## Deploy automático com banco (Workers Builds)
Propostas novas entram como migração em `migrations/` (INSERT idempotente, sempre como rascunho). Para o deploy aplicar sozinho, em Cloudflare → Worker `propostas-behood` → Settings → Builds, troque o **Deploy command** para:
`npm run deploy:ci`
(o script aplica as migrações e faz o deploy; evita problemas de interpretação do comando encadeado na Cloudflare). O token de build precisa de permissão **D1: Edit**. Depois disso, cada merge na `main` publica o site e cria as propostas novas no banco; é só abrir o painel e clicar em **Publicar link**.

## Proposta Silvio Bamboli (blog de finanças pessoais)
Criada como **rascunho** pela migração `0010_seed_silvio.sql` (também em `db/seed-silvio.sql`; idempotente). O link só existe após **Publicar link** no painel.
- Dois planos alternativos, pagamento 50% na contratação + 50% na conclusão: **Essencial** R$ 2.500 (1.250 + 1.250, 10 dias úteis) e **Personalizado** R$ 4.500 (2.250 + 2.250, 20 dias úteis). Suporte de 30 dias nos dois.
- Ordem do documento segue o briefing: apresentação → comparativo → publicação → publicidade e afiliados → ajustes → processo → responsabilidades → não incluído → prazo e suporte → investimento → próximo passo → condições → aceite.
- Novo tipo de seção `mid` (depois do comparativo, antes do investimento), disponível também no editor de seções do painel.
