import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    const url = process.env.DATABASE_URL && new URL(process.env.DATABASE_URL);
    if (url && process.env.VERCEL) {
      url.searchParams.set('sslmode', 'require');
      url.searchParams.set('connection_limit', '1');
    }
    super(url ? { datasourceUrl: url.href } : {});
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
