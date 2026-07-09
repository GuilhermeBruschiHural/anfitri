# Modelo de IA, custo e credenciais (Anthropic + Meta)

**Data:** 2026-07-09
**Categoria:** técnico / negócio / conta-externa
**Bloqueia:** o funcionamento REAL do atendimento (a infra roda com mocks sem isso).
**Prioridade:** alta

## Contexto

A camada de IA/SDR precisa de credenciais externas que só você pode providenciar
(CLAUDE §11.5 — eu nunca crio contas). A infra é construída e testada com mocks;
para atender leads de verdade preciso das chaves abaixo no `.env`.

## Credenciais que preciso (cole no `.env`)

```
ANTHROPIC_API_KEY=
META_APP_SECRET=            # segredo do app Meta (assinatura HMAC do webhook)
META_WEBHOOK_VERIFY_TOKEN=  # token que você define; eu uso na verificação GET
```

Para o WhatsApp em si (por imobiliária, cadastrado no app), preciso também do
`phoneNumberId`, `wabaId` e do access token — mas isso entra por imobiliária na
tela de conexão (o token vai **criptografado** no banco, AES-256-GCM já pronto).
Depende ainda da **verificação do CNPJ no Meta Business Manager** (já no INBOX).

## Decisões de custo/negócio a confirmar

1. **Modelo default** do agente (`ANTHROPIC_MODEL`): recomendo `claude-opus-4-8`
   pela qualidade; se custo por conversa for crítico, um modelo mais barato para o
   SDR. Isso afeta custo recorrente (§1.3/§2.4).
2. **Teto de gasto por organização** (circuit breaker) e limite de mensagens/min
   por lead antes de invocar o LLM (anti-DoS/custo — §2.4 rate limiting).
3. `ENCRYPTION_KEY` de **alta entropia** (≥32 bytes aleatórios). Gere com
   `openssl rand -base64 32` e coloque no `.env` (o boot em produção exige).

## Minha recomendação

`claude-opus-4-8` como default, `max_tokens` de saída baixo (SDR = respostas
curtas), teto de ~R$ X/org/mês configurável (defina o X), throttle de 1 msg/2s por
lead. Ajusto os limites quando você definir os números.

## O que faço enquanto espero

Construo tudo com mocks (provider e cliente WhatsApp), incluindo a bateria de
testes conversacionais. Quando as chaves entrarem, o adapter real assume
automaticamente (factory por `ConfigService`), sem mudança de código.
