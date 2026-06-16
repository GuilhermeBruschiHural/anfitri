# ADR-0002: Módulo de Documentos (acervo central no R2)

**Data:** 2026-06-16
**Status:** aceito

## Contexto

O Módulo 3 do escopo (`docs/functions.md §4`) pede um acervo central de documentos
da imobiliária, organizado por imóvel, por cliente e por tipo (contrato, matrícula,
RG/CPF, comprovantes etc.), com o corretor em **somente leitura** e a imobiliária
(OWNER/ADMIN) editando o acervo. Não havia entidade para isso no schema.

## Decisão

- Novo model `Document` (tabela `documents`) com: `category` (enum
  `DocumentCategory`), `title`, `description`, vínculos **opcionais** `propertyId`
  e `leadId` (FK com `onDelete: SetNull` — apagar o imóvel/lead não apaga o
  documento), metadados do arquivo (`fileKey`, `fileName`, `mimeType`, `sizeBytes`),
  `uploadedByUserId` (auditoria) e `deletedAt` (soft delete).
- Arquivos ficam no **Cloudflare R2** (objetos privados), servidos via **URL
  assinada** (mesmo padrão das fotos de imóvel). Sem processamento (diferente das
  fotos): o binário é gravado como veio, com allowlist de MIME e teto de 20 MB.
- **RBAC**: `GET`/download liberados a qualquer membro da org (corretor = leitura);
  `POST`/`PATCH`/`DELETE` restritos a OWNER/ADMIN via `@Roles` + `RolesGuard`.
- **Remoção**: soft delete da linha (preserva auditoria) **+** remoção do objeto no
  R2 (apaga o conteúdo sensível de fato — relevante para LGPD).
- Multi-tenant: toda query filtra por `organizationId`; vínculos de imóvel/lead são
  validados contra a org antes de gravar (anti cross-tenant).

## Consequências

- Migration aditiva `20260616204429_add_documents_module` (CREATE TYPE/TABLE/INDEX,
  sem operação destrutiva). Back-relations adicionadas em Organization, Property,
  Lead e User.
- Documentos da categoria `IDENTITY` (RG/CPF) são **dados pessoais sensíveis**. A
  política de retenção/manuseio/auditoria desses arquivos é decisão de negócio/LGPD
  e está registrada como item **não-bloqueante** no INBOX
  (`docs/pending-validation/2026-06-16-01-lgpd-documentos-sensiveis.md`).
- O limite global de multipart subiu de 10 MB para 20 MB; cada serviço mantém o
  próprio teto no app (fotos 10 MB, documentos 20 MB).

## Alternativas consideradas

- **Reaproveitar `PropertyPhoto`**: descartado — documentos não são só de imóvel
  (também de cliente/lead) e não passam por processamento de imagem.
- **Hard delete completo**: descartado em favor de soft delete + remoção do objeto,
  para manter rastro de auditoria sem reter o conteúdo sensível.
