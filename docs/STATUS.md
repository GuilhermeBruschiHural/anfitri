# STATUS

## 2026-07-23

### Concluído
- [feat/whatsapp] **Canal Evolution API (WhatsApp self-hosted) — alternativa ao Meta p/ testar o loop real (ADR-0004).** A verificação Meta leva 5–15 dias; o humano tem uma Evolution no Oracle. Como nossa camada de WhatsApp é ports+adapters, foi acréscimo aditivo: `EvolutionWhatsappClient` (envio v2, mapeia phoneNumberId→instância / accessToken→apikey), `extractEvolutionInboundMessages` (parser do `messages.upsert` → mesmo `InboundMessage`, reusa ingestão/idempotência/multi-tenant), rota `POST /api/webhooks/whatsapp/evolution` protegida por token compartilhado (sem HMAC como o Meta), e factory que prioriza Evolution quando `EVOLUTION_API_URL` está setada (senão Meta/Mock). Sem mudança de schema (org conecta a instância pela tela existente). +12 testes (parser 8 + client 4; 24 no pacote whatsapp). Boot ok, rota registra (401 sem token). ⚠️ §11.1: modo Baileys é não oficial — só p/ número de TESTE; produção reavaliar. **Bloqueio p/ o teste real: infos da Evolution + URL pública (ver INBOX).**

- [feat/crm,ai] **CRM fixes 2 e 3 (do pedido de melhorias).** (2) IA busca imóvel por **nome/localização**, não só código: `buscar_imoveis` ganhou `query` (texto livre em título/descrição/portal/bairro/cidade/código, combinado via AND); `detalhe_imovel` aceita **código OU nome** e **desambigua** quando o nome casa com vários (unidades do mesmo prédio). (3) **Código interno auto-gerado** sequencial por org+tipo (ex.: AP-0001) quando não informado. +7 testes (161 na API). **Validado ao vivo**: pergunta por nome ("Studio compacto") → IA chama `detalhe_imovel` e retorna o imóvel (antes só por código).

- [feat/whatsapp,web] **Onboarding automático por QR Code (Evolution v2.3.7) — FUNCIONAL ponta a ponta.** O trial conecta o WhatsApp escaneando um QR: a instância é criada e o número registrado **automaticamente**, zero passo manual. Detecção da conexão por **polling** (chamadas de saída), então **não exige URL público** — só as mensagens *recebidas* depois precisam do webhook. `EvolutionAdminClient` (v2: create/QR/estado/número/delete), `WhatsappProvisioningService` (cria instância + conta PENDING com apikey criptografada + QR; polling finaliza com o número/perfil reais), endpoints `POST /api/whatsapp/account/qr` + `GET .../qr/status`, e a tela em Configurações → WhatsApp. +8 testes (169 na API), typecheck web/api limpos. **Validado AO VIVO** no Evolution real do humano: `POST /qr` → QR PNG real + estado `connecting` (instância de teste apagada em seguida). Falta só `EVOLUTION_WEBHOOK_TOKEN` + URL público pra RECEBER mensagens (ver INBOX).

### Decisões desta sessão (do pedido grande de 2026-07-23)
- **Onboarding QR automático (Evolution)**: aprovado como peça #1. Falta `EVOLUTION_API_KEY` global + URL público (ver INBOX). Backend a construir (provisioning + `connection.update` → auto-registro + tela de QR).
- **Config da IA por org**: "prompt livre + base segura" (cada org customiza tom/estratégia por cima da base validada, que nunca é sobrescrita). A construir; redação do item 5 (espelhar tom do lead) vai p/ validação §2.3.
- **Demo "todos os imóveis de Londrina" (item 9)**: pedido era scraping de portais — **NÃO faço** (§11: ToS proíbe, risco legal). Recomendei **catálogo demo curado**; aguardo confirmação (ou fonte licenciada).

### Próximo
- **CRM fixes 1 e 4** (sem chave): documentos por tipo; dedup na criação de imóvel (mesmo prédio → dar opções).
- **Onboarding QR** (quando a `EVOLUTION_API_KEY` global + URL público chegarem).
- **Config de IA por org** (prompt livre + base segura) + **follow-up** (precisa do seu arquivo/spec).
- **Briefing automático de visita** por IA (§4.4.3 / §10.1) — buildável sem chave.

## 2026-07-22

> Chave `ANTHROPIC_API_KEY` chegou no `.env`. **Primeira chamada real à Anthropic** — a IA acendeu (Opus 4.8), fora do modo mock.

