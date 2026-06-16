# Política LGPD para documentos sensíveis (RG/CPF) no acervo

**Data:** 2026-06-16
**Categoria:** negócio
**Bloqueia:** não — o Módulo 3 já está funcional; isto refina o tratamento de dados sensíveis.
**Prioridade:** média

## Contexto

O Módulo 3 (Documentos) já permite enviar/baixar/excluir arquivos no acervo, com a
categoria `IDENTITY` (RG/CPF) marcada como dado pessoal sensível. Como hoje:

- Arquivos ficam no R2 em objetos **privados**, servidos por URL assinada (30 min).
- Acesso de **leitura/download** é liberado a qualquer membro da org (corretor incluso);
  upload/exclusão são restritos a OWNER/ADMIN.
- Exclusão faz soft delete da linha + remoção do objeto no R2 (apaga o conteúdo).

Antes do lançamento, precisamos definir a política formal de tratamento desses dados
(LGPD), que é decisão de negócio.

## Pontos a decidir

1. **Retenção**: por quanto tempo guardar documentos `IDENTITY`? Manter o default de
   365 dias do projeto ou um prazo específico (ex.: apagar após o fechamento/distrato)?
2. **Acesso**: corretor deve poder baixar RG/CPF de qualquer cliente, ou o acesso a
   documentos sensíveis deve ser restrito a OWNER/ADMIN (ou só ao corretor dono do lead)?
3. **Auditoria**: registrar no `AuditLog` cada visualização/download de documento
   sensível? (recomendado para LGPD — hoje só registramos quem fez o upload).
4. **Criptografia em repouso**: o R2 já criptografa server-side; precisamos de
   criptografia adicional em camada de aplicação para `IDENTITY` (como fazemos com
   tokens), ou o controle de acesso + URL assinada é suficiente?

## Minha recomendação

- Restringir **download de `IDENTITY`** a OWNER/ADMIN + corretor dono do lead vinculado.
- Logar acessos a documentos sensíveis no `AuditLog`.
- Retenção: apagar `IDENTITY` automaticamente X dias após o lead/negócio ser marcado
  como `WON`/`LOST` (sugiro 90 dias), mantendo contratos/matrículas por mais tempo.
- Não adicionar criptografia de aplicação por ora: objeto privado + URL assinada +
  RBAC + auditoria cobrem o risco no MVP. Revisar se um cliente exigir.

## O que faço enquanto espero

Sigo nos próximos itens do roadmap (gestão de corretores / importação de leads).
Quando você decidir, implemento o RBAC fino + auditoria + job de retenção dos
documentos sensíveis.
