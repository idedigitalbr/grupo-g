import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

async function bancoResponde(): Promise<boolean> {
  try {
    await db.$queryRaw`select 1`;
    return true;
  } catch {
    return false;
  }
}

export async function GET() {
  const banco = await bancoResponde();
  return Response.json({ ok: banco, servico: 'grupo-g-server', banco, hora: new Date().toISOString() }, { status: banco ? 200 : 503 });
}