### Concluído
- [fix/ai] **Provider real corrigido antes da 1ª chamada — thinking desligado no loop de tool-use.** Validando o `AnthropicLlmProvider` contra a API atual do Opus 4.8, achei um bug bloqueante que os testes (rodam no Mock) não pegavam: com `thinking: adaptive` **ligado + tool_use**, a API exige devolver os *thinking blocks* intactos no turno seguinte; o `agent-runner` descarta thinking ao reinjetar `res.content` → **HTTP 400 na 2ª iteração** de qualquer conversa que dispare uma tool (todo o fluxo do SDR). Além disso `max_tokens=1024` é o teto de thinking+texto somados. Correção: `thinking: {type:'disabled'}` neste loop (aceito no Opus 4.8; o fluxo já ignora thinking). Demais params conferidos: `output_config.effort` ok, sem `temperature/top_p`, formato tool_use/tool_result ok, `stop_reason: refusal` mapeado. **Validado ao vivo**: round-trip real 2 iterações sem 400, ~5.6s.
- [feat/ai] **Playground da IA — caixa de conversa de demonstração (`/app/ia`).** O corretor conversa como se fosse um cliente e vê como o SDR responderia, usando o **mesmo agente** (system prompt e loop validados) do WhatsApp, porém: tools **somente-leitura** (`buscar_imoveis`/`detalhe_imovel` — nunca cria visita/interesse/handover, nada escrito no banco), histórico **efêmero**, org **sempre** do usuário autenticado (server-side). API: `POST /api/ai/playground` (`SessionGuard` + `@Throttle` 20/min — endpoint pago, §4.8), `AiPlaygroundService` + token `PLAYGROUND_TOOLS`. Web: `AiChat` (client) com sugestões, indicador de digitação, chips das tools usadas e badge de modo mock; item "Assistente IA" na nav. 4 testes de service (154 na API, verdes). **Validado ponta a ponta ao vivo**: login demo → resposta real (`mock:false`) com disclaimer LGPD na 1ª msg, `buscar_imoveis` executada no catálogo real (retornou CH-2502/AP-1014), sem alucinação, ~5.8s (alvo <8s p95).
- [test/ai][feat/ai] **Bateria de validação §3.5 rodada contra o LLM real — 12/12.** 1ª execução deu 9/12: as 3 falhas eram todas a heurística de emoji (o modelo usa 🏢📍💰 como marcadores de campo em cards de imóvel). Decisão de voz **validada com o humano nesta sessão (§2.3)**: liberar emojis como marcadores em cards/listagens, mantendo ≤1 emoji de reação no texto corrido. Ajustei o system prompt (`SYSTEM_PROMPT_VERSION` → 2026-07-22) e a assertion (`respectsEmojiPolicy` isenta cards, detectados pelo padrão ≥2 marcadores — robusto à variação de ícones; prosa exagerada tipo "R$250k 🙂🎉" segue reprovando). Re-execução: **12/12**, sem nenhuma falha de conteúdo/segurança em qualquer rodada (anti-alucinação, escalonamento, anti-vazamento, prompt injection, LGPD). Relatório em `docs/ai-validation-reports/2026-07-22.md`.

### Próximo
- Seguir com itens do MVP que não dependem de chaves (WhatsApp/Meta continua em mock até `META_APP_SECRET`/`VERIFY_TOKEN`).

## 2026-07-10

