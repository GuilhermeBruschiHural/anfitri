# Handoff — 2026-06-08 — Semana 1 (Fundação) concluída

## O que foi feito nesta sessão

Saímos do "marco zero" (só docs + schema) para um monorepo funcional, instalado, migrado e com todos os portões de qualidade verdes.

- **Tooling do monorepo:** `tsconfig.base.json` (strict + flags de segurança de tipos), ESLint flat (`eslint.config.mjs`), Prettier, `.npmrc`, task `typecheck` no Turbo, lint na raiz via `eslint .`.
- **`@anfitri/database`:** singleton do PrismaClient, barrel de tipos/enums, seed idempotente, scripts de migration. **Migration `init` criada e aplicada** (16 tabelas + join + 5 extensões).
- **`@anfitri/shared`:** constantes de planos, utils de telefone (E.164 + máscara LGPD), utils monetários, validators Zod, tipos.
- **`apps/api`:** NestJS 11 + Fastify, env validado com Zod, `/health` e `/health/ready` (com ping ao banco), helmet + CORS allowlist. **Verificado ao vivo.**
- **`apps/web`:** Next.js 15 + Tailwind 4 + Inter, landing mínima + páginas legais placeholder. Build estático OK.

Commits na branch `feature/fundacao-monorepo` (4 commits acima do `chore: estrutura inicial`).

## Estado exato

- Branch: `feature/fundacao-monorepo` (ainda **não** mergeada em `main`/`develop`).
- `pnpm build` / `pnpm typecheck` / `pnpm test` (34 testes) / `pnpm lint` → **todos verdes**.
- Docker dev (Postgres pgvector + Redis) de pé; banco migrado e com seed.
- 2 pendências de validação no INBOX (identidade visual, textos legais) — **não bloqueantes**.
- 7 itens em `backlog-tecnico.md`.

## Como retomar o ambiente

```bash
cd anfitri
docker compose -f infra/docker/docker-compose.dev.yml up -d   # Postgres + Redis
pnpm install
# .env já existe localmente (gitignored); DATABASE_URL aponta pro Postgres do Docker
pnpm --filter @anfitri/database db:migrate    # aplica migrations (idempotente)
pnpm --filter @anfitri/database db:seed        # opcional: dados demo
pnpm build && pnpm test                        # sanity check
pnpm --filter @anfitri/api dev                 # sobe a API em :3001 (carrega ../../.env)
pnpm --filter @anfitri/web dev                 # sobe o web em :3000
```

## Próximos passos imediatos (Semana 2 — Auth + WhatsApp)

1. **Decisão pendente:** mergear `feature/fundacao-monorepo` em `develop` (criar a branch `develop`) ou seguir commitando nela. Não há `develop` ainda.
2. **BetterAuth no `apps/api`:** users/sessions (tabelas já existem no schema), login email+senha (Argon2id), Google OAuth (capturar refresh token do Calendar). Guard de autenticação + middleware multi-tenant (filtro por `organizationId`).
3. **Frontend:** `/login`, `/signup`, middleware de proteção de rotas.
4. **Webhook Meta:** `GET /webhooks/meta` (verificação) e `POST /webhooks/meta` (HMAC + idempotência), parser de payload, persistência em `messages`/`conversations`, fila `whatsapp:incoming` (BullMQ — Redis já está de pé).

## Contexto crítico pra quem continuar

- **Migrations com extensões:** o `init-extensions.sql` cria as extensões antes de existir histórico → não rode `prisma migrate dev` num banco "sujo" sem baseline (ele pede `reset`, que é destrutivo e exige consentimento). O baseline já está feito; daqui pra frente `prisma migrate dev` funciona normal. O schema gerencia as 5 extensões pra evitar drift.
- **Vitest + NestJS:** `apps/api` usa transform SWC (`vitest.config.ts`) pra decorators/metadata. Novos testes de DI devem rodar nesse setup.
- **Lint:** `apps/web` é ignorado pelo `eslint .` da raiz (BT-003). `consistent-type-imports` está off em `apps/api` (DI por tipo).
- **Multi-tenant:** ainda **não** há enforcement de `organizationId` em queries — implementar junto com auth (prioridade de segurança).
- **pnpm:** local 11.5.2, CI/packageManager 9.15.0 — validar `--frozen-lockfile` no CI (BT-002).
