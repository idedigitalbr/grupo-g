import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Engine } from './engine';
import { sendMessage } from './Messages';
import ProfileForm, { profileSchema } from './ProfileForm';
import { moveOpportunity } from './shared';
import { statusKind } from './ui';

const engineWith = (state: Record<string, unknown>) => ({ state, addAudit: vi.fn(), addNotification: vi.fn(), commit: vi.fn(), toast: vi.fn() }) as unknown as Engine;

describe('painéis', () => {
  it('classifica as situações das etiquetas', () => {
    expect(statusKind('Aprovado')).toBe('success');
    expect(statusKind('Recusada')).toBe('danger');
    expect(statusKind('Qualquer outra')).toBe('neutral');
  });

  it('mover a oportunidade atualiza o projeto do cliente', () => {
    const engine = engineWith({ opportunities: [{ id: 'OP-1', status: 'Nova', projectId: 'PRJ-1' }], projects: [{ id: 'PRJ-1', status: 'Aguardando propostas' }] });
    moveOpportunity(engine, 'OP-1', 'Em conversa');
    expect(engine.state.projects[0].status).toBe('Em andamento');
    expect(engine.addAudit).toHaveBeenCalled();
  });

  it('registra a mensagem na conversa escolhida', () => {
    const engine = engineWith({ conversations: [{ messages: [], unread: true }, { messages: [], unread: true }], selectedConversation: 1, messages: [] });
    sendMessage(engine, true, 'Olá');
    expect(engine.state.conversations?.[1].messages[0]).toMatchObject({ text: 'Olá', fromClient: true });
    expect(engine.state.conversations?.[0].messages).toHaveLength(0);
  });

  it('valida campos obrigatórios e e-mail', () => {
    const schema = profileSchema([{ name: 'name', label: 'Nome', required: true }, { name: 'email', label: 'E-mail', type: 'email' }]);
    expect(schema.safeParse({ name: '', email: '' }).success).toBe(false);
    expect(schema.safeParse({ name: 'Ana', email: 'errado' }).success).toBe(false);
    expect(schema.safeParse({ name: 'Ana', email: '' }).success).toBe(true);
  });

  it('salva o formulário de perfil só quando está válido', async () => {
    const engine = engineWith({});
    render(<ProfileForm engine={engine} type="teste" submitLabel="Salvar" fields={[{ name: 'name', label: 'Nome', required: true }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Preencha nome.');
    expect(engine.commit).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Nome *'), { target: { value: 'Ana' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(engine.state.profileOverrides?.teste).toEqual({ name: 'Ana' }));
  });
});
