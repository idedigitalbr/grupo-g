import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { seedDemo } from '@/lib/seed';
import { createApiKey } from '@/lib/apikeys';
import { resetRateLimits } from '@/lib/ratelimit';
import { POST as send } from '@/app/api/v1/files/route';
import { GET as fetchFile } from '@/app/api/v1/files/[id]/route';
import { MAX_UPLOAD_BYTES, sniffImage } from '@/lib/uploads';
import { actorByEmail, req } from './helpers';

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 73, 72, 68, 82]);
const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70]);
const WEBP = Uint8Array.from([0x52, 0x49, 0x46, 0x46, 1, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50]);

let key = '';
beforeAll(async () => {
  await seedDemo();
  key = (await createApiKey({ userId: (await actorByEmail('lojista@gplus.local')).id, name: 'upload' })).key;
});
beforeEach(() => resetRateLimits());
afterAll(async () => { await db.$disconnect(); });

const upload = (body: Uint8Array | string, k: string | null = key, type = 'image/png') =>
  send(req('/api/v1/files', { method: 'POST', key: k ?? undefined, body: body as BodyInit, headers: { 'content-type': type } }));

describe('envio de imagens', () => {
  it('reconhece PNG, JPG e WebP pelos bytes e recusa o resto', () => {
    expect(sniffImage(PNG)).toBe('image/png');
    expect(sniffImage(JPEG)).toBe('image/jpeg');
    expect(sniffImage(WEBP)).toBe('image/webp');
    expect(sniffImage(new TextEncoder().encode('<svg onload=alert(1)>'))).toBeNull();
    expect(sniffImage(new TextEncoder().encode('<html>'))).toBeNull();
  });

  it('quem está logado envia e qualquer pessoa lê a imagem, com cache longo e sem execução', async () => {
    const res = await upload(PNG);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.url).toMatch(/\/api\/v1\/files\/[a-f0-9]{32}$/);
    expect(body.mime).toBe('image/png');

    const got = await fetchFile(req(`/api/v1/files/${body.id}`), { params: Promise.resolve({ id: body.id }) });
    expect(got.status).toBe(200);
    expect(got.headers.get('content-type')).toBe('image/png');
    expect(got.headers.get('cache-control')).toContain('immutable');
    expect(got.headers.get('x-content-type-options')).toBe('nosniff');
    expect(new Uint8Array(await got.arrayBuffer())).toEqual(PNG);
  });

  it('visitante sem login não envia', async () => {
    expect((await upload(PNG, null)).status).toBe(401);
  });

  it('recusa arquivo que não é imagem mesmo dizendo que é (SVG, HTML)', async () => {
    const svg = await upload('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', key, 'image/png');
    expect(svg.status).toBe(415);
    expect((await svg.json()).error.code).toBe('imagem_invalida');
  });

  it('recusa imagem grande demais e corpo vazio', async () => {
    const big = new Uint8Array(MAX_UPLOAD_BYTES + 10);
    big.set(PNG);
    expect((await upload(big)).status).toBe(413);
    expect((await upload(new Uint8Array(0))).status).toBe(400);
  });

  it('id inválido ou inexistente devolve 404', async () => {
    for (const id of ['../../etc/passwd', 'x', 'a'.repeat(32)]) {
      const res = await fetchFile(req(`/api/v1/files/${id}`), { params: Promise.resolve({ id }) });
      expect(res.status).toBe(404);
    }
  });
});
