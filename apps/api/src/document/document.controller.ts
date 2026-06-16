import '@fastify/multipart';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@imobia/database';
import {
  type DocumentQuery,
  type UpdateDocumentData,
  createDocumentSchema,
  documentQuerySchema,
  updateDocumentSchema,
} from '@imobia/shared';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { SessionGuard, type SessionUser } from '../auth/session.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { type DocumentSummary, DocumentService } from './document.service';

@Controller('api/documents')
@UseGuards(SessionGuard)
export class DocumentController {
  constructor(private readonly documents: DocumentService) {}

  // Upload: apenas a imobiliária (OWNER/ADMIN) edita o acervo (functions.md §4).
  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  async upload(
    @CurrentUser() user: SessionUser | undefined,
    @Req() req: FastifyRequest,
  ): Promise<{ id: string }> {
    const organizationId = requireOrg(user);

    let fileBuffer: Buffer | undefined;
    let fileName: string | undefined;
    let mimetype: string | undefined;
    const fields: Record<string, string> = {};
    for await (const part of req.parts()) {
      if (part.type === 'file') {
        if (fileBuffer === undefined) {
          fileBuffer = await part.toBuffer();
          fileName = part.filename;
          mimetype = part.mimetype;
        } else {
          await part.toBuffer(); // drena partes extras (limite files:1)
        }
      } else {
        fields[part.fieldname] = String(part.value);
      }
    }

    if (!fileBuffer || !mimetype) {
      throw new BadRequestException('Envie um arquivo no campo "file".');
    }
    const parsed = createDocumentSchema.safeParse(fields);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues[0]?.message ?? 'Dados inválidos');
    }

    return this.documents.add(organizationId, user!.id, parsed.data, {
      buffer: fileBuffer,
      mimetype,
      filename: fileName,
    });
  }

  @Get()
  list(
    @CurrentUser() user: SessionUser | undefined,
    @Query(new ZodValidationPipe(documentQuerySchema)) query: DocumentQuery,
  ): Promise<DocumentSummary[]> {
    return this.documents.list(requireOrg(user), query);
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: SessionUser | undefined,
    @Param('id') id: string,
  ): Promise<DocumentSummary> {
    const doc = await this.documents.findOne(requireOrg(user), id);
    if (!doc) throw new NotFoundException('Documento não encontrado');
    return doc;
  }

  // Download liberado a qualquer membro (corretor: somente leitura).
  @Get(':id/download')
  async download(
    @CurrentUser() user: SessionUser | undefined,
    @Param('id') id: string,
    @Res() reply: FastifyReply,
  ): Promise<void> {
    const url = await this.documents.downloadUrl(requireOrg(user), id);
    if (!url) throw new NotFoundException('Documento não encontrado');
    await reply.redirect(url, 302);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  async update(
    @CurrentUser() user: SessionUser | undefined,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateDocumentSchema)) body: UpdateDocumentData,
  ): Promise<{ id: string }> {
    const result = await this.documents.updateMeta(requireOrg(user), id, body);
    if (!result) throw new NotFoundException('Documento não encontrado');
    return result;
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @HttpCode(204)
  async remove(
    @CurrentUser() user: SessionUser | undefined,
    @Param('id') id: string,
  ): Promise<void> {
    const ok = await this.documents.remove(requireOrg(user), id);
    if (!ok) throw new NotFoundException('Documento não encontrado');
  }
}

function requireOrg(user: SessionUser | undefined): string {
  if (!user?.organizationId) {
    throw new ForbiddenException('Usuário sem organização vinculada');
  }
  return user.organizationId;
}
