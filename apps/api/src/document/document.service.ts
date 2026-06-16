import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { Prisma, prisma } from '@imobia/database';
import {
  type CreateDocumentData,
  DOCUMENT_ALLOWED_MIME,
  DOCUMENT_MAX_BYTES,
  type DocumentQuery,
  type UpdateDocumentData,
} from '@imobia/shared';
import { deleteObject, signedDownloadUrl, putObject } from '../storage/r2';

const ALLOWED_MIME = new Set<string>(DOCUMENT_ALLOWED_MIME);

const SUMMARY_SELECT = {
  id: true,
  category: true,
  title: true,
  description: true,
  fileName: true,
  mimeType: true,
  sizeBytes: true,
  propertyId: true,
  leadId: true,
  createdAt: true,
  uploadedBy: { select: { name: true } },
} satisfies Prisma.DocumentSelect;

type DocumentRow = Prisma.DocumentGetPayload<{ select: typeof SUMMARY_SELECT }>;

export type DocumentSummary = Omit<DocumentRow, 'uploadedBy'> & { uploadedByName: string | null };

const flatten = (row: DocumentRow): DocumentSummary => {
  const { uploadedBy, ...rest } = row;
  return { ...rest, uploadedByName: uploadedBy?.name ?? null };
};

export type UploadedDocument = { buffer: Buffer; mimetype: string; filename?: string };

@Injectable()
export class DocumentService {
  private readonly logger = new Logger(DocumentService.name);

  async add(
    organizationId: string,
    uploadedByUserId: string,
    meta: CreateDocumentData,
    file: UploadedDocument,
  ): Promise<{ id: string }> {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      throw new BadRequestException('Formato de arquivo não suportado.');
    }
    if (file.buffer.length === 0) throw new BadRequestException('Arquivo vazio.');
    if (file.buffer.length > DOCUMENT_MAX_BYTES) {
      throw new BadRequestException('Arquivo maior que 20 MB.');
    }
    await this.assertLinksInOrg(organizationId, meta.propertyId, meta.leadId);

    const fileKey = `orgs/${organizationId}/documents/${randomUUID()}`;
    await putObject(fileKey, file.buffer, file.mimetype);

    try {
      return await prisma.document.create({
        data: {
          organizationId,
          uploadedByUserId,
          category: meta.category,
          title: meta.title,
          description: meta.description ?? null,
          propertyId: meta.propertyId ?? null,
          leadId: meta.leadId ?? null,
          fileKey,
          fileName: file.filename ?? meta.title,
          mimeType: file.mimetype,
          sizeBytes: file.buffer.length,
        },
        select: { id: true },
      });
    } catch (error) {
      // Rollback: evita objeto órfão no R2 se a persistência falhar.
      await deleteObject(fileKey).catch(() => undefined);
      throw error;
    }
  }

  async list(organizationId: string, query: DocumentQuery = {}): Promise<DocumentSummary[]> {
    const where: Prisma.DocumentWhereInput = { organizationId, deletedAt: null };
    if (query.category) where.category = query.category;
    if (query.propertyId) where.propertyId = query.propertyId;
    if (query.leadId) where.leadId = query.leadId;
    if (query.q) {
      where.OR = [
        { title: { contains: query.q, mode: 'insensitive' } },
        { fileName: { contains: query.q, mode: 'insensitive' } },
        { description: { contains: query.q, mode: 'insensitive' } },
      ];
    }
    const rows = await prisma.document.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: SUMMARY_SELECT,
    });
    return rows.map(flatten);
  }

  async findOne(organizationId: string, id: string): Promise<DocumentSummary | null> {
    const row = await prisma.document.findFirst({
      where: { id, organizationId, deletedAt: null },
      select: SUMMARY_SELECT,
    });
    return row ? flatten(row) : null;
  }

  /** URL assinada para download (objeto privado). `null` se não encontrado. */
  async downloadUrl(organizationId: string, id: string): Promise<string | null> {
    const doc = await prisma.document.findFirst({
      where: { id, organizationId, deletedAt: null },
      select: { fileKey: true },
    });
    if (!doc) return null;
    return signedDownloadUrl(doc.fileKey);
  }

  async updateMeta(
    organizationId: string,
    id: string,
    data: UpdateDocumentData,
  ): Promise<{ id: string } | null> {
    const owned = await prisma.document.findFirst({
      where: { id, organizationId, deletedAt: null },
      select: { id: true },
    });
    if (!owned) return null;
    await this.assertLinksInOrg(organizationId, data.propertyId, data.leadId);
    await prisma.document.update({
      where: { id },
      data: {
        title: data.title,
        category: data.category,
        description: data.description,
        propertyId: data.propertyId,
        leadId: data.leadId,
      },
    });
    return { id };
  }

  /**
   * Remove o documento: soft delete da linha (preserva auditoria) + remoção do
   * objeto no R2 (apaga o conteúdo sensível de fato — LGPD). `false` se ausente.
   */
  async remove(organizationId: string, id: string): Promise<boolean> {
    const doc = await prisma.document.findFirst({
      where: { id, organizationId, deletedAt: null },
      select: { id: true, fileKey: true },
    });
    if (!doc) return false;
    await prisma.document.update({ where: { id: doc.id }, data: { deletedAt: new Date() } });
    await deleteObject(doc.fileKey).catch(() => {
      this.logger.warn(`Falha ao remover objeto do R2 do documento ${doc.id}`);
    });
    return true;
  }

  /** Garante que imóvel/lead vinculados pertencem à organização (anti cross-tenant). */
  private async assertLinksInOrg(
    organizationId: string,
    propertyId?: string,
    leadId?: string,
  ): Promise<void> {
    if (propertyId) {
      const property = await prisma.property.findFirst({
        where: { id: propertyId, organizationId, deletedAt: null },
        select: { id: true },
      });
      if (!property) throw new BadRequestException('Imóvel inválido para esta organização');
    }
    if (leadId) {
      const lead = await prisma.lead.findFirst({
        where: { id: leadId, organizationId, deletedAt: null },
        select: { id: true },
      });
      if (!lead) throw new BadRequestException('Lead inválido para esta organização');
    }
  }
}
