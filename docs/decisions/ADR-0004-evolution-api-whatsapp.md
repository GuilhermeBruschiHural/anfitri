# ADR-0004: Evolution API como canal alternativo de WhatsApp (teste/piloto)

**Data:** 2026-07-23
**Status:** aceito (para teste; produção sob avaliação — ver Consequências)

## Contexto

O escopo (§4.1) prevê conexão de WhatsApp via **Embedded Signup oficial da Meta**, e o §11.1 **proíbe explicitamente** APIs não oficiais (Baileys etc.) por risco de banimento do número do cliente. Porém, a verificação Meta leva **5–15 dias úteis** — o que inviabiliza testar o loop real de WhatsApp (cliente → IA → resposta) no curto prazo.

O humano já possui um servidor Oracle rodando **Evolution API** e propôs usá-la (criando um perfil/instância novo) para destravar o teste ponta a ponta amanhã, sem esperar a Meta.

## Decisão

Adicionar a **Evolution API como canal alternativo** de WhatsApp, selecionável por configuração, **sem remover** o canal Meta oficial. Nossa camada de WhatsApp já é ports+adapters, então foi um acréscimo aditivo:

- `EvolutionWhatsappClient` (implementa `WhatsappClient`): mapeia `phoneNumberId → instância` e `accessToken → apikey`; base URL do servidor vem por `EVOLUTION_API_URL`. Direcionado à Evolution **v2** (`POST /message/sendText/{instance}`).
- `extractEvolutionInboundMessages`: parser do evento `messages.upsert` → `InboundMessage` (mesmo formato do Meta, reusando toda a ingestão/idempotência/multi-tenant).
- Rota `POST /api/webhooks/whatsapp/evolution`, protegida por **token compartilhado** (`EVOLUTION_WEBHOOK_TOKEN`, via `?token=` ou header `x-evolution-token`, comparação em tempo constante) — a Evolution não assina o corpo como o Meta (sem HMAC).
- Factory do `WHATSAPP_CLIENT`: **Evolution tem prioridade** quando `EVOLUTION_API_URL` está setada; senão Meta (produção) ou Mock (dev).
- A org conecta a instância pela tela existente (Configurações → WhatsApp): `phoneNumberId` = nome da instância, `accessToken` = apikey. **Sem mudança de schema.**

## Consequências

**Ganhos:** testa o loop real de WhatsApp já, sem o lead-time da Meta; multi-tenant preservado (org resolvida pela instância); zero impacto no canal Meta; cobertura de testes (parser + client).

**Trade-offs / riscos:**
- **§11.1 (ban):** no modo **Baileys**, a Evolution é NÃO oficial — o número pode ser banido. **Aceitável para número de TESTE descartável**; **não** recomendado para o número principal do cliente em produção. Se a Evolution do humano rodar no modo **Cloud API oficial**, o risco desaparece (é oficial por baixo).
- **Reachability:** a Evolution (Oracle público) precisa alcançar nossa API — exige URL público (deploy da API ou túnel cloudflared/ngrok).
- **Mídia:** áudio/imagem da Evolution vêm por fluxo próprio (base64/endpoint) — fora do escopo deste teste; download seguro (anti-SSRF) é o BT-016 quando ativarmos mídia.
- **Versão:** implementado contra Evolution **v2**; v1 exige pequeno ajuste no body de envio e no parser.

**Decisão de produção (§2.2) fica em aberto:** manter Meta oficial como padrão de produção, OU homologar a Evolution em modo Cloud API. Reavaliar antes do go-live do piloto.

## Alternativas consideradas

- **Esperar a verificação Meta:** correto para produção, mas bloqueia o teste por 1–2 semanas.
- **Só mock:** já temos; não exercita o transporte real do WhatsApp.
