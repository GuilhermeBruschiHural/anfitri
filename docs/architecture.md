# Arquitetura técnica Anfitri

## Visão geral

Anfitri é uma plataforma SaaS multi-tenant que combina CRM imobiliário com agente de IA conversacional. Toda imobiliária (organização) é isolada logicamente; dados nunca cruzam fronteira de organização.

## Princípios

1. **Multi-tenancy por linha (row-level)**: toda tabela com dados de cliente carrega `organizationId`. Middleware no backend força filtro por org em toda query.
2. **Eventual consistency aceitável**: stats (contadores) podem estar atrasados segundos. Verdade absoluta apenas em transações críticas (agendamento, billing).
3. **Idempotência em integrações**: webhooks Meta podem chegar duplicados. Toda operação que cria recurso usa idempotency key.
4. **Defense in depth**: validação no frontend, no backend, no banco (constraints), em rate limiting.
5. **LGPD desde o primeiro dia**: audit log de todas operações sensíveis, soft delete, retenção configurável, endpoints de titular.

## Camadas

### Frontend (Next.js 15, App Router)

- **Rotas autenticadas**: `/app/*` (painel corretor e admin)
- **Rotas públicas**: `/`, `/login`, `/sobre`, `/precos`, `/lgpd`
- **API Routes**: apenas para callbacks (Google OAuth) e webhooks que precisam de proximidade com frontend
- **Realtime**: SSE conectando ao backend para atualizações de conversas
- **State**: TanStack Query pra server state, Zustand pra UI state pontual

### Backend (NestJS modular)

Módulos:
- **AuthModule**: BetterAuth integration, sessions, Google OAuth
- **OrgModule**: gestão de organizações, planos, billing
- **UserModule**: usuários e corretores
- **PropertyModule**: imóveis, busca, fotos
- **LeadModule**: leads, qualificação, distribuição
- **ConversationModule**: conversas e mensagens
- **WhatsAppModule**: integração Meta Cloud API, webhook receiver, sender
- **AIModule**: agente IA, prompts, tools, observabilidade
- **CalendarModule**: integração Google Calendar, agendamento
- **VisitModule**: visitas, briefing, lembretes
- **ImportModule**: jobs de importação, parser LLM
- **BillingModule**: Stripe, Asaas, webhooks
- **LGPDModule**: data requests, exports, deleções

### Filas (BullMQ)

Filas separadas por tipo de trabalho:
- `whatsapp:incoming` — processa mensagens recebidas
- `whatsapp:outgoing` — envia mensagens, com retry e rate limit
- `ai:agent` — execução do agente (pode demorar 5-30s)
- `ai:summary` — sumarização periódica de conversas
- `import:properties` — importação em lote
- `calendar:sync` — sincronização com Google Calendar
- `notification:email` — emails via Resend
- `lgpd:exports` — geração de exports

### IA (camada de aplicação)

Pacote `@anfitri/ai` isola:
- **Prompts**: system prompts versionados (cada versão é testável)
- **Tools**: funções que o agente pode chamar (typed via Zod)
- **Memory**: gestão de contexto curto e longo prazo
- **Guardrails**: validação de output, prevenção de prompt injection
- **Observability**: tracing via Langfuse

Fluxo de uma mensagem:
1. Webhook Meta → fila `whatsapp:incoming`
2. Worker lê, persiste Message, dispara fila `ai:agent`
3. Worker IA: carrega contexto (lead, conversa, org), constrói prompt, chama Claude
4. Claude responde com tool calls ou texto final
5. Tool calls executam, output volta pro Claude (loop até resposta final)
6. Resposta vai pra fila `whatsapp:outgoing`
7. Worker envia via Meta API, persiste Message, atualiza Conversation

## Decisões controversas e por quê

### Por que NestJS e não Hono/Express?

- NestJS dá estrutura modular que paga em projeto deste tamanho
- DI nativo facilita testes
- Decorators e Guards padronizam validação, auth, rate limit
- Trade-off: bundle maior, startup mais lento (irrelevante pra API persistente)

### Por que Prisma e não Drizzle?

- DX superior (autocomplete melhor, migrations geradas)
- Maturity em produção
- Trade-off: queries complexas (window functions, CTEs) ficam estranhas; resolvemos com `$queryRaw` quando necessário

### Por que monorepo?

- Tipos compartilhados entre front e back sem duplicação
- Mudança de schema atualiza tipos em todos os apps
- Trade-off: complexidade de build (mitigada por Turborepo)

### Por que SSE e não WebSocket?

- 90% dos casos de realtime são unidirecionais (server → client)
- SSE é HTTP nativo, sobrevive proxy, reconecta automático
- WebSocket teria valor se tivéssemos colaboração tipo Figma (não temos)

### Por que pgvector e não Pinecone/Qdrant?

- Catálogo de imóveis é pequeno (10k-100k vetores por org)
- Manter num único banco simplifica backup, transações, custos
- Migrar pra vector DB dedicada se passar de 1M vetores total

## Segurança

- **Encryption at rest**: Postgres com disk encryption
- **Encryption in transit**: TLS 1.3 obrigatório
- **Campos sensíveis** (access tokens Meta, refresh tokens Google): criptografados em app layer com AES-256-GCM
- **Secrets**: nunca em código; Railway/Vercel env vars; rotação semestral
- **PII em logs**: nunca; phone E.164 logado mascarado (`+5511***9999`)
- **Rate limiting**: por IP, por org, por endpoint; mais agressivo em endpoints de auth
- **CORS**: lista branca de origins, nada de `*`
- **CSP**: header restritivo em rotas autenticadas
- **Auditoria**: tudo que altera dado é logado em `audit_logs`

## Custos (estimativa por cliente médio, 200 leads/mês)

- LLM (Claude): R$ 80-150
- Whisper: R$ 20-40
- ElevenLabs: R$ 30-60
- Embeddings: R$ 5-10
- Meta API: R$ 30-80
- Infra (rateio): R$ 100-200

Total: R$ 265-540/cliente. Plano Imobiliária = R$ 1.499,90 → margem 64-82%.

## Roadmap pós-MVP

- **v1.5** (mês 5): painel admin dedicado, dashboards, analytics
- **v2** (mês 6-7): negociação automatizada com aprovação humana, multi-número por org
- **v2.5** (mês 8): app mobile nativo (React Native) pro corretor
- **v3** (mês 9+): agente de angariação de imóveis, sugestões proativas
