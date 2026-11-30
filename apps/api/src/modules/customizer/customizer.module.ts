import { Module } from '@nestjs/common';
import { CustomizerController } from './customizer.controller';
import { CustomizerService } from './customizer.service';
import { GemstonesModule } from '../gemstones/gemstones.module';

@Module({
  imports: [GemstonesModule],
  controllers: [CustomizerController],
  providers: [CustomizerService],
  exports: [CustomizerService],
})
export class CustomizerModule {}
