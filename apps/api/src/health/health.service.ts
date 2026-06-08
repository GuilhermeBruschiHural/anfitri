import { Injectable } from '@nestjs/common';
import { prisma } from '@anfitri/database';

export type DependencyCheck = {
  ok: boolean;
  latencyMs: number;
  error?: string;
};

export type ReadinessReport = {
  status: 'ok' | 'degraded';
  uptimeSeconds: number;
  timestamp: string;
  checks: {
    database: DependencyCheck;
  };
};

export type LivenessReport = {
  status: 'ok';
  uptimeSeconds: number;
  timestamp: string;
};

@Injectable()
export class HealthService {
  /** Liveness: o processo está de pé. Não depende de serviços externos. */
  liveness(): LivenessReport {
    return {
      status: 'ok',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }

  /** Readiness: o processo consegue atender (banco respondendo). */
  async readiness(): Promise<ReadinessReport> {
    const database = await this.pingDatabase();
    return {
      status: database.ok ? 'ok' : 'degraded',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      checks: { database },
    };
  }

  private async pingDatabase(): Promise<DependencyCheck> {
    const start = Date.now();
    try {
      await prisma.$queryRaw`SELECT 1`;
      return { ok: true, latencyMs: Date.now() - start };
    } catch (error) {
      return {
        ok: false,
        latencyMs: Date.now() - start,
        error: error instanceof Error ? error.message : 'unknown error',
      };
    }
  }
}
