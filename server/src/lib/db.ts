import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function create(): PrismaClient {
  const url = process.env.DATABASE_URL ?? 'postgresql://gplus:gplus_local@localhost:5433/gplus';
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
}

/** Cliente único do banco (reaproveitado no modo de desenvolvimento). */
export const db: PrismaClient = globalForPrisma.prisma ?? create();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db;
