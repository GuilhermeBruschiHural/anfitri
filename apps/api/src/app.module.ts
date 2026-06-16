import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { ConfigModule } from './config/config.module';
import { HealthModule } from './health/health.module';
import { OrganizationModule } from './organization/organization.module';
import { PropertyModule } from './property/property.module';

@Module({
  imports: [ConfigModule, HealthModule, AuthModule, PropertyModule, OrganizationModule],
})
export class AppModule {}
