import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { db } from '@/lib/db';
import { allowedOrigins } from '@/lib/cors';

/** Em produção, recusa subir com a chave de exemplo ou uma chave curta (a de exemplo está no repositório público). */
export function checkSecret(secret: string | undefined): string | undefined {
  if (process.env.NODE_ENV === 'production' && process.env.NEXT_PHASE !== 'phase-production-build') {
    if (!secret || secret.length < 32 || secret.startsWith('troque-esta-chave')) {
      throw new Error('BETTER_AUTH_SECRET ausente, curta ou igual à de exemplo. Gere uma chave aleatória de 32+ caracteres (openssl rand -base64 32).');
    }
  }
  return secret;
}

/**
 * Login da plataforma (Better Auth, guardado no nosso PostgreSQL).
 * Quem se cadastra pelo site entra sempre como CLIENTE: papéis de arquiteto, lojista,
 * parceiro, colaborador e administração só são dados pela administração (campo `role` sem entrada pública).
 */
export const auth = betterAuth({
  database: prismaAdapter(db, { provider: 'postgresql' }),
  secret: checkSecret(process.env.BETTER_AUTH_SECRET),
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
  /* cookie "Secure" so quando o endereco publico e https (em http puro, ex.: acesso por IP, o navegador descartaria o cookie) */
  advanced: { useSecureCookies: process.env.NODE_ENV === 'production' && (process.env.BETTER_AUTH_URL ?? '').startsWith('https://') },
});
