# STATUS

## 2026-06-08

### Concluído
- [chore] Fundação do monorepo: `tsconfig.base.json`, ESLint flat (`eslint.config.mjs`), Prettier, `.npmrc`, task `typecheck` no Turbo, lint na raiz via `eslint .`.
- [feat/db] Pacote `@anfitri/database`: singleton do PrismaClient, barrel de tipos/enums, seed de desenvolvimento idempotente, scripts (`db:migrate`, `db:migrate:dev`, `db:migrate:deploy`, `db:seed`, `db:studio`, `db:reset`).
- [feat/db] Primeira migration `init` aplicada (baseline não-destrutivo via `migrate diff` + `migrate deploy`): 16 tabelas + join `_PropertyBroker` + 5 extensões. `migrate status` = up to date.
- [feat/shared] Pacote `@anfitri/shared`: constantes de planos (limites/preços do escopo), utils de telefone (E.164 + máscara LGPD), utils monetários (centavos↔BRL), validators Zod, tipos de paginação/erro.
- Infra dev: Postgres 16 (pgvector) + Redis de pé via Docker Compose; seed populando org demo (3 imóveis, 1 lead).

### Em andamento
- [feat/api] Bootstrap do `apps/api` (NestJS + Fastify, validação de env com Zod, health check).

### Bloqueado
- Nenhum bloqueio. Credenciais externas (Anthropic, Meta, Google, etc.) ainda não necessárias nesta fase.

### Próximo
- [feat/api] `apps/api` com `/health`.
- [feat/web] `apps/web` (Next.js 15) com landing mínima + páginas legais (`/termos`, `/privacidade`, `/lgpd`).

### Métricas
- Testes: 25 passando (21 shared + 4 database, incluindo 2 de integração com banco real). Cobertura: ainda não medida (a configurar).
- Build / Typecheck / Lint: verdes.
- TODOs/FIXMEs no código: 0.
- Backlog técnico: ver `docs/backlog-tecnico.md` (6 itens).
- Vulnerabilidades (pnpm audit): não auditado ainda nesta sessão.
- Progresso MVP: fundação (Semana 1) — monorepo + banco + pacotes base prontos; apps pendentes.
