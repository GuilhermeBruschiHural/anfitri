import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { LeadModule } from '../lead/lead.module';
import { VisitController } from './visit.controller';
import { VisitService } from './visit.service';

@Module({
  imports: [AuthModule, LeadModule],
  controllers: [VisitController],
  providers: [VisitService],
  exports: [VisitService],
})
export class VisitModule {}
