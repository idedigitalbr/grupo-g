import { describe, expect, it } from 'vitest';
import { GET } from '@/app/api/saude/route';

describe('/api/saude', () => {
  it('responde ok', async () => {
    const res = GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
  });
});
