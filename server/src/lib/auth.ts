import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { db } from '@/lib/db';
import { allowedOrigins } from '@/lib/cors';

/**
 * Login da plataforma (Better Auth, guardado no nosso PostgreSQL).
 * Quem se cadastra pelo site entra sempre como CLIENTE: papéis de arquiteto, lojista,
 * parceiro, colaborador e administração só são dados pela administração (campo `role` sem entrada pública).
 */
export const auth = betterAuth({
  database: prismaAdapter(db, { provider: 'postgresql' }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL ?? 'http://localhost:3100',
  trustedOrigins: allowedOrigins(),
  emailAndPassword: { enabled: true, minPasswordLength: 8, maxPasswordLength: 128, autoSignIn: true },
  user: {
    additionalFields: {
      role: { type: 'string', required: false, defaultValue: 'CLIENTE', input: false },
      status: { type: 'string', required: false, defaultValue: 'ativo', input: false },
      storeSlug: { type: 'string', required: false, input: false },
      professionalSlug: { type: 'string', required: false, input: false },
    },
  },
  session: { expiresIn: 60 * 60 * 24 * 14, updateAge: 60 * 60 * 24 },
  advanced: { useSecureCookies: process.env.NODE_ENV === 'production' },
});
