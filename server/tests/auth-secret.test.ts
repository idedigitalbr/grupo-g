import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkSecret } from '@/lib/auth';

afterEach(() => vi.unstubAllEnvs());

describe('chave do login em produção', () => {
  it('recusa chave ausente, curta ou a de exemplo', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(() => checkSecret(undefined)).toThrow(/BETTER_AUTH_SECRET/);
    expect(() => checkSecret('curta')).toThrow(/BETTER_AUTH_SECRET/);
    expect(() => checkSecret('troque-esta-chave-local-por-uma-aleatoria-com-32-caracteres')).toThrow(/BETTER_AUTH_SECRET/);
  });
  it('aceita uma chave longa e aleatória, e não incomoda no desenvolvimento', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(checkSecret('k3J9vQ2mZp8XwL5nR7tY1uB6cD4fG0hA')).toBe('k3J9vQ2mZp8XwL5nR7tY1uB6cD4fG0hA');
    vi.stubEnv('NODE_ENV', 'development');
    expect(checkSecret('curta')).toBe('curta');
  });
});
