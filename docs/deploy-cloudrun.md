# Deploy da API — Google Cloud Run + Postgres gerenciado (Neon)

Por quê: a VPS (e2-micro, 1 GB) já roda a Evolution e não aguenta a nossa API +
Postgres. Solução: a **API vai pra Cloud Run** (serverless, escala a zero, URL HTTPS
pública, mesmo ecossistema GCP do seu Firebase) e o **banco pra Neon** (Postgres
gerenciado, free tier, com `pgvector`). A VPS segue só com a Evolution. Ver ADR-0004.

O webhook das mensagens recebidas passa a chegar na URL pública da Cloud Run — é o
que faltava pra fechar o loop cliente → IA.

---

## Pré-requisitos (você)

- **Google Cloud**: use o **mesmo projeto do seu Firebase** (projeto Firebase É um
  projeto GCP). Instale o `gcloud` e rode `gcloud auth login`.
- **Neon** (neon.tech, free): crie um projeto Postgres. Pegue as **duas** connection
  strings: a **pooled** (para o app) e a **direct/unpooled** (para migrations).

> Não crio contas nem toco em painéis (§11.5) — você cria e me passa/usa os valores.

---

## 1. Banco: migrations (uma vez, com a URL DIRETA)

O migration inicial já cria as extensões (`vector`, `pg_trgm`, `pgcrypto`, `unaccent`,
`uuid-ossp`) — o Neon permite todas. Rode do seu computador:

```bash
DATABASE_URL="<NEON_DIRECT_URL>" pnpm --filter @imobia/database db:migrate:deploy
# opcional — dados demo (login dono@demo.imobia.com.br / Demo@12345):
DATABASE_URL="<NEON_DIRECT_URL>" pnpm --filter @imobia/database db:seed
```

> Use a **direct URL** para migrations (o pooler/pgBouncer do Neon não suporta o
> protocolo de migration). O app usa a **pooled**.

---

## 2. Build da imagem (Cloud Build)

```bash
PROJECT=<seu-projeto-gcp>
REGION=southamerica-east1                 # São Paulo
IMAGE=$REGION-docker.pkg.dev/$PROJECT/imobia/api

gcloud config set project $PROJECT
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com
gcloud artifacts repositories create imobia --repository-format=docker --location=$REGION 2>/dev/null || true

# builda com o nosso Dockerfile (apps/api) e publica:
gcloud builds submit --config infra/cloudbuild.api.yaml --substitutions=_IMAGE=$IMAGE .
```

---

## 3. Deploy na Cloud Run (2 passos — a URL só existe após o 1º deploy)

**Passo A — primeiro deploy** (sem API_URL/webhook ainda). O `--command`/`--args`
sobrescreve o CMD da imagem para **NÃO** rodar migrate no start (serverless):

```bash
gcloud run deploy imobia-api \
  --image $IMAGE --region $REGION --platform managed --allow-unauthenticated \
  --command node --args apps/api/dist/main.js \
  --min-instances 0 --max-instances 2 --cpu 1 --memory 512Mi \
  --set-env-vars NODE_ENV=production \
  --set-env-vars DATABASE_URL="<NEON_POOLED_URL>" \
  --set-env-vars BETTER_AUTH_SECRET="<32+ chars>" \
  --set-env-vars ENCRYPTION_KEY="<hex 32 bytes>" \
  --set-env-vars ANTHROPIC_API_KEY="<sua chave>" \
  --set-env-vars ANTHROPIC_MODEL="claude-opus-4-8" \
  --set-env-vars EVOLUTION_API_URL="http://SEU_ORACLE:8080" \
  --set-env-vars EVOLUTION_API_KEY="<apikey global>" \
  --set-env-vars EVOLUTION_WEBHOOK_TOKEN="<seu token>" \
  --set-env-vars APP_URL="https://app.seu-dominio"     # onde o web vai rodar
```

Anote a **URL** que ele imprime (ex.: `https://imobia-api-abc123-rj.a.run.app`).

**Passo B — completa com a URL pública** (API_URL + webhook das mensagens):

```bash
URL="https://imobia-api-abc123-rj.a.run.app"
gcloud run services update imobia-api --region $REGION \
  --update-env-vars API_URL="$URL",EVOLUTION_WEBHOOK_URL="$URL"
```

A partir daí, toda instância nova criada pelo onboarding por QR já aponta o webhook
para `"$URL/api/webhooks/whatsapp/evolution?token=<token>"` automaticamente.

> **Segredos:** o ideal é usar o **Secret Manager** (`--set-secrets` em vez de
> `--set-env-vars`) para `DATABASE_URL`, `BETTER_AUTH_SECRET`, `ENCRYPTION_KEY`,
> `ANTHROPIC_API_KEY`, `EVOLUTION_API_KEY`, `EVOLUTION_WEBHOOK_TOKEN`. Posso montar
> os comandos de Secret Manager quando você quiser.

---

## 4. Fechar o loop do WhatsApp

1. Suba o web (local ou deploy) apontando `NEXT_PUBLIC_API_URL="$URL"`.
2. Configurações → WhatsApp → **Conectar por QR Code** → escaneie com o número de teste.
3. Mande uma mensagem de outro número → a IA responde. Loop completo.

> ⚠️ §11.1: Evolution/Baileys é canal **não oficial** (risco de ban) — ok p/ número
> de teste; produção reavaliar (Meta oficial ou Evolution em modo Cloud API).

---

## Notas

- **min-instances**: `0` = grátis parado, mas 1ª mensagem após ociosidade tem cold
  start (~1–3s; a Evolution reentrega). Para o webhook nunca perder o 1º hit, use
  `--min-instances 1` (custo pequeno).
- **Conexões**: use a URL **pooled** do Neon no app (Cloud Run pode ter várias
  instâncias). Migrations, a **direct**.
- **Região**: `southamerica-east1` (SP) minimiza latência com a Evolution no Brasil.
- **Web**: o Next roda bem na **Vercel** (recomendado) ou também na Cloud Run — mas,
  para o teste do WhatsApp, só a API precisa ser pública.
- **CORS**: `APP_URL` precisa ser a origem real do web (o CORS da API é allowlist).
  Não afeta o webhook (server-to-server), só o painel no navegador.
