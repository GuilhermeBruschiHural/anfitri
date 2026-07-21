# syntax=docker/dockerfile:1
# ---------------------------------------------------------------------------
# API (NestJS + Fastify) — imagem de produção.
# Monorepo pnpm + Prisma. Build no contexto da RAIZ do repo:
#   docker build -f apps/api/Dockerfile -t imobia-api .
# ---------------------------------------------------------------------------
FROM node:22-bookworm-slim AS base
ENV PNPM_HOME=/pnpm PATH="/pnpm:$PATH"
RUN corepack enable
WORKDIR /app

# ---- Build: instala tudo e builda o monorepo (Prisma generate incluso) ----
FROM base AS build
COPY . .
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile
RUN pnpm build

# ---- Runner: roda a API já compilada ----
FROM base AS runner
ENV NODE_ENV=production
# Copia o monorepo buildado preservando a estrutura pnpm (symlinks + client Prisma).
COPY --from=build /app ./
EXPOSE 3001
# Aplica as migrations pendentes e sobe a API. (Em múltiplas réplicas, rodar o
# migrate deploy num job separado — ver docs/deploy.md.)
CMD ["sh", "-c", "pnpm --filter @imobia/database db:migrate:deploy && node apps/api/dist/main.js"]
