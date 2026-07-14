import { Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@imobia/database';
import { AuditService } from '../audit/audit.service';

const TOMBSTONE = '[dado removido a pedido do titular — LGPD]';

/** Máscara de telefone p/ metadata de auditoria (não vazar PII no log). */
const maskPhone = (p: string | null): string | null =>
  p ? p.replace(/\d(?=\d{2})/g, '*') : null;

export type AuditTrailItem = {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: unknown;
  actor: string;
  createdAt: string;
};

export type LeadDataExport = {
  exportedAt: string;
  organizationId: string;
  lead: Record<string, unknown>;
  conversations: {
    channel: string;
    messages: { direction: string; sentBy: string; content: string; sentAt: string }[];
  }[];
  visits: Record<string, unknown>[];
  documents: Record<string, unknown>[];
  interests: Record<string, unknown>[];
};

@Injectable()
export class LgpdService {
  constructor(private readonly audit: AuditService) {}

  private async assertLead(organizationId: string, leadId: string) {
    const lead = await prisma.lead.findFirst({ where: { id: leadId, organizationId } });
    if (!lead) throw new NotFoundException('Lead não encontrado');
    return lead;
  }

  /**
   * Reúne TODOS os dados pessoais do lead (titular) — LGPD art. 18 (acesso/
   * portabilidade). Documentos entram só como metadados (o binário fica no R2).
   */
  async exportLead(
    organizationId: string,
    leadId: string,
    actorUserId?: string,
  ): Promise<LeadDataExport> {
    const lead = await this.assertLead(organizationId, leadId);

    const [conversations, visits, documents, interests] = await Promise.all([
      prisma.conversation.findMany({
        where: { leadId, organizationId },
        select: {
          whatsappAccountId: true,
          messages: {
            orderBy: { sentAt: 'asc' },
            select: { direction: true, sentBy: true, content: true, sentAt: true, channel: true },
          },
        },
      }),
      prisma.visit.findMany({
        where: { leadId, organizationId },
        select: { scheduledAt: true, status: true, outcome: true, outcomeNotes: true },
      }),
      prisma.document.findMany({
        where: { leadId, organizationId, deletedAt: null },
        select: { title: true, category: true, fileName: true, mimeType: true, createdAt: true },
      }),
      prisma.leadInterest.findMany({
        where: { leadId },
        select: { interest: true, createdAt: true, property: { select: { title: true } } },
      }),
    ]);

    await this.audit.log({
      organizationId,
      userId: actorUserId,
      action: 'data.exported',
      entityType: 'lead',
      entityId: leadId,
      metadata: { leadPhone: maskPhone(lead.phoneE164) },
    });

    return {
      exportedAt: new Date().toISOString(),
      organizationId,
      lead: {
        id: lead.id,
        name: lead.name,
        email: lead.email,
        phone: lead.phoneE164,
        stage: lead.stage,
        temperature: lead.temperature,
        source: lead.source,
        profile: lead.profile,
        qualificationScore: lead.qualificationScore,
        consentGivenAt: lead.consentGivenAt,
        createdAt: lead.createdAt,
      },
      conversations: conversations.map((c) => ({
        channel: c.messages[0]?.channel ?? (c.whatsappAccountId ? 'WHATSAPP' : 'INTERNAL'),
        messages: c.messages.map((m) => ({
          direction: m.direction,
          sentBy: m.sentBy,
          content: m.content,
          sentAt: m.sentAt.toISOString(),
        })),
      })),
      visits: visits.map((v) => ({
        scheduledAt: v.scheduledAt.toISOString(),
        status: v.status,
        outcome: v.outcome,
        outcomeNotes: v.outcomeNotes,
      })),
      documents: documents.map((d) => ({
        title: d.title,
        category: d.category,
        fileName: d.fileName,
        mimeType: d.mimeType,
        createdAt: d.createdAt.toISOString(),
      })),
      interests: interests.map((i) => ({
        property: i.property.title,
        interest: i.interest,
        createdAt: i.createdAt.toISOString(),
      })),
    };
  }

  /**
   * Direito ao esquecimento (LGPD art. 18): anonimiza o PII do lead, apaga o
   * conteúdo das mensagens e soft-deleta os documentos vinculados. Mantém o
   * "casco" do registro para integridade referencial (visitas/negócios).
   */
  async eraseLead(
    organizationId: string,
    leadId: string,
    actorUserId?: string,
  ): Promise<{ erased: true }> {
    const lead = await this.assertLead(organizationId, leadId);

    await prisma.$transaction([
      prisma.message.updateMany({
        where: { conversation: { leadId, organizationId } },
        data: { content: TOMBSTONE, transcription: null, mediaUrl: null, mediaCaption: null },
      }),
      prisma.document.updateMany({
        where: { leadId, organizationId, deletedAt: null },
        data: { deletedAt: new Date() },
      }),
      prisma.lead.update({
        where: { id: leadId },
        data: {
          name: null,
          email: null,
          phone: 'anon',
          phoneE164: `anon:${leadId}`,
          profile: {},
          qualificationScore: 0,
          optOutAt: new Date(),
          deletedAt: new Date(),
        },
      }),
    ]);

    await this.audit.log({
      organizationId,
      userId: actorUserId,
      action: 'data.erased',
      entityType: 'lead',
      entityId: leadId,
      metadata: { leadPhone: maskPhone(lead.phoneE164) },
    });
    return { erased: true };
  }

  /** Trilha de auditoria das ações sensíveis (LGPD e afins) da organização. */
  async auditTrail(organizationId: string, limit = 100): Promise<AuditTrailItem[]> {
    const rows = await prisma.auditLog.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 200),
      select: {
        id: true,
        action: true,
        entityType: true,
        entityId: true,
        metadata: true,
        createdAt: true,
        user: { select: { name: true } },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      action: r.action,
      entityType: r.entityType,
      entityId: r.entityId,
      metadata: r.metadata,
      actor: r.user?.name ?? 'Sistema',
      createdAt: r.createdAt.toISOString(),
    }));
  }
}
