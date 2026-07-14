import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import type { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import type { SessionUser } from '../auth/session.guard';
import { AuditService } from './audit.service';

type Cfg = { action: string; entityType: string; entityId?: 'param' | 'response' };

/**
 * Allowlist de mutações sensíveis a auditar, por `MÉTODO rota-padrão`. Rotas fora
 * da lista não são registradas (evita ruído). `entityId`: de onde extrair o id —
 * do parâmetro `:id` da rota ou do corpo da resposta.
 */
const AUDITED: Record<string, Cfg> = {
  'POST /api/leads': { action: 'lead.created', entityType: 'lead', entityId: 'response' },
  'DELETE /api/leads/:id': { action: 'lead.deleted', entityType: 'lead', entityId: 'param' },
  'POST /api/leads/import': { action: 'lead.imported', entityType: 'lead' },
  'POST /api/properties': { action: 'property.created', entityType: 'property', entityId: 'response' },
  'POST /api/properties/import': { action: 'property.imported', entityType: 'property' },
  'POST /api/whatsapp/account': { action: 'whatsapp.connected', entityType: 'whatsapp_account' },
  'DELETE /api/whatsapp/account': {
    action: 'whatsapp.disconnected',
    entityType: 'whatsapp_account',
  },
  'PATCH /api/organization': { action: 'organization.updated', entityType: 'organization' },
  'DELETE /api/documents/:id': { action: 'document.deleted', entityType: 'document', entityId: 'param' },
};

type AuditRequest = {
  method: string;
  url: string;
  ip?: string;
  params?: Record<string, string>;
  headers?: Record<string, unknown>;
  user?: SessionUser;
  routeOptions?: { url?: string };
};

/**
 * Interceptor global: registra na trilha (AuditLog) as ações sensíveis bem-
 * sucedidas (o `tap` só dispara sem erro). Complementa a auditoria explícita do
 * LgpdService. Não interfere na resposta. Ver BT-021.
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly audit: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<AuditRequest>();
    return next.handle().pipe(
      tap((body) => {
        const pattern = req.routeOptions?.url ?? req.url;
        const cfg = AUDITED[`${req.method} ${pattern}`];
        if (!cfg) return;
        const user = req.user;
        if (!user?.organizationId) return;

        const entityId =
          cfg.entityId === 'param'
            ? (req.params?.id ?? null)
            : cfg.entityId === 'response'
              ? ((body as { id?: string } | undefined)?.id ?? null)
              : null;

        void this.audit.log({
          organizationId: user.organizationId,
          userId: user.id,
          action: cfg.action,
          entityType: cfg.entityType,
          entityId,
          ipAddress: req.ip ?? null,
          userAgent: (req.headers?.['user-agent'] as string | undefined) ?? null,
        });
      }),
    );
  }
}
