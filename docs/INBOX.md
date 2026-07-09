# INBOX — Itens pendentes de validação

Última atualização: 2026-06-16

## Bloqueantes (alta prioridade)

- [ ] [System prompt / voz da IA (§2.3)](pending-validation/2026-07-09-01-ia-system-prompt-voz.md) — personalidade, saudação, disclaimer LGPD, quando escalar. A infra do agente já está sendo construída com placeholder + mock; **go-live depende disto**.
- [ ] [Modelo de IA, custo e credenciais (Anthropic/Meta)](pending-validation/2026-07-09-02-ia-modelo-custo-chaves.md) — `ANTHROPIC_API_KEY`, `META_APP_SECRET`, `META_WEBHOOK_VERIFY_TOKEN`, `ENCRYPTION_KEY` (≥32B), modelo default e tetos de custo. Sem isso o atendimento roda só em mock.

## Não bloqueantes

- [ ] **Validar o fundo da landing** — Neural está como padrão; comparar com HUD/Aurora pelo seletor flutuante. Ao confirmar, fixo a variante e removo o seletor. (validação prevista para 2026-06-10)
- [ ] [Textos legais (Termos/Privacidade/LGPD/DPA/disclaimer IA)](pending-validation/2026-06-08-02-textos-legais.md) — recomendo que eu rascunhe e o jurídico revise. Vira bloqueante antes do lançamento/verificação Meta.
- [ ] [Política LGPD para documentos sensíveis (RG/CPF)](pending-validation/2026-06-16-01-lgpd-documentos-sensiveis.md) — retenção, restrição de acesso, auditoria de download e criptografia do acervo. Módulo 3 já funcional; isto refina o tratamento de dados sensíveis antes do lançamento.

## Resolvidos recentemente

- [x] **Token/bucket R2** → resolvido (o nome do bucket no `.env` estava `imobia-dev`, o real é `imobi-dev`). Upload de fotos funcionando.
- [x] Identidade visual → **direção aprovada** (branco + verde + tech/HUD). Ver [docs/validated](validated/2026-06-08-01-identidade-visual.md).

## Tarefas administrativas suas (paralelo, da Semana 1 do plano)

Não são decisões, mas dependências externas que só você pode providenciar:

- [ ] Abrir CNPJ ImobIA e iniciar verificação no Meta Business Manager (prazo 5-15 dias úteis).
- [ ] Registrar domínio `imobia.com.br`.
- [ ] Criar contas e me entregar as chaves no `.env` quando formos integrar: Anthropic, OpenAI, ElevenLabs, Voyage, Meta, Google, Cloudflare R2, Stripe, Asaas, Resend. (Eu aviso a cada integração quais variáveis preciso.)

## Aguardando há mais de 7 dias

- (nenhum)
