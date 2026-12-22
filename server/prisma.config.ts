import { defineConfig } from 'prisma/config';
import { loadEnv } from './scripts/env';

loadEnv();

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: process.env.DATABASE_URL ?? 'postgresql://gplus:gplus_local@localhost:5433/gplus' },
});
