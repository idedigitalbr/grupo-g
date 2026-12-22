import { afterAll, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { GET } from '@/app/api/saude/route';

afterAll(async () => { await db.$disconnect(); });

describe('banco de teste', () => {
  it('está migrado e aceita escrita e leitura', async () => {
    await db.record.create({ data: { collection: 'teste', key: 'T-1', data: { ok: true } } });
    const found = await db.record.findUnique({ where: { collection_key: { collection: 'teste', key: 'T-1' } } });
    expect(found?.data).toEqual({ ok: true });
    await db.record.deleteMany({ where: { collection: 'teste' } });
  });

  it('/api/saude confirma o banco', async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect((await res.json()).banco).toBe(true);
  });
});
