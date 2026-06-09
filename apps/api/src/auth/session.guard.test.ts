import { type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mocka o BetterAuth para não disparar loadEnv/betterAuth ao importar o guard.
const { getSessionMock } = vi.hoisted(() => ({ getSessionMock: vi.fn() }));
vi.mock('./auth', () => ({ auth: { api: { getSession: getSessionMock } } }));

import { SessionGuard } from './session.guard';

type FakeReq = { headers: Record<string, string>; user?: unknown };

function makeContext(req: FakeReq): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => ({}),
      getNext: () => ({}),
    }),
  } as unknown as ExecutionContext;
}

describe('SessionGuard', () => {
  let guard: SessionGuard;

  beforeEach(() => {
    getSessionMock.mockReset();
    guard = new SessionGuard();
  });

  it('rejeita (401) quando não há sessão', async () => {
    getSessionMock.mockResolvedValue(null);
    await expect(guard.canActivate(makeContext({ headers: {} }))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('aceita e popula request.user a partir da sessão', async () => {
    getSessionMock.mockResolvedValue({
      user: { id: 'u1', email: 'a@b.com', name: 'A', role: 'OWNER', organizationId: 'o1' },
      session: {},
    });
    const req: FakeReq = { headers: { cookie: 'better-auth.session_token=abc' } };

    await expect(guard.canActivate(makeContext(req))).resolves.toBe(true);
    expect(req.user).toEqual({
      id: 'u1',
      email: 'a@b.com',
      name: 'A',
      role: 'OWNER',
      organizationId: 'o1',
    });
  });

  it('aplica defaults quando role/organizationId não vêm na sessão', async () => {
    getSessionMock.mockResolvedValue({
      user: { id: 'u2', email: 'b@b.com', name: 'B' },
      session: {},
    });
    const req: FakeReq = { headers: {} };

    await guard.canActivate(makeContext(req));
    expect(req.user).toMatchObject({ role: 'BROKER', organizationId: null });
  });
});
