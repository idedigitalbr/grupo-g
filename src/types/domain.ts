export type Role = 'visitante' | 'cliente' | 'profissional' | 'lojista' | 'parceiro' | 'admin';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface DemoAccount extends SessionUser {
  label: string;
}

export type RecordStatus = 'ativo' | 'pendente' | 'suspenso';

export interface StoreRecord {
  id: string;
  name: string;
  segment: string;
  ownerName: string;
  status: RecordStatus;
}

export interface ProfessionalRecord {
  id: string;
  name: string;
  specialty: string;
  status: RecordStatus;
}

export type ProductStatus = 'rascunho' | 'ativo' | 'moderacao' | 'arquivado';

export interface ProductRecord {
  id: string;
  storeId: string;
  name: string;
  price: number;
  status: ProductStatus;
  updatedAt: string;
}

export type RequestStatus = 'nova' | 'em_analise' | 'proposta_enviada' | 'aprovada' | 'recusada' | 'concluida';

export type RequestSource = 'marketplace' | 'perfil' | 'admin';

export interface ServiceRequest {
  id: string;
  code: string;
  storeId: string;
  professionalId: string | null;
  customerName: string;
  customerEmail: string;
  message: string;
  status: RequestStatus;
  source: RequestSource;
  createdAt: string;
  updatedAt: string;
}

export type ProposalStatus = 'rascunho' | 'enviada' | 'aceita' | 'recusada';

export interface ProposalRecord {
  id: string;
  requestId: string;
  professionalId: string;
  title: string;
  value: number;
  status: ProposalStatus;
  createdAt: string;
  updatedAt: string;
}

export type LeadStage = 'novo' | 'contato' | 'negociacao' | 'ganho' | 'perdido';

export interface CrmLead {
  id: string;
  requestId: string;
  stage: LeadStage;
  value: number;
  ownerId: string;
  updatedAt: string;
}

export interface MessageThread {
  id: string;
  subject: string;
  requestId: string | null;
  participantIds: string[];
  updatedAt: string;
}

export type MessageAuthor = 'cliente' | 'loja' | 'profissional' | 'sistema';

export interface MessageRecord {
  id: string;
  threadId: string;
  author: MessageAuthor;
  body: string;
  createdAt: string;
  read: boolean;
}

export type NotificationKind = 'info' | 'sucesso' | 'alerta';

export interface NotificationRecord {
  id: string;
  title: string;
  detail: string;
  kind: NotificationKind;
  read: boolean;
  createdAt: string;
}

export interface AppData {
  session: SessionUser | null;
  stores: StoreRecord[];
  professionals: ProfessionalRecord[];
  products: ProductRecord[];
  requests: ServiceRequest[];
  proposals: ProposalRecord[];
  threads: MessageThread[];
  messages: MessageRecord[];
  leads: CrmLead[];
  notifications: NotificationRecord[];
}

export interface InterestInput {
  storeId: string;
  customerName: string;
  customerEmail: string;
  message: string;
  professionalId?: string | null;
  source?: RequestSource;
}

export interface ProposalInput {
  requestId: string;
  professionalId: string;
  title: string;
  value: number;
}

export interface ProductInput {
  storeId: string;
  name: string;
  price: number;
}

export interface DashboardMetrics {
  stores: number;
  activeProducts: number;
  openRequests: number;
  proposalsSent: number;
  convertedLeads: number;
  pipelineValue: number;
  conversionRate: number;
}

export interface SnapshotResult {
  ok: boolean;
  error?: string;
}
