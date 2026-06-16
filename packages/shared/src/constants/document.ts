import { DocumentCategory } from '@imobia/database';

/** Categorias de documento do acervo (docs/functions.md §4). */
export const DOCUMENT_CATEGORIES: { value: DocumentCategory; label: string }[] = [
  { value: DocumentCategory.CONTRACT, label: 'Contrato' },
  { value: DocumentCategory.DEED, label: 'Matrícula / Escritura' },
  { value: DocumentCategory.IDENTITY, label: 'RG / CPF' },
  { value: DocumentCategory.PROOF, label: 'Comprovantes' },
  { value: DocumentCategory.PROPERTY_DOC, label: 'Documentos do imóvel' },
  { value: DocumentCategory.MARKETING, label: 'Marketing' },
  { value: DocumentCategory.OTHER, label: 'Outros' },
];

export const DOCUMENT_CATEGORY_LABEL: Record<DocumentCategory, string> = Object.fromEntries(
  DOCUMENT_CATEGORIES.map((c) => [c.value, c.label]),
) as Record<DocumentCategory, string>;

/** Categorias que contêm dado pessoal sensível (tratamento LGPD diferenciado). */
export const SENSITIVE_DOCUMENT_CATEGORIES: DocumentCategory[] = [DocumentCategory.IDENTITY];

/** Limite de tamanho de upload de documento (bytes). */
export const DOCUMENT_MAX_BYTES = 20 * 1024 * 1024; // 20 MB

/** MIME types aceitos no acervo. */
export const DOCUMENT_ALLOWED_MIME = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
] as const;
