import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { DEMO_ACCOUNTS, createDemoData } from '../data/seeds/demoSeed';
import { safeLocalStorage } from '../lib/safeStorage';
import type {
  AppData, CrmLead, DashboardMetrics, DemoAccount, InterestInput, LeadStage, MessageAuthor,
  MessageRecord, MessageThread, NotificationRecord, ProductInput, ProductRecord, ProposalInput,
  ProposalRecord, RequestStatus, Role, ServiceRequest, SessionUser, SnapshotResult,
} from '../types/domain';

export const SHARED_STORAGE_KEY = 'gplus-shared-state-v1';
export const SHARED_DATA_VERSION = 1;

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  nova: 'Nova',
  em_analise: 'Em análise',
  proposta_enviada: 'Proposta enviada',
  aprovada: 'Aprovada',
  recusada: 'Recusada',
  concluida: 'Concluída',
};

const LEAD_STAGE_BY_REQUEST: Record<RequestStatus, LeadStage> = {
  nova: 'novo',
  em_analise: 'contato',
  proposta_enviada: 'negociacao',
  aprovada: 'ganho',
  recusada: 'perdido',
  concluida: 'ganho',
};

let idCounter = 0;
const nowIso = () => new Date().toISOString();
const createId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${(++idCounter).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

const nextRequestCode = (requests: ServiceRequest[]) => {
  const max = requests.reduce((acc, item) => {
    const value = Number.parseInt(item.code.split('-')[1] ?? '1000', 10);
    return Number.isFinite(value) ? Math.max(acc, value) : acc;
  }, 1000);
  return `G+-${max + 1}`;
};

const isAppData = (value: unknown): value is AppData => {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<AppData>;
  return ['stores', 'professionals', 'products', 'requests', 'proposals', 'threads', 'messages', 'leads', 'notifications']
    .every((key) => Array.isArray(data[key as keyof AppData]));
};

const pickData = (state: AppData): AppData => ({
  session: state.session,
  stores: state.stores,
  professionals: state.professionals,
  products: state.products,
  requests: state.requests,
  proposals: state.proposals,
  threads: state.threads,
  messages: state.messages,
  leads: state.leads,
  notifications: state.notifications,
});

export interface AppActions {
  login: (account: DemoAccount) => SessionUser;
  loginByEmail: (email: string) => SessionUser | null;
  logout: () => void;
  switchRole: (role: Role) => void;
  createRequest: (input: InterestInput) => ServiceRequest;
  updateRequestStatus: (requestId: string, status: RequestStatus) => ServiceRequest | null;
  createProposal: (input: ProposalInput) => ProposalRecord;
  respondProposal: (proposalId: string, accepted: boolean) => ProposalRecord | null;
  createProduct: (input: ProductInput) => ProductRecord;
  updateProduct: (productId: string, patch: Partial<Pick<ProductRecord, 'name' | 'price' | 'status'>>) => void;
  moderateProduct: (productId: string, approved: boolean) => void;
  sendMessage: (threadId: string, author: MessageAuthor, body: string) => MessageRecord | null;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
  exportSnapshot: () => string;
  importSnapshot: (json: string) => SnapshotResult;
}

export type AppState = AppData & AppActions;

const buildSystemMessage = (threadId: string, body: string, timestamp: string): MessageRecord => ({
  id: createId('msg'),
  threadId,
  author: 'sistema',
  body,
  createdAt: timestamp,
  read: true,
});

const buildNotification = (
  title: string,
  detail: string,
  kind: NotificationRecord['kind'],
  timestamp: string,
): NotificationRecord => ({ id: createId('notif'), title, detail, kind, read: false, createdAt: timestamp });

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...createDemoData(),

      login: (account) => {
        const session: SessionUser = {
          id: account.id,
          name: account.name,
          email: account.email,
          role: account.role,
        };
        set({ session });
        return session;
      },

      loginByEmail: (email) => {
        const account = DEMO_ACCOUNTS.find((item) => item.email.toLowerCase() === email.trim().toLowerCase());
        return account ? get().login(account) : null;
      },

      logout: () => set({ session: null }),

      switchRole: (role) => {
        const { session } = get();
        if (!session) return;
        set({ session: { ...session, role } });
      },

      createRequest: (input) => {
        const timestamp = nowIso();
        const store = get().stores.find((item) => item.id === input.storeId);
        if (!store) throw new Error('Loja não encontrada para a solicitação.');
        const request: ServiceRequest = {
          id: createId('req'),
          code: nextRequestCode(get().requests),
          storeId: store.id,
          professionalId: input.professionalId ?? null,
          customerName: input.customerName.trim(),
          customerEmail: input.customerEmail.trim().toLowerCase(),
          message: input.message.trim(),
          status: 'nova',
          source: input.source ?? 'marketplace',
          createdAt: timestamp,
          updatedAt: timestamp,
        };
        const thread: MessageThread = {
          id: createId('thread'),
          subject: `Solicitação ${request.code}`,
          requestId: request.id,
          participantIds: [store.id, request.professionalId ?? 'user-loja', 'user-cliente'],
          updatedAt: timestamp,
        };
        const lead: CrmLead = {
          id: createId('lead'),
          requestId: request.id,
          stage: 'novo',
          value: 0,
          ownerId: get().session?.id ?? 'user-loja',
          updatedAt: timestamp,
        };
        const notification = buildNotification(
          'Nova solicitação recebida',
          `${request.customerName} enviou uma solicitação para ${store.name}.`,
          'info',
          timestamp,
        );
        const message: MessageRecord = {
          id: createId('msg'),
          threadId: thread.id,
          author: 'cliente',
          body: request.message,
          createdAt: timestamp,
          read: false,
        };
        set((state) => ({
          requests: [request, ...state.requests],
          threads: [thread, ...state.threads],
          messages: [...state.messages, message],
          leads: [lead, ...state.leads],
          notifications: [notification, ...state.notifications],
        }));
        return request;
      },

      updateRequestStatus: (requestId, status) => {
        const current = get().requests.find((item) => item.id === requestId);
        if (!current) return null;
        const timestamp = nowIso();
        const updated: ServiceRequest = { ...current, status, updatedAt: timestamp };
        const stage = LEAD_STAGE_BY_REQUEST[status];
        const thread = get().threads.find((item) => item.requestId === requestId);
        const notification = buildNotification(
          'Status da solicitação atualizado',
          `${current.code}: ${REQUEST_STATUS_LABELS[status]}.`,
          status === 'recusada' ? 'alerta' : 'sucesso',
          timestamp,
        );
        set((state) => ({
          requests: state.requests.map((item) => (item.id === requestId ? updated : item)),
          leads: state.leads.map((lead) =>
            lead.requestId === requestId ? { ...lead, stage, updatedAt: timestamp } : lead,
          ),
          threads: state.threads.map((item) =>
            item.requestId === requestId ? { ...item, updatedAt: timestamp } : item,
          ),
          messages: thread
            ? [...state.messages, buildSystemMessage(thread.id, `Status atualizado para ${REQUEST_STATUS_LABELS[status]}.`, timestamp)]
            : state.messages,
          notifications: [notification, ...state.notifications],
        }));
        return updated;
      },

      createProposal: (input) => {
        const request = get().requests.find((item) => item.id === input.requestId);
        if (!request) throw new Error('Solicitação não encontrada para a proposta.');
        const timestamp = nowIso();
        const proposal: ProposalRecord = {
          id: createId('prop'),
          requestId: request.id,
          professionalId: input.professionalId,
          title: input.title.trim(),
          value: input.value,
          status: 'enviada',
          createdAt: timestamp,
          updatedAt: timestamp,
        };
        const thread = get().threads.find((item) => item.requestId === request.id);
        const notification = buildNotification(
          'Proposta enviada',
          `${proposal.title}: ${proposal.value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}.`,
          'sucesso',
          timestamp,
        );
        set((state) => ({
          proposals: [proposal, ...state.proposals],
          requests: state.requests.map((item) =>
            item.id === request.id ? { ...item, status: 'proposta_enviada', updatedAt: timestamp } : item,
          ),
          leads: state.leads.map((lead) =>
            lead.requestId === request.id ? { ...lead, stage: 'negociacao', value: proposal.value, updatedAt: timestamp } : lead,
          ),
          messages: thread
            ? [...state.messages, buildSystemMessage(thread.id, `Proposta enviada: ${proposal.title}.`, timestamp)]
            : state.messages,
          notifications: [notification, ...state.notifications],
        }));
        return proposal;
      },

      respondProposal: (proposalId, accepted) => {
        const proposal = get().proposals.find((item) => item.id === proposalId);
        if (!proposal) return null;
        const timestamp = nowIso();
        const updated: ProposalRecord = { ...proposal, status: accepted ? 'aceita' : 'recusada', updatedAt: timestamp };
        const request = get().requests.find((item) => item.id === proposal.requestId);
        const thread = get().threads.find((item) => item.requestId === proposal.requestId);
        const notification = buildNotification(
          accepted ? 'Proposta aceita' : 'Proposta recusada',
          request ? `${request.code}: ${proposal.title}.` : proposal.title,
          accepted ? 'sucesso' : 'alerta',
          timestamp,
        );
        set((state) => ({
          proposals: state.proposals.map((item) => (item.id === proposalId ? updated : item)),
          requests: state.requests.map((item) =>
            item.id === proposal.requestId
              ? { ...item, status: accepted ? 'aprovada' : 'recusada', updatedAt: timestamp }
              : item,
          ),
          leads: state.leads.map((lead) =>
            lead.requestId === proposal.requestId
              ? { ...lead, stage: accepted ? 'ganho' : 'perdido', updatedAt: timestamp }
              : lead,
          ),
          messages: thread
            ? [...state.messages, buildSystemMessage(thread.id, accepted ? 'Proposta aceita pelo cliente.' : 'Proposta recusada pelo cliente.', timestamp)]
            : state.messages,
          notifications: [notification, ...state.notifications],
        }));
        return updated;
      },

      createProduct: (input) => {
        const timestamp = nowIso();
        const product: ProductRecord = {
          id: createId('prod'),
          storeId: input.storeId,
          name: input.name.trim(),
          price: input.price,
          status: 'ativo',
          updatedAt: timestamp,
        };
        set((state) => ({
          products: [product, ...state.products],
          notifications: [
            buildNotification('Produto publicado', `${product.name} já aparece na vitrine.`, 'sucesso', timestamp),
            ...state.notifications,
          ],
        }));
        return product;
      },

      updateProduct: (productId, patch) =>
        set((state) => ({
          products: state.products.map((item) =>
            item.id === productId ? { ...item, ...patch, updatedAt: nowIso() } : item,
          ),
        })),

      moderateProduct: (productId, approved) =>
        set((state) => ({
          products: state.products.map((item) =>
            item.id === productId
              ? { ...item, status: approved ? 'ativo' : 'arquivado', updatedAt: nowIso() }
              : item,
          ),
        })),

      sendMessage: (threadId, author, body) => {
        const thread = get().threads.find((item) => item.id === threadId);
        if (!thread || !body.trim()) return null;
        const timestamp = nowIso();
        const message: MessageRecord = {
          id: createId('msg'),
          threadId,
          author,
          body: body.trim(),
          createdAt: timestamp,
          read: false,
        };
        set((state) => ({
          messages: [...state.messages, message],
          threads: state.threads.map((item) => (item.id === threadId ? { ...item, updatedAt: timestamp } : item)),
        }));
        return message;
      },

      markNotificationRead: (id) =>
        set((state) => ({
          notifications: state.notifications.map((item) => (item.id === id ? { ...item, read: true } : item)),
        })),

      markAllNotificationsRead: () =>
        set((state) => ({ notifications: state.notifications.map((item) => ({ ...item, read: true })) })),

      resetDemoData: () => set(createDemoData()),

      exportSnapshot: () => {
        const data = pickData(get());
        return JSON.stringify({ app: 'grupo-g-plus', version: SHARED_DATA_VERSION, exportedAt: nowIso(), data }, null, 2);
      },

      importSnapshot: (json) => {
        try {
          const parsed = JSON.parse(json) as { app?: string; version?: number; data?: unknown };
          if (parsed.app !== 'grupo-g-plus' || !isAppData(parsed.data)) {
            return { ok: false, error: 'Arquivo não é um snapshot válido do Grupo G+.' };
          }
          set({ ...parsed.data });
          return { ok: true };
        } catch {
          return { ok: false, error: 'JSON inválido.' };
        }
      },
    }),
    {
      name: SHARED_STORAGE_KEY,
      version: SHARED_DATA_VERSION,
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (state): AppData => pickData(state),
      migrate: (persisted) => (isAppData(persisted) ? persisted : createDemoData()),
      merge: (persisted, current) => ({
        ...current,
        ...(isAppData(persisted) ? persisted : createDemoData()),
      }),
      onRehydrateStorage: () => (_state, error) => {
        if (error) console.warn('[G+] Falha ao restaurar os dados locais; usando a demonstração.', error);
      },
    },
  ),
);

/** Métricas derivadas dos registros: os dashboards não usam números fixos. */
export const selectDashboardMetrics = (state: AppState): DashboardMetrics => {
  const openRequests = state.requests.filter((item) => !['aprovada', 'recusada', 'concluida'].includes(item.status));
  const sentProposals = state.proposals.filter((item) => item.status !== 'rascunho');
  const converted = state.leads.filter((item) => item.stage === 'ganho');
  const pipeline = state.leads
    .filter((item) => item.stage !== 'perdido')
    .reduce((total, item) => total + item.value, 0);
  const finished = state.leads.filter((item) => ['ganho', 'perdido'].includes(item.stage)).length;
  return {
    stores: state.stores.length,
    activeProducts: state.products.filter((item) => item.status === 'ativo').length,
    openRequests: openRequests.length,
    proposalsSent: sentProposals.length,
    convertedLeads: converted.length,
    pipelineValue: pipeline,
    conversionRate: finished === 0 ? 0 : Math.round((converted.length / finished) * 100),
  };
};
