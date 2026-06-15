import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PhotoController } from './photo.controller';
import { PhotoService } from './photo.service';
import { PropertyController } from './property.controller';
import { PropertyService } from './property.service';

@Module({
  imports: [AuthModule],
  controllers: [PropertyController, PhotoController],
  providers: [PropertyService, PhotoService],
})
export class PropertyModule {}
