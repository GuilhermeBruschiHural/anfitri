import '@fastify/multipart';
import {
  BadRequestException,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard, type SessionUser } from '../auth/session.guard';
import { PhotoService } from './photo.service';

@Controller('api/properties/:propertyId/photos')
@UseGuards(SessionGuard)
export class PhotoController {
  constructor(private readonly photos: PhotoService) {}

  // Upload é a operação mais pesada (Sharp + I/O no R2): aperta para 30/min por IP.
  @Throttle({ default: { ttl: 60_000, limit: 30 } })
  @Post()
  async upload(
    @CurrentUser() user: SessionUser | undefined,
    @Param('propertyId') propertyId: string,
    @Req() req: FastifyRequest,
  ): Promise<{ id: string; order: number }> {
    const organizationId = requireOrg(user);
    const file = await req.file();
    if (!file) throw new BadRequestException('Envie um arquivo de imagem no campo "file".');
    const buffer = await file.toBuffer();
    return this.photos.add(organizationId, propertyId, {
      buffer,
      mimetype: file.mimetype,
      filename: file.filename,
    });
  }

  @Get(':photoId')
  async serve(
    @CurrentUser() user: SessionUser | undefined,
    @Param('propertyId') propertyId: string,
    @Param('photoId') photoId: string,
    @Query('variant') variant: string | undefined,
    @Res() reply: FastifyReply,
  ): Promise<void> {
    const organizationId = requireOrg(user);
    const url = await this.photos.signedUrl(
      organizationId,
      propertyId,
      photoId,
      variant === 'thumb' ? 'thumb' : 'full',
    );
    if (!url) throw new NotFoundException('Foto não encontrada');
    await reply.redirect(url, 302);
  }

  @Delete(':photoId')
  @HttpCode(204)
  async remove(
    @CurrentUser() user: SessionUser | undefined,
    @Param('propertyId') propertyId: string,
    @Param('photoId') photoId: string,
  ): Promise<void> {
    const organizationId = requireOrg(user);
    const ok = await this.photos.remove(organizationId, propertyId, photoId);
    if (!ok) throw new NotFoundException('Foto não encontrada');
  }
}

function requireOrg(user: SessionUser | undefined): string {
  if (!user?.organizationId) {
    throw new ForbiddenException('Usuário sem organização vinculada');
  }
  return user.organizationId;
}
