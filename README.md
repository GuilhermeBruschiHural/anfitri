# Anfitri

Plataforma de atendimento e CRM imobiliário com IA conversacional ponta a ponta.

## Visão geral

Anfitri automatiza o fluxo completo de pré-venda de uma imobiliária: lead entra → IA conversa, qualifica, envia mídias, negocia → agenda visita no calendário do corretor → corretor só aparece pra visita e fechamento.

## Arquitetura

Monorepo Turborepo:

```
anfitri/
├── apps/
│   ├── web/                 # Next.js 15 — painel corretor e admin
│   └── api/                 # NestJS — backend principal
├── packages/
│   ├── database/            # Prisma schema + migrations
│   ├── shared/              # Types, validators (zod), constantes
│   ├── ai/                  # Agente IA, prompts, tools
│   └── whatsapp/            # Cliente Meta Cloud API
├── infra/
│   ├── docker/              # Dockerfiles e docker-compose
│   └── scripts/             # Scripts de deploy e manutenção
└── docs/                    # Documentação técnica
```

## Stack

- **Frontend:** Next.js 15 (App Router), Tailwind, shadcn/ui, TanStack Query
- **Backend:** NestJS com Fastify adapter
- **Banco:** PostgreSQL 16 + pgvector
- **ORM:** Prisma
- **Cache/Filas:** Redis + BullMQ
- **Storage:** Cloudflare R2
- **Auth:** BetterAuth
- **IA:** Claude Sonnet 4.5 (Anthropic), Whisper (OpenAI), ElevenLabs, Voyage embeddings
- **WhatsApp:** Meta Cloud API
- **Pagamentos:** Stripe + Asaas
- **Observabilidade:** Langfuse, Sentry, PostHog
- **Deploy:** Railway (dev/staging), Hetzner VPS (prod)

## Primeiros passos

Pré-requisitos:
- Node.js 22 LTS
- pnpm 9+
- Docker e Docker Compose
- Postgres 16 (local ou container)

```bash
# Clone e instale
git clone git@github.com:anfitri/anfitri.git
cd anfitri
pnpm install

# Suba serviços locais (Postgres, Redis)
docker compose -f infra/docker/docker-compose.dev.yml up -d

# Copie envs
cp .env.example .env

# Rode migrations
pnpm db:migrate

# Inicie tudo
pnpm dev
```

## Scripts principais

- `pnpm dev` — sobe web e api em modo dev
- `pnpm build` — build de produção
- `pnpm test` — roda testes
- `pnpm lint` — linta tudo
- `pnpm db:migrate` — aplica migrations
- `pnpm db:studio` — abre Prisma Studio

## Estrutura de branches

- `main` — produção
- `develop` — staging
- `feature/*` — features
- `fix/*` — correções

## Documentação

Veja `/docs` para:
- `architecture.md` — visão arquitetural
- `lgpd.md` — compliance e tratamento de dados
- `runbook.md` — operação e incidentes
- `prompts.md` — prompts do agente IA
