import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { InvitationPublicController } from './invitation.public.controller';
import { InvitationService } from './invitation.service';
import { OrganizationController } from './organization.controller';
import { OrganizationService } from './organization.service';

@Module({
  imports: [AuthModule],
  controllers: [OrganizationController, InvitationPublicController],
  providers: [OrganizationService, InvitationService],
})
export class OrganizationModule {}
