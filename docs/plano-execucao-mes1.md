# Plano de execução — Semanas 1 a 4

Esse documento detalha o que fazer dia a dia até o final do mês 1.

## Semana 1: Fundação

### Segunda
- [ ] Registrar domínio `anfitri.com.br` (Registro.br) e `.com` (Namecheap/Cloudflare)
- [ ] Criar GitHub Organization `anfitri`
- [ ] Criar repo `anfitri/anfitri` (privado)
- [ ] Clonar localmente, fazer commit inicial com os arquivos deste setup

### Terça
- [ ] Setup do monorepo: `pnpm install`, `turbo`, estrutura de pastas
- [ ] Criar pacote `@anfitri/database` com Prisma + schema completo
- [ ] Subir Postgres local via Docker Compose
- [ ] Rodar primeira migration: `pnpm db:migrate` (deve aplicar todas as tabelas)
- [ ] Validar com `pnpm db:studio` que tabelas existem

### Quarta
- [ ] Criar `apps/api` (NestJS bootstrap)
- [ ] Configurar Fastify adapter
- [ ] Health check em `/health` retornando 200
- [ ] CI rodando: lint + typecheck + test em PR

### Quinta
- [ ] Criar `apps/web` (Next.js 15 bootstrap)
- [ ] Configurar Tailwind, shadcn/ui, fonte (Inter)
- [ ] Landing page mínima em `/` (vai precisar pra Meta aprovar Business)
- [ ] Páginas legais: `/termos`, `/privacidade`, `/lgpd`
- [ ] Deploy preview na Vercel

### Sexta — paralelo administrativo
- [ ] Abrir CNPJ Anfitri (consultar contador)
- [ ] Criar conta Meta Business Manager
- [ ] Iniciar verificação do CNPJ na Meta (5-15 dias úteis)
- [ ] Criar contas: Anthropic, OpenAI, ElevenLabs, Voyage, Railway, Cloudflare, Stripe, Asaas, Resend
- [ ] Documentar todos credenciais em vault (1Password ou similar)

## Semana 2: Auth e WhatsApp básico

### Segunda-terça: Auth
- [ ] Integrar BetterAuth no `apps/api`
- [ ] Tabelas `users` e `sessions` em uso
- [ ] Login com email/senha
- [ ] Login com Google (OAuth)
- [ ] Frontend: páginas `/login`, `/signup`
- [ ] Middleware de proteção de rotas no Next.js

### Quarta-quinta: Webhook Meta
- [ ] Endpoint `POST /webhooks/meta` no NestJS
- [ ] Endpoint `GET /webhooks/meta` (verificação Meta)
- [ ] Validação de signature (HMAC) com `META_APP_SECRET`
- [ ] Parser de payload (texto, imagem, áudio)
- [ ] Persistência em `messages` e `conversations`
- [ ] Fila `whatsapp:incoming` com BullMQ
- [ ] Teste local: ngrok + número de teste da Meta

### Sexta: Sender Meta
- [ ] Cliente Meta Cloud API em `@anfitri/whatsapp`
- [ ] Envio de texto, imagem, áudio, documento
- [ ] Rate limiting com BullMQ
- [ ] Retry com backoff exponencial
- [ ] Testes integrados (mock da Meta API)

## Semana 3: CRM básico

### Segunda-terça: Imóveis
- [ ] CRUD de propriedades no `apps/api`
- [ ] Upload de fotos pra Cloudflare R2
- [ ] Geração de thumbnails (Sharp)
- [ ] Endpoint de listagem com filtros (tipo, finalidade, faixa de preço, bairro)
- [ ] Frontend: página `/app/imoveis` com lista e filtros
- [ ] Modal de criar/editar imóvel

### Quarta-quinta: Leads
- [ ] CRUD de leads
- [ ] Funil kanban no frontend (`/app/leads`)
- [ ] Drag-drop entre estágios
- [ ] Lead criado automaticamente quando WhatsApp recebe mensagem de número desconhecido

### Sexta: Importador CSV simples
- [ ] Upload de CSV
- [ ] Parser básico (sem LLM ainda — vai colocar v2)
- [ ] Mapping manual de colunas (dropdown)
- [ ] Job em background processando
- [ ] Status do import na UI

## Semana 4: Agente IA v1 (texto)

### Segunda: Pacote @anfitri/ai
- [ ] Setup do SDK Anthropic
- [ ] System prompt v1 (versão simples, qualifica e responde dúvidas)
- [ ] Helper de construção de contexto (lead + conversa + org settings)

### Terça-quarta: Tools básicos
- [ ] Tool `search_properties` (busca por filtros estruturados)
- [ ] Tool `get_property_details`
- [ ] Tool `send_property_media` (manda fotos)
- [ ] Tool `update_lead_profile` (atualiza perfil baseado na conversa)
- [ ] Tool `escalate_to_human`

### Quinta: Integração com WhatsApp
- [ ] Worker da fila `ai:agent` consumindo mensagens
- [ ] Loop de tool use até resposta final
- [ ] Envia resposta via fila `whatsapp:outgoing`
- [ ] Persistência de `aiMetadata` (tokens, latência, custo)

### Sexta: Observabilidade
- [ ] Integração com Langfuse
- [ ] Trace de cada conversa completa
- [ ] Dashboard básico de custos por org

## Critério de "pronto" pra semana 4

Ao final da semana 4, você deve conseguir:
1. Criar uma conta Anfitri (signup)
2. Cadastrar 5 imóveis manualmente
3. Receber mensagem de um número de WhatsApp no seu número de teste
4. Ver a IA responder, buscar imóveis, mandar fotos
5. Ver o histórico no painel
6. Ver custo da conversa em dashboard

Se isso funciona, semanas 5-14 são "só" expandir funcionalidades. Se não funciona, **pare e debug** — não acumule features sobre uma base quebrada.

## Métricas a acompanhar desde semana 1

- **Tempo de resposta da IA** (target: < 8s p95)
- **Custo por conversa** (target: < R$ 1,50 em média)
- **Taxa de erro** em webhooks Meta (target: < 0.1%)
- **Taxa de tool calls bem-sucedidos** (target: > 95%)
- **Conversas escaladas pra humano** (target: < 30% no início, < 15% após v1.5)