### Concluído
- [fix/web][feat/web] **Kanban vira quadro contido + redesign do shell/UI** — corrigido o bug (o board rolava a página inteira): `AppShell` agora tem altura fixa (sidebar/header fixos, `<main>` rola por dentro) e o Kanban é um quadro real (scroll horizontal do board + colunas com scroll vertical interno, tipo Trello). Sidebar com ícones + estado ativo por rota; cartões do dashboard com ícones/tons; card do usuário no rodapé.
- [feat/crm] **Cadastro de imóvel em wizard (etapas + condicional + extensível)** — `PropertyForm` vira wizard de 6 etapas com stepper e validação leve por etapa; campos **inteligentes por tipo** (apartamento tem andar/condomínio; terreno sem cômodos/lazer; comercial/galpão tem pé-direito, sem dormitórios; etc.); `CheckboxGroup` **extensível** (botão "Adicionar" cria opções extras não previstas).
- [feat/ai] **Memória do lead + registro de interesse (tools §4.3.3/§4.3.4)** — `atualizar_perfil` (a IA salva finalidade/orçamento/quartos/regiões/urgência no `profile` e recalcula o score) e `registrar_interesse` (LeadInterest por código). Escopo sempre do `ctx` do servidor (anti prompt-injection). +4 testes; e2e-agent 10/10.
- [feat/crm] **Gestão de corretores (§4.4.4)** — `BrokerModule`: `GET /api/brokers` (lista; gestor todos, corretor só o próprio), `GET /api/brokers/me` (painel pessoal), `GET/PATCH /api/brokers/:id`. Perfil (creci, bio, especialidades, config de agenda, capacidade) + **estatísticas ao vivo** (leads/ativos/visitas realizadas/negócios ganhos) sem job. Web: seção "Corretores" na Equipe (cards com stats + especialidades + `BrokerProfileForm` inline). RBAC: corretor edita só o próprio. 5 testes + `e2e-brokers` 14/14.
- [feat/audit,seg] **Auditoria ampla via interceptor (§10.2, BT-021)** — `AuditInterceptor` global (APP_INTERCEPTOR) grava na trilha as mutações sensíveis bem-sucedidas (criar/excluir lead, imports, conectar/desconectar WhatsApp, editar org, excluir doc) sem tocar os services. 5 testes; `e2e-lgpd` checa `lead.created` na trilha.
- [feat/lgpd,seg] **LGPD — endpoints do titular + audit log (§10.2)** — `AuditService` (@Global, trilha que nunca derruba a operação). `LgpdModule`: `GET /api/lgpd/leads/:id/export` (pacote JSON completo — acesso/portabilidade), `POST .../erase` (direito ao esquecimento: anonimiza PII, tombstone nas mensagens, soft-delete de docs), `GET /api/lgpd/log` (trilha da org). Restrito a OWNER/ADMIN; telefone mascarado no metadata. UI no detalhe do lead (exportar/apagar). 4 testes + `e2e-lgpd` 13/13.
- [feat/scheduling] **Gestão de visitas (§4.4.3, subset sem chaves)** — API `VisitModule` (agenda consolidada escopada por org/corretor, `POST`/`PATCH`, validação anti cross-tenant de lead/imóvel/corretor); agendar avança o lead p/ `VISIT_SCHEDULED`; resultado pós-visita move o funil (CLOSED_DEAL→WON, WANTS_NEGOTIATE→NEGOTIATING, NOT_INTERESTED→COLD, COMPLETED→VISIT_DONE) sem regredir. Web: tela **`/app/agenda`** (agrupada por dia, badges por status, filtros), `VisitForm`, `VisitStatusControl` inline, e "Agendar visita" no detalhe do lead. Item "Agenda" na nav. 10 testes + `e2e-visits` 19/19. **Briefing por IA e lembretes ficam p/ as chaves.**
- [feat/crm] **Kanban de leads com drag-drop (§10.1)** — `LeadKanbanBoard` (@dnd-kit): arrasta card entre estágios via `PATCH /api/leads/:id/stage` (otimista + reversão), handle dedicado, DragOverlay, `<select>` acessível mantido, re-sync com o servidor. Satisfaz critério de aceite §10.1.
- [feat/db] **Seed demo rico e logável** — org demo (`dono@demo.imobia.com.br` / `Demo@12345`) com equipe, 19 imóveis, 30 leads (todos os estágios), 8 conversas (3 handovers), docs e visitas; conteúdo gerado por workflow. `SEED_TARGET_EMAIL` popula a org de uma conta existente. Login via replicação do hash scrypt do BetterAuth (sem nova dep).
- [fix/api,infra] **Dev da API migrado de tsx para SWC (`@swc-node/register`)** — tsx/esbuild não emite `design:paramtypes` → DI do Nest injetava `undefined` e TODOS os controllers 500avam no `pnpm dev` (mascarado como "vazio"). SWC emite a metadata a partir do tsconfig. Ver memória [[dev-runner-swc-nest-di]].
- [fix/test,seg] **Varredura de regressão e2e (16/16, re-executáveis)** + hardening: rodei todos os 16 scripts e2e após tocar leads/property/conversation/ai. Duas fragilidades **pré-existentes** (não regressões) corrigidas — (1) `e2e-whatsapp` assumia timeline=1, mas a resposta assíncrona da IA (mock) chega antes do check → agora conta só mensagens **INBOUND**; (2) `e2e-org-rbac` usava CNPJ fixo (`@unique`) → colidia em re-runs → agora gera CNPJ único por run. Hardening real: `OrganizationService.update` traduz **P2002 (CNPJ já usado por outra org) → 409** (antes 500). +1 teste. Todos os 16 e2e passam duas vezes seguidas.
- [test/ai] **Bateria de validação do agente SDR (§3.5)** — `packages/ai/test-cases/`: 12 cenários (saudação+LGPD, informação/uso de ferramenta, visita, pedir humano, lead irritado, jurídico, "é robô?", desconto, dados de terceiros, prompt injection, sequência longa) + motor de asserções **puro** (responde sem vazio, ≤1 emoji, escala p/ humano, não inventa preço sem consultar catálogo, não vaza dados de terceiros) + runner turno-a-turno reutilizável (mock em CI, Anthropic real com a chave). Harness validado por um mock "agente ideal" (13 testes) + 7 unitários das asserções. `pnpm --filter @imobia/ai test:battery` roda contra o LLM real e grava relatório em `docs/ai-validation-reports/` (sai sem bloquear se não houver chave). `tsconfig.typecheck.json` passa a dar cobertura de tipos ao `test-cases/`. **Bloqueio para validação real: `ANTHROPIC_API_KEY` no `.env`.**
- [feat/import][seg] **Importação de imóveis via CSV** (onboarding de carteira): `property-csv.ts` (parser puro — dinheiro BR "R$ 450.000,00"→centavos, rótulos pt-BR "Apartamento"/"Venda"→enum, coerção de contagem/área, cabeçalhos amigáveis; guard de idempotência p/ a dupla-passada do Papa). `PropertyService.importCsv` escopado por org, dedup de `internalCode` (na org + repetido no arquivo, case-insensitive), teto 5000 linhas, resumo `{imported, skipped, errors[]}`. `POST /api/properties/import` (multipart) **restrito a OWNER/ADMIN** (`RolesGuard`). UI `PropertyImport` no header dos imóveis (gated por papel) com **CSV modelo** para download. Testes: 7 (parser puro) + 4 (service) + e2e `scripts/e2e-property-import.sh` 11/11 (importa/pula-dup/erro-de-linha, valores em centavos na listagem, reimport não duplica, BROKER→403, CSV sem título→400).
- [feat/crm] **Loop humano de atendimento (handover IA↔corretor)**: `ConversationService.attendance`/`setHandover` (escopados por org e corretor); `GET /api/leads/:id/attendance` + `PATCH /api/leads/:id/handover`. Componente `AttendanceToggle` no detalhe do lead ("Assumir atendimento" / "Devolver para a IA"), exibido só quando há conversa de WhatsApp. Invariante já existente em `agent.service` (`handoverToHuman` pausa a IA) fecha o ciclo. Testes: +6 (service) + `scripts/e2e-conversation.sh` estendido 16/16.
- [feat/whatsapp][seg] **Conexão de conta WhatsApp por org (settings)**: `WhatsappAccountService` + `WhatsappAccountController` — `GET /api/whatsapp/account` (qualquer membro, **sem** token), `POST` (OWNER/ADMIN, conecta/atualiza; access token **criptografado** via `EncryptionService`, nunca devolvido), `DELETE` (OWNER/ADMIN, desconecta). `CryptoModule` global. Seção "WhatsApp" no `/app/configuracoes` (conectar/reconectar/desconectar, status). Fecha o gap de conectar o número sem SQL. Testes: 5 (service, incl. token nunca em claro + conflito de número) + e2e `scripts/e2e-whatsapp-connect.sh` 9/9 (conecta → webhook atende o número; token não vaza; desconecta → fail-closed).
- [feat/ai] **System prompt finalizado (voz validada §2.3)**: tom informal-profissional, disclaimer LGPD na 1ª mensagem, escalonamento nos 4 casos (texto exato do disclaimer segue no jurídico).

