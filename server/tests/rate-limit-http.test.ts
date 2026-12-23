import { beforeEach, describe, expect, it } from 'vitest';
import { LIMIT_PER_MINUTE, rateLimitFor, route } from '@/lib/http';
import { resetRateLimits } from '@/lib/ratelimit';
import { req } from './helpers';

beforeEach(() => resetRateLimits());

describe('limite por visitante sem login', () => {
  it('leitura tem folga para muita gente na mesma rede; escrita segue apertada', () => {
    expect(LIMIT_PER_MINUTE.anonymous).toBeGreaterThanOrEqual(300);
    expect(LIMIT_PER_MINUTE.anonymousWrite).toBeLessThanOrEqual(60);
    expect(rateLimitFor(null, 'GET', '1.2.3.4')).toEqual({ key: 'ip:1.2.3.4', limit: LIMIT_PER_MINUTE.anonymous });
    expect(rateLimitFor(null, 'POST', '1.2.3.4')).toEqual({ key: 'ip-w:1.2.3.4', limit: LIMIT_PER_MINUTE.anonymousWrite });
    expect(rateLimitFor(null, 'DELETE', '1.2.3.4').limit).toBe(LIMIT_PER_MINUTE.anonymousWrite);
  });

  it('GET anônimo passa de 60 e só devolve 429 depois de 300 por minuto no mesmo IP', async () => {
    const handler = route(async () => ({ ok: true }));
    const call = (ip: string) => handler(req('/api/v1/x', { headers: { 'x-forwarded-for': ip } }));
    for (let i = 0; i < LIMIT_PER_MINUTE.anonymous; i++) expect((await call('9.9.9.9')).status).toBe(200);
    const blocked = await call('9.9.9.9');
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).error.code).toBe('limite_excedido');
    expect((await call('8.8.8.8')).status).toBe(200); // outro IP não é afetado
  });

  it('POST anônimo continua limitado a 60 por minuto, sem consumir o balde de leitura', async () => {
    const handler = route(async () => ({ ok: true }));
    const post = () => handler(req('/api/v1/x', { method: 'POST', body: '{}', headers: { 'x-forwarded-for': '7.7.7.7' } }));
    for (let i = 0; i < LIMIT_PER_MINUTE.anonymousWrite; i++) expect((await post()).status).toBe(200);
    expect((await post()).status).toBe(429);
    expect((await handler(req('/api/v1/x', { headers: { 'x-forwarded-for': '7.7.7.7' } }))).status).toBe(200);
  });
});
