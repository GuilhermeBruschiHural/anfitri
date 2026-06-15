import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { prisma } from '@imobia/database';
import sharp from 'sharp';
import { deleteObject, putObject, signedDownloadUrl } from '../storage/r2';

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_INPUT_PIXELS = 50_000_000; // ~50 MP — defesa contra "decompression bomb"

export type PhotoVariant = 'thumb' | 'full';

export type UploadedFile = { buffer: Buffer; mimetype: string; filename?: string };

@Injectable()
export class PhotoService {
  private readonly logger = new Logger(PhotoService.name);

  /** Faz upload de uma foto: valida, gera webp principal + thumbnail, salva no R2 e persiste. */
  async add(
    organizationId: string,
    propertyId: string,
    file: UploadedFile,
  ): Promise<{ id: string; order: number }> {
    const property = await prisma.property.findFirst({
      where: { id: propertyId, organizationId, deletedAt: null },
      select: { id: true },
    });
    if (!property) throw new NotFoundException('Imóvel não encontrado');

    if (!ALLOWED_MIME.has(file.mimetype)) {
      throw new BadRequestException('Formato inválido. Use JPEG, PNG ou WebP.');
    }
    if (file.buffer.length === 0) throw new BadRequestException('Arquivo vazio.');
    if (file.buffer.length > MAX_BYTES) throw new BadRequestException('Imagem maior que 10 MB.');

    // Sharp re-decodifica (não confia no mimetype) e protege contra bombas de pixels.
    let main: Buffer;
    let thumb: Buffer;
    try {
      [main, thumb] = await Promise.all([
        sharp(file.buffer, { limitInputPixels: MAX_INPUT_PIXELS })
          .rotate()
          .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 82 })
          .toBuffer(),
        sharp(file.buffer, { limitInputPixels: MAX_INPUT_PIXELS })
          .rotate()
          .resize({ width: 400, height: 400, fit: 'cover' })
          .webp({ quality: 75 })
          .toBuffer(),
      ]);
    } catch (error) {
      this.logger.warn(
        `Falha ao processar imagem (imóvel ${propertyId}): ${error instanceof Error ? error.message : 'erro'}`,
      );
      throw new BadRequestException('Não foi possível processar a imagem.');
    }

    const base = `orgs/${organizationId}/properties/${propertyId}/${randomUUID()}`;
    const mainKey = `${base}.webp`;
    const thumbKey = `${base}.thumb.webp`;
    await Promise.all([
      putObject(mainKey, main, 'image/webp'),
      putObject(thumbKey, thumb, 'image/webp'),
    ]);

    try {
      // count + create na mesma transação para reduzir corrida no `order`.
      return await prisma.$transaction(async (tx) => {
        const order = await tx.propertyPhoto.count({ where: { propertyId } });
        return tx.propertyPhoto.create({
          data: { propertyId, url: mainKey, thumbnailUrl: thumbKey, order },
          select: { id: true, order: true },
        });
      });
    } catch (error) {
      // Rollback: remove os objetos recém-enviados para não deixar órfãos no R2.
      await Promise.allSettled([deleteObject(mainKey), deleteObject(thumbKey)]);
      throw error;
    }
  }

  /** URL assinada para servir uma foto, validando que pertence à organização. */
  async signedUrl(
    organizationId: string,
    propertyId: string,
    photoId: string,
    variant: PhotoVariant,
  ): Promise<string | null> {
    const photo = await prisma.propertyPhoto.findFirst({
      where: { id: photoId, propertyId, property: { organizationId, deletedAt: null } },
      select: { url: true, thumbnailUrl: true },
    });
    if (!photo) return null;
    const key = variant === 'thumb' ? (photo.thumbnailUrl ?? photo.url) : photo.url;
    return signedDownloadUrl(key);
  }

  /** Remove a foto (R2 + banco), validando a organização. Retorna false se não existir. */
  async remove(organizationId: string, propertyId: string, photoId: string): Promise<boolean> {
    const photo = await prisma.propertyPhoto.findFirst({
      where: { id: photoId, propertyId, property: { organizationId, deletedAt: null } },
      select: { id: true, url: true, thumbnailUrl: true },
    });
    if (!photo) return false;

    await prisma.propertyPhoto.delete({ where: { id: photo.id } });

    const settled = await Promise.allSettled([
      deleteObject(photo.url),
      photo.thumbnailUrl ? deleteObject(photo.thumbnailUrl) : Promise.resolve(),
    ]);
    const failed = settled.filter((s) => s.status === 'rejected').length;
    if (failed > 0) {
      this.logger.warn(`Falha ao remover ${failed} objeto(s) do R2 da foto ${photo.id}`);
    }
    return true;
  }
}