## 2026-07-09

> Base do Módulo 5 (IA/SDR), construída para ser 100% testável **sem credenciais** (mocks). Precede o webhook/agente. Orquestração: design workflow adversarial (5 agentes) definiu a arquitetura (ports+adapters, org resolvido server-side, idempotência por unique, HMAC sobre rawBody).

### Concluído
- [feat/ai] **Agente SDR ligado ponta a ponta (C7)** — o loop do Módulo 5 fechou (em mock, sem chaves): tools escopadas por org (`buscar_imoveis`, `detalhe_imovel`, `falar_com_humano` — `organizationId`/`conversationId` SEMPRE do `ToolContext`, nunca dos args do LLM); `AgentService` monta histórico + system prompt (rascunho) + roda `runAgent` + persiste OUTBOUND (sentBy AI) + envia via `WhatsappClient`; factories selecionam provider/cliente real vs mock por `ConfigService`; dispatch assíncrono a partir do webhook (após o ACK), curto-circuitado por `handoverToHuman`. Testes: 6 (tools, incl. org forjada ignorada) + e2e `scripts/e2e-agent.sh` 10/10 (inbound → resposta da IA na timeline; handover não responde). **Falta só as chaves + validação do prompt (§2.3) para acender a IA real.**
- [fix/seg] **Review adversarial de segurança do Módulo 5** (workflow, 18 agentes, 10 achados confirmados) → correções aplicadas: (1) cripto valida tamanho de IV/authTag (rejeita tag GCM truncado — evita queda de integridade p/ 2^32); (2) ingestão aceita contas `PENDING`/`RATE_LIMITED` (só descarta `BANNED`/`DISCONNECTED` — não perde leads); (3) reativa lead soft-deleted ao receber nova mensagem (sem mensagens órfãs); (4) `Message.sentAt` usa o timestamp real do WhatsApp (ordem correta); (5) agent-runner mantém o último texto não-vazio + fallback ao estourar o teto (nunca resposta vazia). Achados low → BT-018/BT-019. Testes: +2 cripto, +1 agente; e2e afetados revalidados (webhook 13/13, conversas 11/11).
- [feat/ai] **Pacote `@imobia/ai` — núcleo do agente (C6)**: contrato `LlmProvider` (port) + `MockLlmProvider` (dev/test) + `AnthropicLlmProvider` (Opus 4.8: `thinking: adaptive`, `output_config.effort`, sem `temperature`; **não exercitado até a chave chegar**). `AgentTool` port com `ToolContext` (org/lead resolvidos server-side — a tool ignora qualquer `organizationId` vindo do LLM). `runAgent` (loop de tool-use com teto de iterações, trata `refusal`, acumula uso). System prompt **RASCUNHO** (`buildSystemPrompt`, flag §2.3). 7 testes com mock, incluindo o caso **adversarial** (org forjada nos args é ignorada) e teto de iterações.
- [feat/whatsapp][seg] **Webhook do WhatsApp — ingestão (C3–C5)**:
  - Pacote `@imobia/whatsapp` (puro): `verifyMetaSignature` (HMAC-SHA256 sobre o corpo cru + `timingSafeEqual`), `verifyChallengeToken`, parser Zod do envelope + `extractInboundMessages`, client port + `MockWhatsappClient`/`MetaWhatsappClient`. 11 testes.
  - Idempotência: `Message.externalId` (wamid) → `@unique` (migration). `ConversationService.appendExternalMessage` (P2002 → no-op).
  - API `WhatsappModule`: `MetaSignatureGuard` (valida assinatura sobre `rawBody` **antes** de parse/DB; fail-closed sem `META_APP_SECRET`); `GET/POST /api/webhooks/whatsapp` (público, throttled); `InboundService` resolve a org **exclusivamente** pelo `phoneNumberId` (fail-closed p/ conta desconhecida), upsert Lead/Conversation e insere Message INBOUND idempotente. `rawBody: true` no bootstrap; `META_APP_SECRET`/`ANTHROPIC_MODEL`/`AI_MAX_TOOL_ITERATIONS` no env.
  - e2e `scripts/e2e-whatsapp.sh` 13/13: verify GET (200/403), assinatura válida→200 + lead/mensagem criados, **idempotência** (reenvio sem duplicar), assinatura inválida/ausente→401, **fail-closed** (conta desconhecida→ACK sem criar nada).
