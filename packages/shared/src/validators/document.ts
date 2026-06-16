import { DocumentCategory } from '@imobia/database';
import { z } from 'zod';

const emptyToUndefined = (v: unknown) => (v === '' || v == null ? undefined : v);
const optionalString = z.preprocess(emptyToUndefined, z.string().trim().optional());

/** Metadados enviados junto do upload (multipart). O arquivo vai à parte. */
export const createDocumentSchema = z.object({
  title: z.string().trim().min(2, 'Informe um título para o documento').max(160),
  category: z.nativeEnum(DocumentCategory).default(DocumentCategory.OTHER),
  description: optionalString,
  propertyId: optionalString,
  leadId: optionalString,
});

export type CreateDocumentInput = z.input<typeof createDocumentSchema>;
export type CreateDocumentData = z.output<typeof createDocumentSchema>;

/** Edição de metadados (sem re-upload do arquivo). */
export const updateDocumentSchema = z.object({
  title: z.preprocess(emptyToUndefined, z.string().trim().min(2).max(160).optional()),
  category: z.nativeEnum(DocumentCategory).optional(),
  description: optionalString,
  propertyId: optionalString,
  leadId: optionalString,
});

export type UpdateDocumentData = z.output<typeof updateDocumentSchema>;

/** Filtros da listagem do acervo (query string). */
export const documentQuerySchema = z.object({
  q: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
  category: z.preprocess(emptyToUndefined, z.nativeEnum(DocumentCategory).optional()),
  propertyId: z.preprocess(emptyToUndefined, z.string().optional()),
  leadId: z.preprocess(emptyToUndefined, z.string().optional()),
});

export type DocumentQuery = z.output<typeof documentQuerySchema>;
