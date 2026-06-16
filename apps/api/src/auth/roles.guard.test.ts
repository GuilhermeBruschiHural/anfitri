import { type ExecutionContext, ForbiddenException } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { describe, expect, it } from 'vitest';
import { RolesGuard } from './roles.guard';

function makeReflector(roles: string[] | undefined): Reflector {
  return { getAllAndOverride: () => roles } as unknown as Reflector;
}

function makeContext(role?: string): ExecutionContext {
  const request = { user: role ? { role } : undefined };
  return {
    switchToHttp: () => ({ getRequest: () => request, getResponse: () => ({}), getNext: () => ({}) }),
    getHandler: () => undefined,
    getClass: () => undefined,
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  it('libera quando nenhum papel é exigido', () => {
    const guard = new RolesGuard(makeReflector(undefined));
    expect(guard.canActivate(makeContext('BROKER'))).toBe(true);
  });

  it('libera quando o papel do usuário está entre os exigidos', () => {
    const guard = new RolesGuard(makeReflector(['OWNER', 'ADMIN']));
    expect(guard.canActivate(makeContext('ADMIN'))).toBe(true);
  });

  it('bloqueia (403) quando o papel não está entre os exigidos', () => {
    const guard = new RolesGuard(makeReflector(['OWNER', 'ADMIN']));
    expect(() => guard.canActivate(makeContext('BROKER'))).toThrow(ForbiddenException);
  });

  it('bloqueia quando não há usuário/role', () => {
    const guard = new RolesGuard(makeReflector(['OWNER']));
    expect(() => guard.canActivate(makeContext())).toThrow(ForbiddenException);
  });
});