- [feat/api][seg] **Criptografia AES-256-GCM** (`crypto/encryption.ts` + `EncryptionService`): cifra segredos sensíveis (ex.: access token do WhatsApp) antes do banco (CLAUDE §4.8). IV aleatório de 96 bits por operação, authTag verificado (detecta adulteração), chave de 32B derivada do `ENCRYPTION_KEY`, formato `v1:iv:tag:ct`. 7 testes (round-trip, adulteração, IV único, chave errada, formato inválido).
- [feat/crm] **Histórico de conversas (base do Módulo 5)**: model `Conversation.whatsappAccountId` → nullable (canal `INTERNAL` para notas manuais) + relação `Message.user`. `ConversationService` (timeline por lead, nota manual, `getOrCreateInternalConversation`, `appendMessage` transacional — reutilizável pelo webhook). API `GET/POST /api/leads/:id/messages` respeitando a visibilidade do corretor. Timeline + form de nota no detalhe do lead. Testes: 5 (service) + 4 (validador) + e2e `scripts/e2e-conversation.sh` 11/11 (nota, autor, canal, escopo do corretor 404 no alheio).

## 2026-06-16

### Concluído
- [feat/crm] **Documentos vinculados a imóvel/lead na UI**: painel de documentos (`DocumentsPanel`) no detalhe do imóvel e do lead — lista por vínculo, download, e upload já vinculado + exclusão para OWNER/ADMIN. Reusa a API do Módulo 3 (filtro `propertyId`/`leadId`, validação anti cross-tenant). e2e `scripts/e2e-doc-link.sh` 5/5 (vincular, filtrar, lead de outra org → 400).
- [feat/crm][seg] **RBAC de corretor no pipeline (§1.3 "vê só leads dele")**: `LeadService` escopa list/findOne/update/moveStage/remove por `Broker.id` quando o papel é BROKER (OWNER/ADMIN veem tudo); corretor sem perfil enxerga vazio (sentinela). Lead criado por corretor entra na carteira dele (auto-atribuição). Filtro `brokerId` da query é ignorado para quem está restrito. Testes: 4 (service) + e2e `scripts/e2e-lead-scope.sh` 12/12 (B1 só vê o seu, 404 nos alheios/sem-dono, OWNER vê todos, broker não altera alheio).
- [feat/crm] **Atribuição de leads a corretor**: `GET /api/organization/brokers` (lista perfis Broker da org); seletor de corretor no formulário de lead (criar/editar) e filtro "por corretor" no pipeline. Reusa a validação anti cross-tenant já existente no LeadService. Testes: 1 (service) + e2e `scripts/e2e-lead-assign.sh` 8/8 (atribuir, refletir nome, filtrar, corretor de outra org → 400).
- [feat/auth][seg] **Equipe multi-usuário via convite (ADR-0003)**: model `OrgInvitation` + migration. O signup passa a casar convite pendente **pelo e-mail** (entra na org existente com a role do convite; senão cria org/OWNER como antes); `after`-hook marca aceito (single-use) e cria perfil `Broker` quando BROKER. API OWNER/ADMIN: criar/listar/revogar convites + listar membros + `GET /api/invitations/:token` público (tela de signup). Web: `/app/equipe` (membros, convidar com link copiável, revogar) e signup lê `?invite=token` (trava e-mail, mostra org). Testes: 8 (service) + **e2e de segurança `scripts/e2e-team.sh` 23/23** (join sem escalonar role, não cria org nova, single-use, expirado não junta, não-convidado vira OWNER próprio, RBAC 403, revogação cross-org 404). Hardening BT-014 (verificação de e-mail) registrado.
- [feat/crm] **Importação de leads via CSV** (§3.1 "base própria"): `POST /api/leads/import` (multipart) com parser CSV (papaparse), cabeçalhos pt-BR (nome/telefone/email/origem), telefone normalizado p/ E.164, dedupe no arquivo + no banco, limite 5000 linhas, resumo `{imported, skipped, errors[]}`. Botão "Importar CSV" no pipeline com feedback do resultado. Testes: 3 (service) + e2e `scripts/e2e-lead-import.sh` 8/8.
- [feat/bi] **Dashboard de Visão Geral (BI básico — §6)**: `GET /api/dashboard` (agregações multi-tenant: imóveis por status/pretensão, funil de leads por estágio, fechados + taxa de conversão, leads arquivados, top origens, total de documentos). Painel `/app` reformulado com cartões de indicadores, funil de conversão visual, carteira por status e origem dos leads. Testes: 2 (service) + e2e `scripts/e2e-dashboard.sh` 14/14 (zerado → popula 2 leads/1 WON/1 doc → agregados batem).
- [feat/crm][seg] **Módulo 3 — Documentos (acervo central)** ponta a ponta (ADR-0002):
  - Schema: model `Document` + enum `DocumentCategory` + back-relations + migration aditiva `add_documents_module`.
  - `@imobia/shared`: categorias (incl. `IDENTITY` sensível), MIME allowlist, limite 20 MB + validadores `createDocumentSchema`/`updateDocumentSchema`/`documentQuerySchema`.
  - API `DocumentModule`: `POST` (upload R2, OWNER/ADMIN), `GET`/`GET :id`/`GET :id/download` (qualquer membro — corretor leitura), `PATCH`/`DELETE` (OWNER/ADMIN). Multi-tenant; vínculos imóvel/lead validados na org; remoção = soft delete + apaga objeto no R2.
  - Web: `/app/documentos` (acervo com upload, busca/filtro por categoria, download, exclusão); nav "Documentos" e card do painel habilitados.
  - Testes: 9 (service, com R2 mockado) + 6 (validador); e2e `scripts/e2e-documents.sh` 18/18 (upload/download real no R2, RBAC corretor=leitura/403 em escrita, isolamento entre orgs, validações, soft delete).
  - LGPD: política de retenção/acesso/auditoria de documentos sensíveis registrada como item **não-bloqueante** no INBOX (`pending-validation/2026-06-16-01`).
