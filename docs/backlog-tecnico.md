# Backlog técnico

Débito técnico identificado, mas não corrigido imediatamente. Cada item tem severidade (alta/média/baixa) e contexto.

## Aberto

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

### BT-011 — Rate limiting em endpoints sensíveis (média)
Auth (`/api/auth/*`), upload de fotos (`POST /api/properties/:id/photos`) e servir foto (`GET .../photos/:photoId`) não têm rate limiting (CLAUDE §4.8). Adicionar throttling transversal (ex.: `@nestjs/throttler`) — upload ~poucos/min por usuário, auth agressivo por IP. Levantado na revisão do upload de fotos.

## Resolvido

(vazio)
