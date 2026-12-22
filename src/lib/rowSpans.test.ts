import { describe, expect, it } from 'vitest';
import { rowSpans } from './rowSpans';

describe('rowSpans', () => {
  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9])('preenche toda a largura com %i itens', (count) => {
    const spans = rowSpans(count);
    expect(spans).toHaveLength(count);
    let used = 0;
    for (const span of spans) {
      used += span;
      if (used === 6) used = 0;
      expect(used).toBeLessThan(6);
    }
    expect(used).toBe(0);
  });

  it('divide 5 itens em 3 + 2 e 7 itens em 3 + 2 + 2', () => {
    expect(rowSpans(5)).toEqual([2, 2, 2, 3, 3]);
    expect(rowSpans(7)).toEqual([2, 2, 2, 3, 3, 3, 3]);
  });
});