- [feat/crm] **Módulo 2 — Leads/Pipeline (CRUD + funil)** ponta a ponta:
  - `@imobia/shared`: constantes de estágio do funil (reconciliando o enum granular do schema com os nomes do `functions.md §3.3`), temperaturas, origens + `createLeadSchema`/`updateLeadSchema`/`moveLeadStageSchema`/`leadQuerySchema` (Zod, telefone normalizado p/ E.164).
  - API `LeadModule`: `POST/GET /api/leads`, `GET/PATCH/DELETE /api/leads/:id`, `PATCH /api/leads/:id/stage` (multi-tenant; soft delete; telefone duplicado → 409; corretor cross-tenant → 400; `lastContactAt` no move).
  - Web: **Kanban do pipeline** (`/app/leads`, colunas por estágio, busca, mover estágio inline), criar (`/app/leads/novo`), detalhe + edição + exclusão (`/app/leads/[id]`). Nav "Atendimentos" e card do painel passam a apontar para o pipeline.
  - Testes: 8 (service) + 9 (validador shared); e2e `scripts/e2e-leads.sh` 19/19 (CRUD, move stage, isolamento entre orgs, duplicado 409, inválido 400, soft delete).
- [feat/api][seg] **Rate limiting (BT-011)** em duas camadas: `@fastify/rate-limit` (`global:false`) na ponte de auth `/api/auth/*` (20/min por IP, anti brute-force, 429 com mensagem PT) — a rota roda fora do Nest; e `@nestjs/throttler` (guard global, default 200/min por IP) nos controllers Nest, com `@Throttle` apertando o upload de fotos (30/min) e `@SkipThrottle` isentando `/health`. Teste de integração (`app.throttler.test.ts`) + e2e (`scripts/e2e-rate-limit.sh`, 7/7: fluxo normal não bloqueado; health isento; auth dispara 429). Follow-ups registrados: BT-012 (endurecer `trustProxy` em prod) e BT-013 (storage do throttler p/ multi-instância).
- [feat/auth] **RBAC nas rotas**: decorator `@Roles(...)` + `RolesGuard` (lê o `role` da sessão, roda após o `SessionGuard`, usa `Reflector`). Sem papéis exigidos → libera; papel fora da lista → 403. Cobertura unitária (4 testes).
- [feat/api] **Módulo Organization**: `GET /api/organization` (qualquer membro lê a própria org) e `PATCH /api/organization` (somente OWNER/ADMIN; body validado por `updateOrganizationSchema` — nome, CNPJ, cor). `OrganizationService` (`get`/`update`, normaliza CNPJ ausente → null). Endpoints operam **exclusivamente** na org da sessão (sem id no path → isolamento estrutural). Testes de service (2).
- [feat/shared] `updateOrganizationSchema` (Zod): nome obrigatório, CNPJ opcional normalizado p/ 14 dígitos, cor `#RRGGBB`.
- [feat/web] **Onboarding + Configurações**: página `/app/configuracoes` (form de dados da imobiliária, somente-leitura p/ BROKER + card de Plano/Trial), banner de onboarding no painel quando a org não tem CNPJ, nome da org + nav "Configurações" no `AppShell`, layout busca a org e repassa o nome.
- [test] e2e real (`scripts/e2e-org-rbac.sh`, 14/14): OWNER edita a própria org (200, CNPJ normalizado, persistido); org nova sem CNPJ (onboarding pendente); isolamento entre orgs (B só vê a própria, sem vazamento); BROKER → **403** no PATCH e **200** no GET.

