import 'reflect-metadata';
import { ServiceUnavailableException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock do banco antes de importar o serviço (hoisted para rodar antes dos imports).
const { queryRawMock } = vi.hoisted(() => ({ queryRawMock: vi.fn() }));
vi.mock('@anfitri/database', () => ({ prisma: { $queryRaw: queryRawMock } }));

import { HealthController } from './health.controller';
import { HealthService } from './health.service';

describe('HealthController', () => {
  let controller: HealthController;

  beforeEach(() => {
    queryRawMock.mockReset();
    controller = new HealthController(new HealthService());
  });

  it('liveness responde ok sem tocar no banco', () => {
    const report = controller.liveness();
    expect(report.status).toBe('ok');
    expect(report.uptimeSeconds).toBeGreaterThanOrEqual(0);
    expect(queryRawMock).not.toHaveBeenCalled();
  });

  it('readiness responde ok quando o banco está saudável', async () => {
    queryRawMock.mockResolvedValueOnce([{ ok: 1 }]);
    const report = await controller.readiness();
    expect(report.status).toBe('ok');
    expect(report.checks.database.ok).toBe(true);
    expect(report.checks.database.latencyMs).toBeGreaterThanOrEqual(0);
  });

  it('readiness lança 503 quando o banco está fora', async () => {
    queryRawMock.mockRejectedValueOnce(new Error('connection refused'));
    await expect(controller.readiness()).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
