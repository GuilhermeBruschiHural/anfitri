# Deploy — ImobIA

Guia para subir a ImobIA em produção/staging. O app **sobe funcional em modo mock**
(IA e WhatsApp desligados) só com banco + segredos de auth/cripto; as chaves da
Anthropic/Meta acendem os recursos reais depois.

## Componentes
- **Postgres 16 com pgvector** (extensão usada pelo schema).
- **Redis 7** (cache/rate-limit; opcional no MVP, mas recomendado).
- **API** — NestJS/Fastify, porta 3001.
- **Web** — Next.js 15 (output standalone), porta 3000.

Artefatos prontos no repo:
- `apps/api/Dockerfile`, `apps/web/Dockerfile`, `.dockerignore`
- `infra/docker/docker-compose.prod.yml` (self-host tudo-em-um)
- `.env.production.example` (template de variáveis)

---

## Variáveis mínimas para subir
Gere os segredos:
```bash
openssl rand -hex 32   # BETTER_AUTH_SECRET
openssl rand -hex 32   # ENCRYPTION_KEY
```
Obrigatórias: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `ENCRYPTION_KEY`, `APP_URL`,
`API_URL`, `NEXT_PUBLIC_API_URL`. As demais (Anthropic, Meta, R2, Google) são
opcionais — sem elas o recurso correspondente fica em mock/desligado.

> `NEXT_PUBLIC_API_URL` é embutido no **build** do web. Rebuild a imagem do web
> ao mudar de ambiente/URL.

---

## Opção A — Self-host (um servidor com Docker)
Mais simples para um staging navegável.
```bash
cp .env.production.example .env.production   # preencha os segredos
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production up -d --build
```
- A API roda `prisma migrate deploy` no start (aplica o schema).
- Acesse: web em `http://SEU_IP:3000`, API em `http://SEU_IP:3001`.
- Coloque um reverse proxy (Caddy/Nginx/Traefik) com TLS na frente e aponte
  `app.` → web:3000 e `api.` → api:3001.

## Opção B — Host gerenciado (Railway / Render / Fly)
Recomendado para produção (TLS, escala, backups gerenciados).
1. **Banco**: crie um Postgres **com pgvector** (Neon, Supabase, Railway PG, RDS…)
   e habilite a extensão: `CREATE EXTENSION IF NOT EXISTS vector;`. Copie a
   `DATABASE_URL`. Crie um Redis se o host oferecer.
2. **API**: novo serviço a partir de `apps/api/Dockerfile` (context = raiz do repo).
   Defina as env vars (as mesmas do `.env.production.example`). Comando padrão do
   Dockerfile já roda o migrate + start.
3. **Web**: novo serviço a partir de `apps/web/Dockerfile`, passando o build-arg
   `NEXT_PUBLIC_API_URL=https://SUA_API`. Exponha a porta 3000.
4. Aponte os domínios e ajuste `APP_URL`/`API_URL` para as URLs finais (CORS e
   `trustedOrigins` do BetterAuth leem dessas variáveis).

> Vercel serve bem o **web** (Next), mas a **API** (Fastify long-running) precisa
> de um host Node persistente (Railway/Render/Fly) — não é serverless.

---

## Pós-deploy
1. **Primeiro acesso**: abra `APP_URL`, faça o signup — cria a organização (OWNER).
2. **Dados demo** (opcional, staging): `pnpm --filter @imobia/database db:seed`
   dentro do container da API (login `dono@demo.imobia.com.br` / `Demo@12345`).
3. **Acender a IA**: preencha `ANTHROPIC_API_KEY` e rode a bateria de validação
   (`pnpm --filter @imobia/ai test:battery`) antes de expor ao público (§3.5).
4. **WhatsApp**: preencha `META_APP_SECRET`/`META_WEBHOOK_VERIFY_TOKEN`, conecte o
   número em Configurações e cadastre a URL do webhook (`API_URL/api/webhooks/whatsapp`)
   no app da Meta.

## Notas / pendências
- Migrations: em múltiplas réplicas da API, rode `db:migrate:deploy` num job único
  (não em cada réplica) para evitar corrida. Hoje o start da API roda o migrate.
- Imagens: os Dockerfiles copiam o monorepo buildado (confiável, porém grande);
  slimming (turbo prune / pnpm deploy) fica como otimização futura — ver backlog.
- Backups: configure snapshot/PITR do Postgres no host (critério §10.2).
