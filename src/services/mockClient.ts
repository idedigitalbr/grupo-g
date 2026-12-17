/** Simula a futura API: latência, validações e falhas controladas. */
let mockLatencyMs = 120;

export const setMockLatency = (value: number) => {
  mockLatencyMs = Math.max(0, value);
};

export const withLatency = async <T>(operation: () => T): Promise<T> => {
  if (mockLatencyMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, mockLatencyMs));
  }
  return operation();
};

export const assertText = (value: string, label: string) => {
  if (!value || !value.trim()) throw new Error(`${label} é obrigatório.`);
};

export const assertEmail = (email: string) => {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw new Error('E-mail inválido.');
};
