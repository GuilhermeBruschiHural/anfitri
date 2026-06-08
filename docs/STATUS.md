# STATUS

## 2026-06-08

### Concluído
- [chore] Fundação do monorepo: `tsconfig.base.json`, ESLint flat (`eslint.config.mjs`), Prettier, `.npmrc`, task `typecheck` no Turbo, lint na raiz via `eslint .`.
- [feat/db] Pacote `@anfitri/database`: singleton do PrismaClient, barrel de tipos/enums, seed de desenvolvimento idempotente, scripts (`db:migrate`, `db:migrate:dev`, `db:migrate:deploy`, `db:seed`, `db:studio`, `db:reset`).
- [feat/db] Primeira migration `init` aplicada (baseline não-destrutivo via `migrate diff` + `migrate deploy`): 16 tabelas + join `_PropertyBroker` + 5 extensões. `migrate status` = up to date.
- [feat/shared] Pacote `@anfitri/shared`: constantes de planos (limites/preços do escopo), utils de telefone (E.164 + máscara LGPD), utils monetários (centavos↔BRL), validators Zod, tipos de paginação/erro.
- [feat/api] Bootstrap do `apps/api` (NestJS 11 + Fastify): `ConfigModule` global com validação de env via Zod (falha cedo, exige secrets em produção), `HealthModule` com `/health` (liveness) e `/health/ready` (readiness checando o banco → 503 se fora), helmet + CORS allowlist. Verificado ao vivo: 200/200, headers de segurança presentes.
- Infra dev: Postgres 16 (pgvector) + Redis de pé via Docker Compose; seed populando org demo (3 imóveis, 1 lead).

### Em andamento
- [feat/web] Bootstrap do `apps/web` (Next.js 15 + Tailwind): landing mínima + páginas legais.

### Bloqueado
- Nenhum bloqueio. Credenciais externas (Anthropic, Meta, Google, etc.) ainda não necessárias nesta fase.

### Próximo
- [feat/web] `apps/web` com landing e páginas `/termos`, `/privacidade`, `/lgpd`.
- Fechamento da Semana 1; iniciar Semana 2 (Auth + webhook Meta).

### Métricas
- Testes: 34 passando (21 shared + 4 database [2 de integração real] + 9 api). Cobertura: ainda não medida (a configurar — BT-006).
- Build / Typecheck / Lint: verdes.
- `/health` e `/health/ready` verificados ao vivo (200/200, banco 24ms).
- TODOs/FIXMEs no código: 0.
- Backlog técnico: ver `docs/backlog-tecnico.md` (6 itens).
- Vulnerabilidades (pnpm audit): não auditado ainda nesta sessão.
- Progresso MVP: Semana 1 — monorepo + banco + pacotes base + API com health prontos; falta `apps/web`.
