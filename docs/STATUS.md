# STATUS

## 2026-06-09

### Concluído
- [feat/web] **Nova identidade visual + landing ImobIA**: branco + verde luxuoso com fundo tecnológico estilo HUD/Jarvis (rede neural em `canvas`, anéis girando, grid, glow), animado e com `prefers-reduced-motion`. Fontes Inter + Space Grotesk. Hero + seção de módulos (do `functions.md`) + faixa da ImobIA + CTAs. Build estático verde (7 rotas), render verificado ao vivo.
- [feat/web] **Shells de `/login` e `/signup`** na nova identidade (UI apenas; backend de auth na Semana 2).
- [chore] Marca unificada para **ImobIA** em toda a prosa/docs (pacotes seguem `imobia`/`@imobia`).
- [docs] `functions.md` (spec do produto) incorporado ao repo; decisão de identidade movida para `docs/validated/`.

### Próximo
- Reconciliar schema Prisma com o modelo rico do `functions.md` (Módulo 1) — ver BT-008; aguardando os docs de CRM do humano.
- Semana 2: backend de auth (BetterAuth) ligando os shells de login/signup; multi-tenant.

### Métricas
- Testes: 34 (sem alteração — UI nova é shell). Build/typecheck/lint verdes. Web First Load ~107KB (< 200KB).
- Pendências de validação: 1 (textos legais). Identidade visual: **direção aprovada** (iterações bem-vindas).

---

## 2026-06-08

### Concluído
- [chore] **Rename Anfitri → ImobIA** em todo o projeto: pacotes `@imobia/*`, raiz `imobia`, pasta do repo `imobia/`, infra dev (containers/banco/usuário `imobia`), CI, `.env(.example)`, docs e marca. Banco recriado e migrado; build/typecheck/test/lint verdes. Casing: "ImobIA" (texto) / `imobia` (escopo/IDs).
- [chore] Fundação do monorepo: `tsconfig.base.json`, ESLint flat, Prettier, `.npmrc`, task `typecheck` no Turbo, lint na raiz via `eslint .`.
- [feat/db] Pacote `@imobia/database`: singleton do PrismaClient, barrel de tipos/enums, seed idempotente, scripts de migration/studio/seed/reset.
- [feat/db] Migration `init` aplicada (baseline não-destrutivo): 16 tabelas + join `_PropertyBroker` + 5 extensões. `migrate status` = up to date.
- [feat/shared] Pacote `@imobia/shared`: constantes de planos, utils de telefone (E.164 + máscara LGPD), utils monetários, validators Zod, tipos.
- [feat/api] `apps/api` (NestJS 11 + Fastify): env validado com Zod, `/health` (liveness) e `/health/ready` (readiness com ping ao banco), helmet + CORS allowlist. Verificado ao vivo (200/200).
- [feat/web] `apps/web` (Next.js 15 + Tailwind 4 + Inter): landing mínima e páginas legais (`/termos`, `/privacidade`, `/lgpd`) com banner de rascunho. Build estático OK (5 rotas, 102KB First Load).
- Infra dev: Postgres 16 (pgvector) + Redis via Docker; seed com org demo (3 imóveis, 1 lead).

### Em andamento
- (transição para Semana 2)

### Bloqueado
- Nada técnico. Pendências de validação humana (não bloqueantes agora) abertas no INBOX: identidade visual e textos legais.

### Próximo (Semana 2 — Auth + WhatsApp básico)
- [feat/auth] Integrar BetterAuth no `apps/api` (users/sessions, login email+senha, Google OAuth).
- [feat/web] Páginas `/login` e `/signup` + middleware de proteção.
- [feat/whatsapp] Webhook Meta (`GET`/`POST /webhooks/meta`) com verificação HMAC + idempotência; fila `whatsapp:incoming` (BullMQ).

### Métricas
- Testes: 34 passando (21 shared + 4 database [2 de integração real] + 9 api). Cobertura: a configurar (BT-006).
- Build / Typecheck / Lint: verdes em todos os 4 pacotes/apps.
- `/health` e `/health/ready` verificados ao vivo; web buildando estático.
- TODOs/FIXMEs no código: 0.
- Backlog técnico: 6 itens (`docs/backlog-tecnico.md`).
- Pendências de validação: 2 (INBOX), nenhuma bloqueante.
- Progresso MVP: **Semana 1 (Fundação) concluída** na parte de engenharia (monorepo, banco, pacotes base, API com health, web com landing+legais). Restam itens administrativos seus (CNPJ, Meta, domínio, contas externas).
