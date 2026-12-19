import { describe, expect, it, vi } from 'vitest';
import { projectSchema, submitProject } from './ProjectWizard';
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

describe('projectSchema', () => {
  const valid = { name: 'Sala', type: 'Reforma', location: 'Belém · PA', stage: 'Ideia inicial', description: '', need: 'Consultoria', budget: 'Ainda não definida', deadline: '', size: '', references: '', recipients: ['p1'], consent: true };

  it('aceita um briefing completo', () => {
    expect(projectSchema.safeParse(valid).success).toBe(true);
  });

  it('exige nome, ao menos um profissional e a autorização', () => {
    const result = projectSchema.safeParse({ ...valid, name: '  ', recipients: [], consent: false });
    expect(result.success).toBe(false);
    const fields = result.success ? [] : result.error.issues.map((issue) => issue.path[0]);
    expect(fields).toEqual(expect.arrayContaining(['name', 'recipients', 'consent']));
  });
});