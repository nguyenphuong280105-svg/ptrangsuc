import { Module } from '@nestjs/common';
import { GemstonesController } from './gemstones.controller';
import { GemstonesService } from './gemstones.service';

@Module({
  controllers: [GemstonesController],
  providers: [GemstonesService],
  exports: [GemstonesService],
})
export class GemstonesModule {}
