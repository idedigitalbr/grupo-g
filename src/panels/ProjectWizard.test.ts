import { describe, expect, it, vi } from 'vitest';
import { submitProject } from './ProjectWizard';
import type { Engine } from './engine';

function fakeEngine() {
  return {
    state: { projects: [], opportunities: [], notifications: [], partners: [], projectStep: 3, projectDraft: {} },
    professionals: [{ id: 'p1', name: 'Marina' }],
    addAudit: vi.fn(),
    addNotification: vi.fn(),
  } as unknown as Engine;
}

describe('submitProject', () => {
  it('cria o projeto, uma oportunidade por profissional e limpa o rascunho', () => {
    const engine = fakeEngine();
    submitProject(engine, { name: 'Sala nova', recipients: ['p1', 'x'] }, 1_700_000_001_234);
    expect(engine.state.projects[0]).toMatchObject({ id: 'PRJ-1234', name: 'Sala nova', recipients: 2 });
    expect(engine.state.opportunities.map((item) => item.professional)).toEqual(['Profissional', 'Marina']);
    expect(engine.state.projectStep).toBe(1);
    expect(engine.state.projectDraft).toEqual({});
  });
});
