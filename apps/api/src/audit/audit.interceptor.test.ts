import type { CallHandler, ExecutionContext } from '@nestjs/common';
import { of } from 'rxjs';
import { firstValueFrom } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuditService } from './audit.service';
import { AuditInterceptor } from './audit.interceptor';

const makeCtx = (req: Record<string, unknown>): ExecutionContext =>
  ({ switchToHttp: () => ({ getRequest: () => req }) }) as unknown as ExecutionContext;

const makeNext = (body: unknown): CallHandler => ({ handle: () => of(body) });

const user = { id: 'u1', role: 'OWNER', organizationId: 'org-1', email: 'o@x', name: 'O' };

describe('AuditInterceptor', () => {
  const log = vi.fn();
  const audit = { log } as unknown as AuditService;
  let interceptor: AuditInterceptor;
  beforeEach(() => {
    log.mockReset();
    interceptor = new AuditInterceptor(audit);
  });

  async function run(req: Record<string, unknown>, body: unknown) {
    await firstValueFrom(interceptor.intercept(makeCtx(req), makeNext(body)));
  }

  it('audita criação de lead com id da resposta', async () => {
    await run(
      { method: 'POST', routeOptions: { url: '/api/leads' }, user, params: {}, headers: {}, ip: '1.2.3.4' },
      { id: 'lead-9' },
    );
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0]![0]).toMatchObject({
      action: 'lead.created',
      entityType: 'lead',
      entityId: 'lead-9',
      organizationId: 'org-1',
      userId: 'u1',
    });
  });

  it('audita exclusão de lead com id do parâmetro da rota', async () => {
    await run(
      { method: 'DELETE', routeOptions: { url: '/api/leads/:id' }, user, params: { id: 'lead-3' }, headers: {} },
      undefined,
    );
    expect(log.mock.calls[0]![0]).toMatchObject({ action: 'lead.deleted', entityId: 'lead-3' });
  });

  it('NÃO audita rotas fora da allowlist', async () => {
    await run({ method: 'GET', routeOptions: { url: '/api/leads' }, user, headers: {} }, []);
    expect(log).not.toHaveBeenCalled();
  });

  it('NÃO audita quando não há org no usuário', async () => {
    await run(
      { method: 'POST', routeOptions: { url: '/api/leads' }, user: { id: 'u1', role: 'OWNER' }, headers: {} },
      { id: 'x' },
    );
    expect(log).not.toHaveBeenCalled();
  });

  it('não quebra a resposta: repassa o corpo do handler', async () => {
    const body = { id: 'prop-1', title: 'X' };
    const out = await firstValueFrom(
      interceptor.intercept(
        makeCtx({ method: 'POST', routeOptions: { url: '/api/properties' }, user, headers: {} }),
        makeNext(body),
      ),
    );
    expect(out).toBe(body);
    expect(log.mock.calls[0]![0]).toMatchObject({ action: 'property.created', entityId: 'prop-1' });
  });
});
