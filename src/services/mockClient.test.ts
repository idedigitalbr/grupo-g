import { afterEach, describe, expect, it } from 'vitest';
import { assertEmail, assertText, setMockLatency, withLatency } from './mockClient';

afterEach(() => setMockLatency(120));

describe('mockClient', () => {
  it('devolve o resultado da operação simulada sem latência', async () => {
    setMockLatency(0);

    await expect(withLatency(() => 'ok')).resolves.toBe('ok');
  });

  it('propaga o erro da operação', async () => {
    setMockLatency(0);

    await expect(withLatency(() => { throw new Error('falhou'); })).rejects.toThrow('falhou');
  });

  it('exige texto preenchido', () => {
    expect(() => assertText('ok', 'Campo')).not.toThrow();
    expect(() => assertText('  ', 'Campo')).toThrow('Campo é obrigatório');
    expect(() => assertText('', 'Campo')).toThrow('Campo é obrigatório');
  });

  it('valida e-mail', () => {
    expect(() => assertEmail('ana@exemplo.com')).not.toThrow();
    expect(() => assertEmail(' ana@exemplo.com ')).not.toThrow();
    expect(() => assertEmail('ana')).toThrow('E-mail inválido');
    expect(() => assertEmail('ana@exemplo')).toThrow('E-mail inválido');
    expect(() => assertEmail('')).toThrow('E-mail inválido');
  });

  it('trata latência negativa como zero', async () => {
    setMockLatency(-50);
    const start = Date.now();

    await expect(withLatency(() => 1)).resolves.toBe(1);
    expect(Date.now() - start).toBeLessThan(1000);
  });
});
