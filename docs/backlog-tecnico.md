# Backlog técnico

Débito técnico identificado, mas não corrigido imediatamente. Cada item tem severidade (alta/média/baixa) e contexto.

## Aberto

### BT-020 — LGPD: intake público do titular + purge do R2 no erase (média)
O `DataRequest` (modelo LGPD art. 18) **não tem `organizationId`** — precisa de migration + relação p/ um inbox de solicitações do titular (formulário público onde o lead pede acesso/exclusão). Hoje as ações LGPD ficam na trilha `AuditLog` (org-scoped). Além disso, `LgpdService.eraseLead` faz soft-delete dos documentos, mas **não apaga o objeto no R2** — o purge do binário deve ser adicionado (chamar o storage). Registrado em 2026-07-10.

### BT-021 — Cobertura ampla de auditoria (interceptor) (baixa)
Hoje só as ações LGPD (`data.exported`/`data.erased`) gravam em `AuditLog`. §10.2 pede "audit log capturando todas as ações sensíveis". Adicionar um interceptor Nest (ou logar em lead.remove, document.delete, org.update, whatsapp connect/disconnect) para cobrir criação/edição/exclusão sensíveis sem tocar cada service manualmente. Registrado em 2026-07-10.

### BT-001 — Migrar config do Prisma para `prisma.config.ts` (baixa)
O Prisma 6.19 emite warning: `package.json#prisma` (usado para apontar o `seed`) está deprecado e será removido no Prisma 7. Migrar para `prisma.config.ts` antes de subir para a major 7.

### BT-002 — Verificar `--frozen-lockfile` no CI com pnpm 9.15.0 (média)
O `pnpm-lock.yaml` foi gerado localmente com pnpm 11.5.2; o CI e o campo `packageManager` usam 9.15.0. Ambos usam lockfile v9, mas convém rodar o CI (ou `corepack` com 9.15.0 local) para confirmar que o `pnpm install --frozen-lockfile` não acusa divergência.

### BT-003 — Lint do `apps/web` fora do `eslint .` da raiz (baixa)
A config flat da raiz ignora `apps/web/**` (o Next traz o próprio `next lint`). Ao criar o app web, garantir que o lint dele rode no CI (script próprio ou inclusão na config raiz).

### BT-004 — Extensões `pgcrypto`/`uuid-ossp` gerenciadas porém não usadas (baixa)
O schema declara as 5 extensões que o `init-extensions.sql` cria (para evitar drift). `pgcrypto` e `uuid-ossp` ainda não são usadas pelo modelo (IDs são `cuid()`, criptografia é app-level AES-256-GCM). Reavaliar se mantém ou remove (removendo também do init-extensions.sql + recriando volume).

### BT-005 — Busca semântica com `vector(1024)` exige SQL raw (média)
A coluna `embedding` é `Unsupported("vector(1024)")` no Prisma — não há API tipada. A tool `search_properties` (Semana 4) precisará de `$queryRaw` parametrizado para similaridade (`<=>`), além de criar índice ivfflat/hnsw em migration dedicada.

### BT-006 — Cobertura de testes ainda não instrumentada (média)
Meta do escopo: 60% global, 80% em billing/IA/auth/multi-tenancy. Configurar `vitest --coverage` (v8) por pacote e agregar no Turbo (`outputs: coverage/**`) quando houver volume de código que justifique.

### BT-007 — postcss <8.5.10 (moderada, transitiva via Next) (baixa)
`pnpm audit` aponta GHSA-qx2v-qp2m-jg93 (XSS no CSS stringify) em `postcss@8.4.31`, puxado por `next@15.5.19` (build-time). Não bloqueia o CI (`--audit-level=high`). Resolver quando o Next atualizar o postcss embutido ou via `pnpm.overrides` (`postcss: ">=8.5.10"`) — validando que não quebra o build do Next antes de fixar.

### BT-008 — Reconciliar schema Prisma com o modelo do functions.md (alta)
O `docs/functions.md` (spec do produto) traz um modelo de Imóvel **muito mais rico** que o `schema.prisma` atual: proprietário com múltiplos contatos + mídia de origem, IPTU/ITR, seguros (fiança/incêndio), padrão/situação, exclusividade/autorização, FGTS/financiamento, zoneamento, metragens (total/útil/comum/privativa), infraestrutura[], serviços[], lazer[], social, íntima, armários[], piso[], comissões[] (rateio multi-corretor), publicação multi-portais (+28), filial/multi-equipe, e fluxo de **aprovação por analista**. O pipeline também usa 5 estágios nomeados (Aguardando→Em Atendimento→Visita→Proposta→Fechado + Arquivado). Planejar migração incremental do schema (provavelmente normalizar características em tabelas de atributos + enums novos), alinhando ao escopo e aos docs de CRM que o humano vai fornecer. **Não** mexer no schema antes de receber esses docs e validar o modelo.

### BT-009 — Cookies de sessão cross-subdomain em produção (média)
Em dev (web :3000 / api :3001, host `localhost`) o cookie de sessão é compartilhado entre as portas, então funciona. Em produção (ex.: `app.imobia.com.br` / `api.imobia.com.br`) o cookie host-only da API não chega ao app. Configurar `advanced.crossSubDomainCookies` (domain `.imobia.com.br`) no BetterAuth quando definir os domínios de prod, e revisar `SameSite`/`Secure`.

### BT-010 — Onboarding e organizationId NOT NULL (parcialmente resolvido — 2026-06-16)
RBAC e onboarding **feitos**: `@Roles`/`RolesGuard` + `PATCH /api/organization` (OWNER/ADMIN), página `/app/configuracoes` e banner de onboarding (nomear a imobiliária / preencher CNPJ). **Pendente:** reforçar a integridade de `organizationId` em `users` (hoje nullable p/ acomodar o hook do BetterAuth) — avaliar NOT NULL + invariante de app numa migration dedicada.

