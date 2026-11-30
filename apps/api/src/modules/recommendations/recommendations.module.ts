import { Module } from '@nestjs/common';
import { RecommendationsController } from './recommendations.controller';
import { RecommendationsService } from './recommendations.service';
import { CatalogModule } from '../catalog/catalog.module';
import { GemstonesModule } from '../gemstones/gemstones.module';

@Module({
  imports: [CatalogModule, GemstonesModule],
  controllers: [RecommendationsController],
  providers: [RecommendationsService],
  exports: [RecommendationsService],
})
export class RecommendationsModule {}
