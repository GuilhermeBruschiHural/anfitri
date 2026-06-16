# ADR-0003: Equipe multi-usuário via convite por e-mail

**Data:** 2026-06-16
**Status:** aceito

## Contexto

Até aqui o signup sempre criava uma organização nova e marcava o usuário como
OWNER — cada org tinha um único usuário. O produto é multi-usuário (OWNER, ADMIN,
BROKER); sem um fluxo de entrada de membros, a atribuição de leads e o RBAC de
corretor ("somente leitura") eram teóricos. Não há provedor de e-mail configurado
ainda (Resend depende de credenciais externas), então um convite por e-mail
clássico (com envio automático) não é viável agora.

## Decisão

- Novo model `OrgInvitation` (token único, e-mail, role, expiração 7 dias,
  `acceptedAt`, quem convidou).
- **Aceitação casada pelo e-mail no hook de signup** (não por token no corpo do
  signup): no `databaseHooks.user.create.before`, se há convite pendente e válido
  para o e-mail, o usuário entra na org existente com a role do convite; senão,
  comportamento padrão (cria org, OWNER). No `after`, marca o convite como aceito
  (single-use) e cria o perfil `Broker` quando a role é BROKER.
- O **token** serve para (a) o link de convite (`/signup?invite=<token>`) e (b)
  revogação. A tela de signup consulta `GET /api/invitations/:token` (público) só
  para exibir e-mail/organização e travar o campo de e-mail.
- API de gestão (OWNER/ADMIN): criar/listar/revogar convites + listar membros.
  Não é possível convidar como OWNER. E-mail já existente como usuário → conflito
  (limitação: e-mail é único global; o convite cria a conta no signup).

## Por que casar por e-mail (e não por token no signup)

Passar um token pelo corpo do signup exigiria um campo de input adicional no
BetterAuth (e/ou coluna transitória). Casar pelo e-mail no hook é mais simples e
mantém a regra de segurança no servidor: só quem controla o e-mail convidado
aceita o convite; a role vem do convite (o usuário não escolhe), evitando
escalonamento.

## Consequências / riscos mitigados (verificados em e2e — scripts/e2e-team.sh, 23/23)

- Convidado entra na org correta; **não** cria org nova; role do convite é imposta.
- Single-use (some dos pendentes após aceito); expirado **não** permite join.
- E-mail não convidado preserva o comportamento padrão (cria a própria org, OWNER).
- RBAC: BROKER não cria/lista convites (403); revogação é isolada por org (404 cross-org).
- **Hardening pendente** (BT-014): com `requireEmailVerification: false`, um atacante
  que saiba de um e-mail convidado poderia se cadastrar antes do convidado e assumir
  a vaga. Mitigar com verificação de e-mail quando houver provedor (Resend).

## Alternativas consideradas

- **Plugin organization do BetterAuth**: traz tabelas próprias de org/member que
  conflitam com nosso modelo `Organization` custom. Descartado.
- **Criar o usuário direto pelo admin (sem signup)**: exigiria senha temporária e
  envio por e-mail (sem provedor) e tornaria o hook condicional do mesmo jeito.
