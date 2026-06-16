import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CreateDocumentData } from '@imobia/shared';

const m = vi.hoisted(() => ({
  docFindFirst: vi.fn(),
  docFindMany: vi.fn(),
  docCreate: vi.fn(),
  docUpdate: vi.fn(),
  propFindFirst: vi.fn(),
  leadFindFirst: vi.fn(),
  putObject: vi.fn(),
  deleteObject: vi.fn(),
  signedDownloadUrl: vi.fn(),
}));

vi.mock('@imobia/database', () => ({
  prisma: {
    document: {
      findFirst: m.docFindFirst,
      findMany: m.docFindMany,
      create: m.docCreate,
      update: m.docUpdate,
    },
    property: { findFirst: m.propFindFirst },
    lead: { findFirst: m.leadFindFirst },
  },
  Prisma: {},
}));

vi.mock('../storage/r2', () => ({
  putObject: m.putObject,
  deleteObject: m.deleteObject,
  signedDownloadUrl: m.signedDownloadUrl,
}));

import { DocumentService } from './document.service';

const pdf = (bytes = 1000): { buffer: Buffer; mimetype: string; filename?: string } => ({
  buffer: Buffer.alloc(bytes, 1),
  mimetype: 'application/pdf',
  filename: 'contrato.pdf',
});

const meta = (over: Partial<CreateDocumentData> = {}): CreateDocumentData =>
  ({ title: 'Contrato', category: 'CONTRACT', ...over }) as CreateDocumentData;

describe('DocumentService', () => {
  let service: DocumentService;
  beforeEach(() => {
    Object.values(m).forEach((fn) => fn.mockReset());
    // R2 helpers retornam Promise por padrão (o rollback usa .catch()).
    m.putObject.mockResolvedValue(undefined);
    m.deleteObject.mockResolvedValue(undefined);
    service = new DocumentService();
  });

  it('faz upload no R2 e persiste, escopado na organização', async () => {
    m.docCreate.mockResolvedValue({ id: 'doc-1' });
    const res = await service.add('org-1', 'user-1', meta(), pdf());
    expect(res).toEqual({ id: 'doc-1' });
    expect(m.putObject).toHaveBeenCalledTimes(1);
    const createArg = m.docCreate.mock.calls[0]![0] as { data: Record<string, unknown> };
    expect(createArg.data.organizationId).toBe('org-1');
    expect(createArg.data.uploadedByUserId).toBe('user-1');
    expect(String(createArg.data.fileKey)).toContain('orgs/org-1/documents/');
  });

  it('rejeita MIME não suportado', async () => {
    await expect(
      service.add('org-1', 'user-1', meta(), { buffer: Buffer.alloc(10), mimetype: 'application/x-msdownload' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(m.putObject).not.toHaveBeenCalled();
  });

  it('rejeita arquivo acima de 20 MB', async () => {
    const big = { buffer: Buffer.alloc(21 * 1024 * 1024), mimetype: 'application/pdf' };
    await expect(service.add('org-1', 'user-1', meta(), big)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(m.putObject).not.toHaveBeenCalled();
  });

  it('rejeita imóvel vinculado de outra organização', async () => {
    m.propFindFirst.mockResolvedValue(null);
    await expect(
      service.add('org-1', 'user-1', meta({ propertyId: 'prop-x' }), pdf()),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(m.putObject).not.toHaveBeenCalled();
  });

  it('remove objeto órfão do R2 se a persistência falhar', async () => {
    m.docCreate.mockRejectedValue(new Error('db down'));
    await expect(service.add('org-1', 'user-1', meta(), pdf())).rejects.toThrow('db down');
    expect(m.deleteObject).toHaveBeenCalledTimes(1);
  });

  it('downloadUrl assina quando o documento é da organização', async () => {
    m.docFindFirst.mockResolvedValue({ fileKey: 'orgs/org-1/documents/abc' });
    m.signedDownloadUrl.mockResolvedValue('https://r2/signed');
    const url = await service.downloadUrl('org-1', 'doc-1');
    expect(url).toBe('https://r2/signed');
  });

  it('downloadUrl retorna null para documento de outra org', async () => {
    m.docFindFirst.mockResolvedValue(null);
    const url = await service.downloadUrl('org-1', 'doc-x');
    expect(url).toBeNull();
    expect(m.signedDownloadUrl).not.toHaveBeenCalled();
  });

  it('remove faz soft delete + apaga o objeto no R2', async () => {
    m.docFindFirst.mockResolvedValue({ id: 'doc-1', fileKey: 'orgs/org-1/documents/abc' });
    m.docUpdate.mockResolvedValue({});
    m.deleteObject.mockResolvedValue(undefined);
    const ok = await service.remove('org-1', 'doc-1');
    expect(ok).toBe(true);
    const arg = m.docUpdate.mock.calls[0]![0] as { data: Record<string, unknown> };
    expect(arg.data.deletedAt).toBeInstanceOf(Date);
    expect(m.deleteObject).toHaveBeenCalledWith('orgs/org-1/documents/abc');
  });

  it('list achata uploadedBy -> uploadedByName e filtra por categoria', async () => {
    m.docFindMany.mockResolvedValue([{ id: 'd1', uploadedBy: { name: 'Ana' }, title: 'X' }]);
    const res = await service.list('org-1', { category: 'IDENTITY' as never });
    const where = m.docFindMany.mock.calls[0]![0].where as Record<string, unknown>;
    expect(where.organizationId).toBe('org-1');
    expect(where.category).toBe('IDENTITY');
    expect(res[0]).toMatchObject({ id: 'd1', uploadedByName: 'Ana' });
    expect(res[0]).not.toHaveProperty('uploadedBy');
  });
});