### BT-012 — Endurecer `trustProxy` em produção (média)
O Fastify roda com `trustProxy: true`, então a chave de rate limit (e `req.ip`) vem do `X-Forwarded-For`. Atrás de **um** proxy confiável (Railway/Cloudflare) está OK, mas exposto direto um atacante poderia forjar o XFF e furar o limite por IP. Em prod, configurar `trustProxy` para confiar só no hop/IP do proxy conhecido (não `true` cego). Levantado na implementação do BT-011.

### BT-015 — Hardening do webhook WhatsApp p/ go-live (parcial — 2026-07-10)
Da revisão adversarial do Módulo 5. **Feito:** teto de respostas da IA por
conversa/minuto antes de invocar o LLM (`AI_MAX_REPLIES_PER_MIN`, default 10) —
sob flood, para de gastar LLM. **Pendente:** rate limit dedicado por `phoneNumberId`
no endpoint; debounce/coalescência de mensagens; teto de gasto (circuit breaker) por
org; janela de frescor por timestamp (anti-replay, além da idempotência). Máscara de
PII no log já aplicada (telefone mascarado; não loga payload/token).

### BT-016 — Download de mídia do WhatsApp sem SSRF (alta, quando ativar mídia)
Só baixar mídia resolvendo o media id via Graph API oficial, com allowlist de hosts da
Meta, limite de tamanho (20MB), timeout, content-type esperado e bloqueio de IPs
privados/link-local. Nunca seguir URL arbitrária do payload.

### BT-017 — Rotação de chave de criptografia (média)
A cripto usa formato `v1:iv:tag:ct` com chave derivada por SHA-256 do `ENCRYPTION_KEY`.
Para rotação sem downtime: incluir key-id no envelope (`v1:<keyId>:...`), manter keyring
(chaves ativas/antigas), decifrar com a indicada e recifrar tokens de forma preguiçosa.
Exigir `ENCRYPTION_KEY` de alta entropia (≥32B aleatórios) no boot e documentar
`openssl rand -base64 32`. Se um dia aceitar passphrase, usar scrypt/argon2 com salt.

### BT-018 — Tipos de mensagem não suportados viram TEXT (baixa)
No parser do webhook (`packages/whatsapp/webhook.schema.ts`), tipos como `reaction`,
`order`, `system`, `button` caem no schema permissivo e são mapeados para `TEXT`,
gerando mensagem INBOUND com conteúdo `[text]` enganoso. Mapear para um tipo
distinto (ex.: ignorar reaction/status, ou rotular como `INTERACTIVE`/`SYSTEM`).
Achado no review adversarial do Módulo 5 (baixo — cosmético, sem risco de segurança).

### BT-019 — Corrida na conversa interna do lead (baixa)
`getOrCreateInternalConversation` faz findFirst+create sem atomicidade, e o
`@@unique([leadId, whatsappAccountId])` não deduplica quando `whatsappAccountId`
é NULL (Postgres trata NULLs como distintos), então sob concorrência podem surgir
duplicatas de conversa interna. Baixo (notas manuais, baixa concorrência). Mitigar
com índice único parcial (`WHERE whatsappAccountId IS NULL`) ou upsert atômico.

### BT-014 — Verificação de e-mail no convite/signup (média)
Com `requireEmailVerification: false`, o aceite de convite casa pelo e-mail no signup
(ADR-0003). Um atacante que conheça um e-mail convidado poderia se cadastrar antes do
convidado e assumir a vaga (com a role do convite). Mitigar ativando verificação de
e-mail quando houver provedor (Resend) — exige credencial externa. Até lá, o risco é
baixo (precisa adivinhar um e-mail convidado dentro da janela de 7 dias).

### BT-013 — Storage do throttler para multi-instância (baixa)
`@nestjs/throttler` está com storage em memória: os limites são **por instância**. Em deploy com >1 réplica o limite efetivo multiplica pelo nº de instâncias. Quando escalar horizontalmente, trocar para storage compartilhado (Redis via `@nest-lab/throttler-storage-redis` ou similar). Levantado na implementação do BT-011.

## Resolvido

### BT-011 — Rate limiting em endpoints sensíveis (resolvido — 2026-06-16)
Implementado em duas camadas: **@fastify/rate-limit** (`global: false`) na ponte de auth `/api/auth/*` (20/min por IP, anti brute-force, 429 com mensagem PT) — necessário porque essa rota roda fora do Nest; e **@nestjs/throttler** (`APP_GUARD` global, default 200/min por IP) nos controllers Nest, com `@Throttle` apertando o upload de fotos para 30/min e `@SkipThrottle` isentando `/health`. Testes: integração do throttler (`app.throttler.test.ts`) + e2e (`scripts/e2e-rate-limit.sh`, 7/7). Follow-ups: BT-012 (trustProxy) e BT-013 (storage multi-instância).

### BT-022 — Bundle da landing imersiva (RESOLVIDO 2026-08-13) (baixa)
A rota `/preview` (nova landing GSAP + Three.js, ADR-0005) fica ~288KB First Load
JS pelo peso do Three.js — acima do alvo de 200KB (§4.7), porém isolada dessa rota
(o app `/app/*` não é afetado). Se a direção for aprovada: dynamic-import do
`CinematicStage` (code-split do three em chunk sob demanda, mantendo o herói textual
no HTML p/ SEO), avaliar `three` slim/tree-shaking, e medir Web Vitals no mobile.
Registrado em 2026-08-13.
