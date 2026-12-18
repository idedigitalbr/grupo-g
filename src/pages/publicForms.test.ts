import { describe, expect, it, vi } from 'vitest';
import type { Engine } from '@/panels/engine';
import { contactSchema, registerQuote } from './publicForms';

describe('formulários públicos', () => {
  it('contato exige e-mail válido e autorização', () => {
    const data = { name: 'Ana', email: 'ana@exemplo.com', subject: 'Suporte', message: 'Oi', consent: true };
    expect(contactSchema.safeParse(data).success).toBe(true);
    expect(contactSchema.safeParse({ ...data, email: 'errado' }).success).toBe(false);
    expect(contactSchema.safeParse({ ...data, consent: false }).success).toBe(false);
  });

  it('gera um pedido por loja e limpa a seleção', () => {
    const engine = { state: { leads: [], quoteSelection: ['a', 'b', 'c'] }, addAudit: vi.fn() } as unknown as Engine;
    const items = [{ id: 'a', name: 'A', store: 's1' }, { id: 'b', name: 'B', store: 's2' }, { id: 'c', name: 'C', store: 's1' }];
    expect(registerQuote(engine, { name: 'Ana', contact: 'x', message: 'y' }, items)).toBe(2);
    expect(engine.state.quoteRequests).toHaveLength(2);
    expect(engine.state.leads).toHaveLength(2);
    expect((engine.state as unknown as { quoteSelection: string[] }).quoteSelection).toEqual([]);
  });
});
