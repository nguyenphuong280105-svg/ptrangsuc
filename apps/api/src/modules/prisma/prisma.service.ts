import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    try {
      await this.$connect();
    } catch (err) {
      console.warn('Database connection warning (PostgreSQL might still be starting or in mock mode):', err?.message || err);
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
