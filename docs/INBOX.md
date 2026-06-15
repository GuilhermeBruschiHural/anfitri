# INBOX — Itens pendentes de validação

Última atualização: 2026-06-09

## Bloqueantes (alta prioridade)

- [ ] **Token R2 com `AccessDenied`** — as chaves autenticam mas não têm permissão de escrita. Recriar o token em Cloudflare → R2 → *Manage API Tokens* com **Object Read & Write** e escopo no bucket `imobia-dev`; colar Access Key ID + Secret no `.env`. Bloqueia **só** o upload de fotos (resto do CRM segue). As 5 chaves já estão no `.env` (não no `.env.example`).

## Não bloqueantes

- [ ] **Validar o fundo da landing** — Neural está como padrão; comparar com HUD/Aurora pelo seletor flutuante. Ao confirmar, fixo a variante e removo o seletor. (validação prevista para 2026-06-10)
- [ ] [Textos legais (Termos/Privacidade/LGPD/DPA/disclaimer IA)](pending-validation/2026-06-08-02-textos-legais.md) — recomendo que eu rascunhe e o jurídico revise. Vira bloqueante antes do lançamento/verificação Meta.

## Resolvidos recentemente

- [x] Identidade visual → **direção aprovada** (branco + verde + tech/HUD). Ver [docs/validated](validated/2026-06-08-01-identidade-visual.md).

## Tarefas administrativas suas (paralelo, da Semana 1 do plano)

Não são decisões, mas dependências externas que só você pode providenciar:

- [ ] Abrir CNPJ ImobIA e iniciar verificação no Meta Business Manager (prazo 5-15 dias úteis).
- [ ] Registrar domínio `imobia.com.br`.
- [ ] Criar contas e me entregar as chaves no `.env` quando formos integrar: Anthropic, OpenAI, ElevenLabs, Voyage, Meta, Google, Cloudflare R2, Stripe, Asaas, Resend. (Eu aviso a cada integração quais variáveis preciso.)

## Aguardando há mais de 7 dias

- (nenhum)
