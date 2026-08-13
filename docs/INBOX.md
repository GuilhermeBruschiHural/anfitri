# INBOX — Itens pendentes de validação

Última atualização: 2026-07-23

## Bloqueantes (alta prioridade)

- [x] **Onboarding automático por QR (Evolution v2.3.7) — FUNCIONAL** (2026-07-23, ADR-0004). Você colou `EVOLUTION_API_URL` + `EVOLUTION_API_KEY` (global). O trial já cria a instância, gera o QR e registra o número **sozinho** (detecção por polling, sem URL público). Validado ao vivo (QR real do seu servidor). Tela em Configurações → WhatsApp → "Conectar por QR Code".
- [ ] **Falta só a URL PÚBLICA pra receber mensagens.** `EVOLUTION_WEBHOOK_TOKEN` já colado ✅. Nosso lado do recebimento foi **validado** (simulei o evento `messages.upsert` → lead criado → IA respondeu). Só falta a Evolution conseguir ENTREGAR as mensagens reais no nosso webhook — precisa da API num **endereço público**:
  - **Recomendado (estável): deploy da API no seu Oracle** (Docker/compose prontos) → `EVOLUTION_WEBHOOK_URL=https://api.seu-dominio`. Permanente, production-like.
  - **Rápido (efêmero): túnel** (cloudflared/ngrok) na sua máquina → `EVOLUTION_WEBHOOK_URL=<url do túnel>` → conecta um número por QR → manda msg → IA responde. (Não tenho túnel instalado aqui; roda no seu lado.)
  - Quando `EVOLUTION_WEBHOOK_URL` apontar p/ algo alcançável, eu configuro o webhook da instância **automaticamente** no create.
  - ⚠️ §11.1: modo Baileys é não oficial (risco de ban) — ok p/ número de teste; produção reavaliar.
- [ ] **Credenciais Meta** (caminho oficial p/ produção): `META_APP_SECRET` + `META_WEBHOOK_VERIFY_TOKEN`. Não bloqueia o teste via Evolution. Ver [pending-validation/2026-07-09-02](pending-validation/2026-07-09-02-ia-modelo-custo-chaves.md).
- [ ] **Colocar `ANTHROPIC_API_KEY` (+ `ENCRYPTION_KEY`) no `.env`** quando puder: assim eu **acendo a IA real** e rodo a **bateria de validação (§3.5)** com `pnpm --filter @imobia/ai test:battery` — ela testa 12 cenários (saudação/LGPD, escalonamento, anti-alucinação de preço, anti-vazamento) e gera o relatório em `docs/ai-validation-reports/`. Enquanto isso a bateria já está pronta e passa em CI contra o mock.

## Não bloqueantes

- [ ] **Validar o fundo da landing** — Neural está como padrão; comparar com HUD/Aurora pelo seletor flutuante. Ao confirmar, fixo a variante e removo o seletor. (validação prevista para 2026-06-10)
- [ ] [Textos legais (Termos/Privacidade/LGPD/DPA/disclaimer IA)](pending-validation/2026-06-08-02-textos-legais.md) — recomendo que eu rascunhe e o jurídico revise. Vira bloqueante antes do lançamento/verificação Meta.
- [ ] [Política LGPD para documentos sensíveis (RG/CPF)](pending-validation/2026-06-16-01-lgpd-documentos-sensiveis.md) — retenção, restrição de acesso, auditoria de download e criptografia do acervo. Módulo 3 já funcional; isto refina o tratamento de dados sensíveis antes do lançamento.

## Resolvidos recentemente

- [x] **System prompt / voz da IA (§2.3)** → validado 2026-07-10 ([docs/validated](validated/2026-07-10-ia-system-prompt-voz.md)). Voz/personalidade/escalonamento aprovados; o **texto exato do disclaimer LGPD** segue no item de textos legais (jurídico).

- [x] **Token/bucket R2** → resolvido (o nome do bucket no `.env` estava `imobia-dev`, o real é `imobi-dev`). Upload de fotos funcionando.
- [x] Identidade visual → **direção aprovada** (branco + verde + tech/HUD). Ver [docs/validated](validated/2026-06-08-01-identidade-visual.md).

## Tarefas administrativas suas (paralelo, da Semana 1 do plano)

Não são decisões, mas dependências externas que só você pode providenciar:

- [ ] Abrir CNPJ ImobIA e iniciar verificação no Meta Business Manager (prazo 5-15 dias úteis).
- [ ] Registrar domínio `imobia.com.br`.
- [ ] Criar contas e me entregar as chaves no `.env` quando formos integrar: Anthropic, OpenAI, ElevenLabs, Voyage, Meta, Google, Cloudflare R2, Stripe, Asaas, Resend. (Eu aviso a cada integração quais variáveis preciso.)

## Aguardando há mais de 7 dias

- (nenhum)
