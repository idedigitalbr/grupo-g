import type { AppData, DemoAccount } from '../../types/domain';

/**
 * Contas fictícias para validação das interfaces por perfil.
 * Não representam autenticação real nem pessoas reais.
 */
export const DEMO_ACCOUNTS: DemoAccount[] = [
  { id: 'user-admin', name: 'Administração G+', email: 'admin@gplus.demo', role: 'admin', label: 'Administrador' },
  { id: 'user-loja', name: 'Lojista Aurora', email: 'lojista@gplus.demo', role: 'lojista', label: 'Lojista' },
  { id: 'user-prof', name: 'Marina Cavalcante', email: 'profissional@gplus.demo', role: 'profissional', label: 'Profissional' },
  { id: 'user-cliente', name: 'Cliente Demonstração', email: 'cliente@gplus.demo', role: 'cliente', label: 'Cliente' },
  { id: 'user-parceiro', name: 'Parceiro Jardim', email: 'parceiro@gplus.demo', role: 'parceiro', label: 'Parceiro' },
];

/** Dados iniciais fictícios. Reiniciados pela opção "restaurar demonstração". */
export function createDemoData(): AppData {
  return {
    session: null,
    stores: [
      { id: 'store-aurora', name: 'Ateliê Aurora', segment: 'Decoração e design', ownerName: 'Equipe Aurora', status: 'ativo' },
      { id: 'store-nativa', name: 'Casa Nativa Arquitetura', segment: 'Arquitetura', ownerName: 'Equipe Nativa', status: 'ativo' },
      { id: 'store-horizonte', name: 'Marcenaria Horizonte', segment: 'Mobiliário autoral', ownerName: 'Equipe Horizonte', status: 'pendente' },
      { id: 'store-jardim', name: 'Café Jardim', segment: 'Parceiro de benefícios', ownerName: 'Equipe Jardim', status: 'ativo' },
    ],
    professionals: [
      { id: 'prof-marina', name: 'Marina Cavalcante', specialty: 'Arquitetura de interiores', status: 'ativo' },
      { id: 'prof-caio', name: 'Caio Nascimento', specialty: 'Paisagismo e iluminação', status: 'ativo' },
      { id: 'prof-aline', name: 'Aline Souza', specialty: 'Design de produto', status: 'pendente' },
    ],
    products: [
      { id: 'prod-luminaria', storeId: 'store-aurora', name: 'Luminária Aurora', price: 890, status: 'ativo', updatedAt: '2026-12-10T14:00:00.000Z' },
      { id: 'prod-mesa', storeId: 'store-horizonte', name: 'Mesa Horizonte', price: 2450, status: 'moderacao', updatedAt: '2026-12-11T10:30:00.000Z' },
      { id: 'prod-poltrona', storeId: 'store-aurora', name: 'Poltrona Nativa', price: 1320, status: 'ativo', updatedAt: '2026-12-12T09:15:00.000Z' },
    ],
    requests: [
      {
        id: 'req-001', code: 'G+-1001', storeId: 'store-aurora', professionalId: 'prof-marina',
        customerName: 'Cliente Demonstração', customerEmail: 'cliente@gplus.demo',
        message: 'Procuro um projeto de sala integrada com mobiliário autoral.',
        status: 'em_analise', source: 'marketplace',
        createdAt: '2026-12-14T13:00:00.000Z', updatedAt: '2026-12-15T09:00:00.000Z',
      },
      {
        id: 'req-002', code: 'G+-1002', storeId: 'store-nativa', professionalId: null,
        customerName: 'Sofia Rocha', customerEmail: 'sofia.exemplo@gplus.demo',
        message: 'Gostaria de um orçamento para paisagismo de varanda.',
        status: 'nova', source: 'perfil',
        createdAt: '2026-12-16T17:20:00.000Z', updatedAt: '2026-12-16T17:20:00.000Z',
      },
    ],
    proposals: [
      {
        id: 'prop-001', requestId: 'req-001', professionalId: 'prof-marina',
        title: 'Projeto de sala integrada', value: 4800, status: 'enviada',
        createdAt: '2026-12-15T09:00:00.000Z', updatedAt: '2026-12-15T09:00:00.000Z',
      },
    ],
    threads: [
      { id: 'thread-001', subject: 'Solicitação G+-1001', requestId: 'req-001', participantIds: ['user-loja', 'user-prof', 'user-cliente'], updatedAt: '2026-12-15T09:00:00.000Z' },
      { id: 'thread-002', subject: 'Solicitação G+-1002', requestId: 'req-002', participantIds: ['user-loja', 'user-cliente'], updatedAt: '2026-12-16T17:20:00.000Z' },
    ],
    messages: [
      { id: 'msg-001', threadId: 'thread-001', author: 'cliente', body: 'Procuro um projeto de sala integrada com mobiliário autoral.', createdAt: '2026-12-14T13:00:00.000Z', read: true },
      { id: 'msg-002', threadId: 'thread-001', author: 'profissional', body: 'Proposta enviada com escopo inicial e valor estimado.', createdAt: '2026-12-15T09:00:00.000Z', read: true },
      { id: 'msg-003', threadId: 'thread-002', author: 'cliente', body: 'Gostaria de um orçamento para paisagismo de varanda.', createdAt: '2026-12-16T17:20:00.000Z', read: false },
    ],
    leads: [
      { id: 'lead-001', requestId: 'req-001', stage: 'negociacao', value: 4800, ownerId: 'user-loja', updatedAt: '2026-12-15T09:00:00.000Z' },
      { id: 'lead-002', requestId: 'req-002', stage: 'novo', value: 0, ownerId: 'user-loja', updatedAt: '2026-12-16T17:20:00.000Z' },
    ],
    notifications: [
      { id: 'notif-001', title: 'Nova solicitação recebida', detail: 'Sofia Rocha enviou uma solicitação para Casa Nativa Arquitetura.', kind: 'info', read: false, createdAt: '2026-12-16T17:20:00.000Z' },
      { id: 'notif-002', title: 'Proposta enviada', detail: 'Marina Cavalcante enviou uma proposta para G+-1001.', kind: 'sucesso', read: true, createdAt: '2026-12-15T09:00:00.000Z' },
    ],
  };
}
