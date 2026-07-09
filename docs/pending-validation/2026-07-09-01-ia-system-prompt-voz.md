# System prompt e voz da IA (ImobIA SDR)

**Data:** 2026-07-09
**Categoria:** produto-ia
**Bloqueia:** parcial — a infra do agente é construída com um prompt placeholder e mock do LLM; **o go-live com clientes reais depende desta validação** (§2.3).
**Prioridade:** alta

## Contexto

Estou construindo a camada de IA/SDR (Módulo 5): a ImobIA atende leads no WhatsApp,
qualifica e roteia. Toda a infraestrutura (webhook, loop de tools, provider) é
construída e testada com **mocks**, sem depender de credenciais. Porém o
**system prompt, a personalidade e os textos obrigatórios** afetam diretamente a
voz da marca e o usuário final — logo exigem sua validação (CLAUDE §2.3) antes de
irem ao ar. Deixo um rascunho versionado (`packages/ai/src/prompt/system-prompt.ts`)
marcado como DRAFT.

## O que preciso que você defina/aprove

1. **Personalidade e tom**: formal, informal-profissional, ou coloquial-BR? Uso de
   emojis (nunca / moderado / livre)?
2. **Saudação inicial** e **despedida** (texto exato).
3. **Disclaimer LGPD na 1ª mensagem** (texto exato — §2.2 também).
4. **"Você é um robô?"** — como a IA se apresenta (assume que é IA? "assistente
   virtual da imobiliária X"?).
5. **Quando escalar para humano** (lista inicial: pedido jurídico, lead hostil,
   pedido explícito de humano, negociação de preço fora de alçada — confirmar/ajustar).
6. **Frases proibidas/obrigatórias** (ex.: nunca prometer preço/condição sem dado;
   nunca inventar característica de imóvel).
7. **Áudio vs texto**: a IA responde em áudio em algum caso? (MVP: só texto?)

## Minha recomendação (rascunho para você editar)

- Tom informal-profissional, pt-BR, emojis moderados (1 por mensagem no máx.).
- Sempre se identificar como assistente virtual da imobiliária quando perguntada.
- Disclaimer LGPD curto na 1ª mensagem + link para política.
- Escalar nos 4 casos acima; nunca alucinar preço/característica (só dados vindos
  das tools). MVP só texto.

## O que faço enquanto espero

Sigo construindo a infra (pacotes `@imobia/whatsapp` e `@imobia/ai`, webhook,
tools escopadas por org, bateria de testes hostis com mock). Quando você aprovar,
troco o prompt DRAFT pelo texto validado — sem mudança estrutural.
