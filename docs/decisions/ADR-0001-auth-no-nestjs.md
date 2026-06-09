# ADR-0001: Autenticação (BetterAuth) executada na API NestJS

**Data:** 2026-06-09
**Status:** aceito

## Contexto

Precisamos de login/senha + Google OAuth + sessões para o painel. A stack já define
**BetterAuth** (escopo §6.1) e o `architecture.md` posiciona o **AuthModule no NestJS**
(API centraliza auth e protege os endpoints do CRM).

O BetterAuth tem integração *first-class* com Next.js e não tem adapter oficial para
Fastify (a API usa NestJS + Fastify). Avaliou-se rodar o auth no Next.js (mais simples),
mas o humano optou por manter o auth na **API**, conforme o `architecture.md`.

## Decisão

- O BetterAuth roda na **API (`apps/api`)**, servido em `/api/auth/*`.
- Adapter **Prisma** sobre o client compartilhado `@imobia/database` (mesmo Postgres).
- O handler web-standard do BetterAuth é montado no Fastify via uma ponte
  (constrói um `Request` a partir da requisição Fastify, chama `auth.handler`, escreve a
  `Response` de volta — incluindo múltiplos `set-cookie`).
- O front (`apps/web`) usa o **client React do BetterAuth** apontando para `API_URL`,
  com `credentials: include`; CORS da API libera `APP_URL` com credenciais.
- Tabelas do BetterAuth (`user`, `session`, `account`, `verification`) são reconciliadas
  no schema Prisma, preservando os campos multi-tenant (`organizationId`, `role`).
- No signup por e-mail, um hook cria a **Organização** (imobiliária, plano TRIAL) e marca
  o usuário como **OWNER**.

## Consequências

- **+** Auth centralizado na API; endpoints do CRM validam sessão pela mesma instância/banco.
- **+** Aderente ao `architecture.md`.
- **−** Ponte manual no Fastify (sharp edge): atenção a body cru, múltiplos `set-cookie` e URL base.
- **−** Cookies cross-origin em dev (web :3000 → api :3001): exige CORS com credenciais e
  `SameSite`/`crossSubDomainCookies` corretos (em prod, subdomínios sob `imobia.com.br`).

## Alternativas consideradas

- **Auth no Next.js (web):** integração mais simples e menos código, mas desvia do
  `architecture.md` e descentraliza a validação de sessão da API. Descartada pelo humano.
