import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { HealthService, type LivenessReport, type ReadinessReport } from './health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  /** GET /health — liveness, sempre 200 enquanto o processo responde. */
  @Get()
  liveness(): LivenessReport {
    return this.health.liveness();
  }

  /** GET /health/ready — readiness, 503 se alguma dependência crítica estiver fora. */
  @Get('ready')
  async readiness(): Promise<ReadinessReport> {
    const report = await this.health.readiness();
    if (report.status !== 'ok') {
      throw new ServiceUnavailableException(report);
    }
    return report;
  }
}