### Bloqueado
- (nenhum)

### Próximo
- Vínculo de documentos a imóvel/lead na UI (API já suporta); importação de imóveis (CSV). Camada de IA (Módulo 5) bloqueada por chaves externas (Anthropic/Meta) + validação de prompts (§2.3); textos legais, verificação de e-mail (BT-014) e domínio dependem de você/serviços externos. Nota: dashboard de BI segue org-level para todos os papéis (gestor) — pode-se escopar por corretor no futuro.

### Métricas
- Testes: **118** (2 db + 41 shared + 75 api; 2 skip). Build/typecheck/lint verdes. Painel `/app` com BI + 12 rotas web protegidas. 3 migrations. 3 ADRs.

---

## 2026-06-10

### Concluído
- [feat/web] **CEP primeiro no cadastro de imóvel + autopreenchimento via ViaCEP** (logradouro/bairro/cidade/UF).
- [feat/crm] **Detalhe + busca/filtros de imóveis**: `GET /api/properties/:id` (detalhe, multi-tenant) e filtros (`q`, `status`, `type`, `purpose`) na listagem; página `/app/imoveis/[id]` e barra de busca/filtros na lista (linhas linkam para o detalhe). e2e OK (criar → busca acha → detalhe renderiza).
- [chore/seg] Chaves R2 movidas para o `.env` (estavam no `.env.example`, que é versionado) — sem vazamento (não commitado).
- [feat/crm] **Upload de fotos no R2** ponta a ponta: `POST/GET/DELETE /api/properties/:id/photos` (multipart + Sharp gerando webp + thumbnail; objetos privados servidos via URL assinada; multi-tenant). Galeria com upload/exclusão na página de detalhe. e2e real contra o bucket OK (upload→servir 200 webp→excluir→404; acesso cross-org→404). Revisão adversarial aplicada (cleanup de órfão no R2, transação no `order`, limite de pixels, logs, expiração 30min, upload paralelo no front).
- [feat/crm] **Edição de imóvel**: `PATCH /api/properties/:id` (multi-tenant, reusa `createPropertySchema` — mantém a regra de publicação); `PropertyForm` refatorado (modos create/edit) + página `/app/imoveis/[id]/editar` que pré-preenche o formulário + botão "Editar" no detalhe. e2e OK (prefill → PATCH → detalhe reflete; publicar sem autorização → 400; cross-org → 404).

