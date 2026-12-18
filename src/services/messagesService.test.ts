import { beforeEach, describe, expect, it } from 'vitest';
import { useAppStore } from '../stores/appStore';
import { messagesService } from './messagesService';
import { setMockLatency } from './mockClient';

beforeEach(() => {
  localStorage.clear();
  useAppStore.getState().resetDemoData();
  useAppStore.getState().logout();
  setMockLatency(0);
});

describe('messagesService', () => {
  it('lista conversas e mensagens de uma conversa', () => {
    expect(messagesService.listThreads().map((item) => item.id)).toEqual(['thread-001', 'thread-002']);
    expect(messagesService.listByThread('thread-001').map((item) => item.id)).toEqual(['msg-001', 'msg-002']);
    expect(messagesService.listByThread('thread-999')).toEqual([]);
  });

  it('envia mensagem em conversa existente', async () => {
    const message = await messagesService.send('thread-001', 'loja', 'Bom dia, já respondo o orçamento.');

    expect(message.threadId).toBe('thread-001');
    expect(message.author).toBe('loja');
    expect(messagesService.listByThread('thread-001').at(-1)?.id).toBe(message.id);
  });

  it('recusa conversa inexistente ou mensagem vazia', async () => {
    await expect(messagesService.send('thread-999', 'loja', 'Oi')).rejects.toThrow('Conversa não encontrada');
    await expect(messagesService.send('thread-001', 'loja', '   ')).rejects.toThrow('Conversa não encontrada ou mensagem vazia');
  });
});
