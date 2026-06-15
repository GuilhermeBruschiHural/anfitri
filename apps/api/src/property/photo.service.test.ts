import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  findFirstProp: vi.fn(),
  countPhoto: vi.fn(),
  createPhoto: vi.fn(),
  findFirstPhoto: vi.fn(),
  deletePhoto: vi.fn(),
  putObject: vi.fn(),
  signedUrl: vi.fn(),
  deleteObject: vi.fn(),
}));

vi.mock('@imobia/database', () => {
  const propertyPhoto = {
    count: m.countPhoto,
    create: m.createPhoto,
    findFirst: m.findFirstPhoto,
    delete: m.deletePhoto,
  };
  return {
    prisma: {
      property: { findFirst: m.findFirstProp },
      propertyPhoto,
      // Executa o callback com um "tx" que reusa os mesmos mocks.
      $transaction: (cb: (tx: { propertyPhoto: typeof propertyPhoto }) => unknown) =>
        cb({ propertyPhoto }),
    },
  };
});

vi.mock('../storage/r2', () => ({
  putObject: m.putObject,
  signedDownloadUrl: m.signedUrl,
  deleteObject: m.deleteObject,
}));

vi.mock('sharp', () => {
  const chain = {
    rotate: () => chain,
    resize: () => chain,
    webp: () => chain,
    toBuffer: async () => Buffer.from('processed-image'),
  };
  return { default: () => chain };
});

import { PhotoService } from './photo.service';

const png = { buffer: Buffer.from('fake-png-bytes'), mimetype: 'image/png', filename: 'foto.png' };

describe('PhotoService.add', () => {
  let service: PhotoService;
  beforeEach(() => {
    Object.values(m).forEach((fn) => fn.mockReset());
    service = new PhotoService();
  });

  it('processa e salva 2 objetos (principal + thumb) e persiste a foto', async () => {
    m.findFirstProp.mockResolvedValue({ id: 'prop-1' });
    m.countPhoto.mockResolvedValue(0);
    m.createPhoto.mockResolvedValue({ id: 'ph-1', order: 0 });

    const result = await service.add('org-1', 'prop-1', png);

    expect(result).toEqual({ id: 'ph-1', order: 0 });
    expect(m.putObject).toHaveBeenCalledTimes(2);
    const created = m.createPhoto.mock.calls[0]![0] as { data: Record<string, unknown> };
    expect(created.data.propertyId).toBe('prop-1');
    expect(String(created.data.url)).toContain('orgs/org-1/properties/prop-1/');
    expect(String(created.data.url)).toMatch(/\.webp$/);
    expect(String(created.data.thumbnailUrl)).toMatch(/\.thumb\.webp$/);
  });

  it('rejeita imóvel de outra organização (não encontrado)', async () => {
    m.findFirstProp.mockResolvedValue(null);
    await expect(service.add('org-1', 'prop-x', png)).rejects.toBeInstanceOf(NotFoundException);
    expect(m.putObject).not.toHaveBeenCalled();
  });

  it('rejeita formato não suportado', async () => {
    m.findFirstProp.mockResolvedValue({ id: 'prop-1' });
    await expect(
      service.add('org-1', 'prop-1', { buffer: Buffer.from('x'), mimetype: 'application/pdf' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejeita arquivo vazio', async () => {
    m.findFirstProp.mockResolvedValue({ id: 'prop-1' });
    await expect(
      service.add('org-1', 'prop-1', { buffer: Buffer.alloc(0), mimetype: 'image/png' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('PhotoService.signedUrl / remove', () => {
  let service: PhotoService;
  beforeEach(() => {
    Object.values(m).forEach((fn) => fn.mockReset());
    service = new PhotoService();
  });

  it('assina a URL do thumb quando a foto pertence à org', async () => {
    m.findFirstPhoto.mockResolvedValue({ url: 'k.webp', thumbnailUrl: 'k.thumb.webp' });
    m.signedUrl.mockResolvedValue('https://signed/thumb');
    const url = await service.signedUrl('org-1', 'prop-1', 'ph-1', 'thumb');
    expect(url).toBe('https://signed/thumb');
    expect(m.signedUrl).toHaveBeenCalledWith('k.thumb.webp');
  });

  it('retorna null quando a foto não é da org', async () => {
    m.findFirstPhoto.mockResolvedValue(null);
    expect(await service.signedUrl('org-1', 'prop-1', 'ph-x', 'full')).toBeNull();
  });

  it('remove a foto (banco + R2) quando existe', async () => {
    m.findFirstPhoto.mockResolvedValue({ id: 'ph-1', url: 'k.webp', thumbnailUrl: 'k.thumb.webp' });
    const ok = await service.remove('org-1', 'prop-1', 'ph-1');
    expect(ok).toBe(true);
    expect(m.deletePhoto).toHaveBeenCalledWith({ where: { id: 'ph-1' } });
    expect(m.deleteObject).toHaveBeenCalledTimes(2);
  });

  it('retorna false ao remover foto inexistente', async () => {
    m.findFirstPhoto.mockResolvedValue(null);
    expect(await service.remove('org-1', 'prop-1', 'ph-x')).toBe(false);
    expect(m.deletePhoto).not.toHaveBeenCalled();
  });
});
