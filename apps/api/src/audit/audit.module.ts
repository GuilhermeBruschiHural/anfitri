import { Global, Module } from '@nestjs/common';
import { AuditService } from './audit.service';

/** Global: qualquer service injeta AuditService sem importar o módulo. */
@Global()
@Module({
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
