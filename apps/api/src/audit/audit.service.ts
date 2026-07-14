import { Injectable, Logger } from '@nestjs/common';
import { type Prisma, prisma } from '@imobia/database';

export type AuditEntry = {
  organizationId?: string | null;
  userId?: string | null;
  action: string; // ex.: "lead.deleted", "data.exported", "data.erased"
  entityType: string; // ex.: "lead", "property", "organization"
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string | null;
  userAgent?: string | null;
};

/**
 * Trilha de auditoria de ações sensíveis (CLAUDE §3.4/§10.2). Nunca lança: uma
 * falha ao auditar não pode derrubar a operação de negócio — apenas registra um
 * warning. NÃO gravar PII em claro no metadata (mascarar telefones/e-mails).
 */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  async log(entry: AuditEntry): Promise<void> {
    try {
      await prisma.auditLog.create({
        data: {
          organizationId: entry.organizationId ?? null,
          userId: entry.userId ?? null,
          action: entry.action,
          entityType: entry.entityType,
          entityId: entry.entityId ?? null,
          metadata: entry.metadata,
          ipAddress: entry.ipAddress ?? null,
          userAgent: entry.userAgent ?? null,
        },
      });
    } catch (err) {
      this.logger.warn(
        `Falha ao registrar auditoria (${entry.action}): ${err instanceof Error ? err.message : 'erro'}`,
      );
    }
  }
}
