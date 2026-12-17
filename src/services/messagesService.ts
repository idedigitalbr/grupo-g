import { useAppStore } from '../stores/appStore';
import type { MessageAuthor, MessageRecord, MessageThread } from '../types/domain';
import { withLatency } from './mockClient';

export const messagesService = {
  listThreads: (): MessageThread[] => useAppStore.getState().threads,

  listByThread: (threadId: string): MessageRecord[] =>
    useAppStore.getState().messages.filter((item) => item.threadId === threadId),

  async send(threadId: string, author: MessageAuthor, body: string): Promise<MessageRecord> {
    return withLatency(() => {
      const message = useAppStore.getState().sendMessage(threadId, author, body);
      if (!message) throw new Error('Conversa não encontrada ou mensagem vazia.');
      return message;
    });
  },
};
