import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { AdminAuthController } from './admin-auth.controller';
import { AdminAuthService } from './admin-auth.service';
import { AdminRolesGuard, AdminSessionGuard } from './admin-session.guard';

@Module({
  imports: [PrismaModule],
  controllers: [AdminAuthController],
  providers: [AdminAuthService, AdminSessionGuard, AdminRolesGuard],
  exports: [AdminAuthService, AdminSessionGuard, AdminRolesGuard],
})
export class AdminAuthModule {}
