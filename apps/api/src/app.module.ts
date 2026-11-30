import { Module } from '@nestjs/common';
import { PrismaModule } from './modules/prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { GemstonesModule } from './modules/gemstones/gemstones.module';
import { CustomizerModule } from './modules/customizer/customizer.module';
import { RecommendationsModule } from './modules/recommendations/recommendations.module';
import { CartModule } from './modules/cart/cart.module';
import { OrdersModule } from './modules/orders/orders.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { CouponsModule } from './modules/coupons/coupons.module';
import { BlogModule } from './modules/blog/blog.module';
import { AdminModule } from './modules/admin/admin.module';
import { HealthController } from './modules/health/health.controller';
import { AdminAuthModule } from './modules/admin-auth/admin-auth.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    CatalogModule,
    GemstonesModule,
    CustomizerModule,
    RecommendationsModule,
    CartModule,
    OrdersModule,
    ReviewsModule,
    CouponsModule,
    BlogModule,
    AdminModule,
    AdminAuthModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
