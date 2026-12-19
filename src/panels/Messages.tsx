import { Button } from '@/components/ui/button';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { assetUrl } from '../pages/useLegacyData';
import type { Conversation, Engine } from './engine';
import { Icon, PageHeading, Pill } from './ui';
import { Input } from '@/components/ui/input';

export const messageSchema = z.object({ message: z.string().trim().min(1, 'Escreva uma mensagem.') });

/** Registra a mensagem na conversa escolhida. */
export function sendMessage(engine: Engine, isClient: boolean, text: string) {
  const { state } = engine;
  const list = state.conversations ?? [];
  const conversation = list[Math.min(Math.max(0, state.selectedConversation ?? 0), list.length - 1)];
  const id = `MSG-${Date.now()}`;
  if (conversation) {
    conversation.messages.push({ id, text, date: 'Agora', fromClient: isClient });
    conversation.time = 'Agora';
    conversation.unread = false;
  }
  state.messages.push({ id, from: isClient ? 'Mariana Costa' : 'Marina Cavalcante', to: isClient ? 'Marina Cavalcante' : 'Mariana Costa', text, date: 'Agora', mine: isClient });
  engine.addNotification('Nova mensagem', 'Uma mensagem foi registrada nesta conversa.');
}

export default function Messages({ engine, role }: { engine: Engine; role: 'cliente' | 'profissional' }) {
  const isClient = role === 'cliente';
  const { register, handleSubmit, reset } = useForm({ resolver: zodResolver(messageSchema), defaultValues: { message: '' } });
  const list = engine.state.conversations ?? [];
  const activeIndex = Math.min(Math.max(0, engine.state.selectedConversation ?? 0), list.length - 1);
  const active = list[activeIndex];
  const peerName = (item: Conversation) => (isClient ? item.proName : item.clientName);
  const avatar = (item: Conversation) => isClient && item.proImg
    ? <img className="conversation-avatar" src={assetUrl(item.proImg)} alt={peerName(item)} />
    : <span className="conversation-initials">{isClient ? (item.proName || 'G+').slice(0, 2).toUpperCase() : item.clientInitials || 'G+'}</span>;

  const select = (index: number) => {
    engine.state.selectedConversation = index;
    if (list[index]) list[index].unread = false;
    engine.commit();
  };

  const send = handleSubmit(({ message }) => {
    sendMessage(engine, isClient, message);
    reset();
    engine.commit();
    engine.toast('Mensagem enviada nesta demonstração.');
  });

  return (
    <>
      <PageHeading title="Mensagens" subtitle={isClient ? 'Converse diretamente com os profissionais envolvidos nos seus projetos.' : 'Converse com clientes e acompanhe as solicitações em andamento.'} />
      <div className="panel messages-shell">
        <aside className="conversation-pane">
          <div className="conversation-pane-head"><h2>Conversas</h2></div>
          <div className="conversation-list-items">
            {list.map((item, index) => (
              <Button variant="bare" type="button" key={index} className={`conversation${index === activeIndex ? ' active' : ''}`} onClick={() => select(index)}>
                {avatar(item)}
                <span className="conversation-meta"><strong>{peerName(item)}</strong><small>{item.project}</small></span>
                {item.unread ? <span className="conversation-dot" aria-label="Não lida" /> : <span className="conversation-time">{item.time}</span>}
              </Button>
            ))}
          </div>
        </aside>
        {active && (
          <section className="chat-pane">
            <div className="chat-head">{avatar(active)}<div><strong>{peerName(active)}</strong><small>Conversa vinculada ao projeto · {active.project}</small></div><Pill text="Conversa ativa" kind="success" /></div>
            <div className="chat-messages">
              <div className="chat-date-divider">Hoje · 16 de dezembro</div>
              {active.messages.map((message) => (
                <div key={message.id} className={`chat-bubble${message.fromClient === isClient ? ' mine' : ''}`}><p>{message.text}</p><small>{message.date}</small></div>
              ))}
            </div>
            <div className="chat-compose-wrap">
              <form className="chat-compose" onSubmit={send} noValidate>
                <Input bare {...register('message')} placeholder="Escreva uma mensagem..." aria-label="Mensagem" />
                <Button className="chat-send-btn" type="submit" aria-label="Enviar mensagem"><Icon engine={engine} name="send" /></Button>
              </form>
              <div className="chat-privacy"><Icon engine={engine} name="lock" className="w-3 h-3" /> Conversa privada entre os participantes autorizados.</div>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