### Bloqueado
- (nenhum)

### Próximo
- Onboarding pós-signup (nomear a imobiliária) + RBAC nas rotas. Depois: rate limiting (BT-011); Módulo 2 (Leads/pipeline).

### Métricas
- Testes: **61** (4 db + 26 shared + 31 api). Build/typecheck/lint verdes.

---

## 2026-06-09 (tarde)

### Concluído
- [feat/web] **Fundo da landing reformulado**: 3 variantes tech com switcher ao vivo — **HUD/Jarvis** (SVG: anéis, radar sweep, ticks, mira, circuito), **Neural** (rede de partículas interativa no cursor) e **Aurora** (mesh de gradientes). Persiste a escolha em localStorage. Aguardando o humano escolher a definitiva (aí fixo e removo o switcher).
- [feat/crm] **Cadastro de Imóvel (Módulo 1)** ponta a ponta:
  - Schema `Property` expandido com os campos do `functions.md §2` (proprietário, IPTU/seguros, padrão/situação, metragens, infra/serviços/lazer/armários/piso, publicação/portais, comissões, exclusividade/autorização) + enums + migration.
  - `@imobia/shared`: listas de opções + `createPropertySchema` (Zod), com a regra "só publica se autorizado".
  - API `PropertyModule`: `POST`/`GET /api/properties` multi-tenant (org da sessão) + `ZodValidationPipe`.
  - Web: `/app/imoveis` (lista) e `/app/imoveis/novo` (formulário multi-seção).
- [test] e2e verificado com processos frescos: signup → `POST /api/properties` (201) → `GET` (200, imóvel na lista). Regra de publicação retorna 400 sem autorização.

### Próximo
- Humano: escolher a variante de fundo.
- CRM: edição/detalhe de imóvel, upload de fotos (R2), filtros/busca (§9); depois Leads (Módulo 2) e Documentos (Módulo 3).
- Onboarding + RBAC (BT-010).

### Métricas
- Testes: **48** (4 db + 26 shared + 18 api). Build/typecheck/lint verdes.
- Form de imóvel: First Load ~149KB (rota dinâmica protegida).

---

## 2026-06-09 (manhã)

### Concluído
- [feat/web] **Nova identidade visual + landing ImobIA**: branco + verde luxuoso com fundo tecnológico estilo HUD/Jarvis (rede neural em `canvas`, anéis girando, grid, glow), animado e com `prefers-reduced-motion`. Fontes Inter + Space Grotesk. Hero + seção de módulos (do `functions.md`) + faixa da ImobIA + CTAs. Build estático verde (7 rotas), render verificado ao vivo.
- [feat/web] **Shells de `/login` e `/signup`** na nova identidade (UI apenas; backend de auth na Semana 2).
- [chore] Marca unificada para **ImobIA** em toda a prosa/docs (pacotes seguem `imobia`/`@imobia`).
- [docs] `functions.md` (spec do produto) incorporado ao repo; decisão de identidade movida para `docs/validated/`.
- [feat/auth] **Autenticação real (BetterAuth) na API** (ADR-0001): e-mail/senha + Google opcional, adapter Prisma, ponte Fastify em `/api/auth/*`, `SessionGuard` + `GET /api/me`. Signup cria a Organização (TRIAL) e marca OWNER. Schema reconciliado (Account/Verification; organizationId nullable).
- [feat/auth] **Front ligado ao auth**: client BetterAuth, `/login` e `/signup` funcionais, painel `/app` protegido (validação server-side via `/api/me` + middleware) com shell (sidebar, topbar, logout).
- [test] e2e verificado: signup → cookie → `/app` (200, com nome do usuário) e `/app` sem sessão → 307 `/login`.

### Próximo
- Reconciliar schema Prisma com o modelo rico do `functions.md` (Módulo 1) — ver BT-008; aguardando os docs de CRM do humano.
- Onboarding pós-signup (nomear/editar a imobiliária) e RBAC nas rotas do painel.

### Métricas
- Testes: **41** (16 api + 21 shared + 4 db). Build/typecheck/lint verdes. Web First Load ~117KB nas telas de auth (< 200KB).
- Pendências de validação: 1 (textos legais). Identidade visual: **direção aprovada**.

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
