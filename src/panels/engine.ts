import type { ProfessionalRecord } from '../pages/useDemoData';
import { useDemoStore } from '@/stores/demoStore';
import { demoEngine } from './demoEngine';
import type { AfterSale, CrmContact } from './crmData';

/*
 * Tipos e acesso aos dados de demonstração. As telas alteram `engine.state` e chamam
 * `engine.commit()`, que grava no navegador (Zustand) e redesenha.
 */

export type Role = 'cliente' | 'profissional' | 'lojista' | 'parceiro' | 'colaborador' | 'admin';

export type RoleInfo = {
  label: string;
  sub: string;
  name: string;
  initials: string;
  nav: [label: string, url: string, icon: string, group?: string, count?: string | number][];
};

export type Project = { id: string; name: string; type: string; date: string; status: string; recipients: number; description: string; professional: string; location?: string; budget?: string; professionalIds?: string[] };
export type Opportunity = { id: string; title: string; client: string; location: string; budget: string; date: string; status: string; detail: string; professional?: string; projectId?: string; professionalId?: string; notes?: string };
export type ProjectDraft = Partial<Record<'name' | 'type' | 'location' | 'stage' | 'description' | 'need' | 'budget' | 'deadline' | 'size' | 'references', string>> & { recipients?: string[]; consent?: boolean };

export type ChatMessage = { id: string; text: string; date: string; fromClient: boolean };
export type Conversation = { proName: string; proImg?: string; clientName: string; clientInitials?: string; project: string; time: string; unread: boolean; messages: ChatMessage[] };
export type Benefit = { id: string; name: string; category: string; partner: string; img: string; stars: number; validity: string; rule: string };

export type EventRecord = { id: string; name: string; date: string; time: string; place: string; status: string; attendees: number; capacity: number; checkinOpen?: boolean };
export type PointRecord = { id: string; professional: string; store: string; amount: string; points: number; date: string; status: string };
export type ActiveCoupon = { code: string; name: string; partner: string; rule: string; createdAt: number; expiresAt: number; used?: boolean };
export type Mission = { id: string; star: number; title: string; detail: string; progress: number; target: number; status: string; kind?: string };
export type PortfolioItem = { id: string; title: string; category: string; year?: string; image: string; description?: string; professionalId?: string };

export type Campaign = { id: string; name: string; audience: string; period: string; channels?: string[]; status: string; store: string };
export type StoreCoupon = { id: string; name: string; code: string; rule: string; validity: string; uses: number; status: string; store: string };

export type Governance = { rateioMethod: string; budget?: string; awardCap?: string; annualTripAlternative?: string; legalReview?: string; includeOca?: boolean | null; includeLasso?: boolean | null };

export type EngineState = {
  users: { id: string; name: string; email: string; role: string; status: string }[];
  contents: { id: string; title: string; kind: string; date: string; status: string }[];
  banners: { id: string; image: string; title: string; subtitle: string; placement: string; status: string }[];
  surveys: { name: string; audience: string; questions: number; responses: number; score: number; status: string }[];
  audit: { id: string; date: string; actor: string; action: string; area: string }[];
  corrections?: { id: string; pointId: string; kind: string; reason: string; status: string }[];
  crmSegment?: string;
  crmCampaigns: { name: string; audience: string; channels?: string[]; status: string }[];
  migrationSteps?: boolean[];
  governance?: Governance;
  supportRequests?: { id: string; name: string; subject: string; message: string; status: string }[];
  activeStoreId: string;
  campaigns: Campaign[];
  coupons: StoreCoupon[];
  products: { id: string; name: string; category: string; description: string; status: string; store: string }[];
  storeOverrides?: Record<string, Record<string, string>>;
  redemptions: { code: string; benefit: string; benefitName: string; professional: string; date: string; status: string; audience?: string }[];
  employeeBenefits: (Benefit & { limit: number })[];
  activeEmployeeVoucher?: ActiveCoupon | null;
  events: EventRecord[];
  points: PointRecord[];
  pointRequests: { id: string; professional: string; store: string; amount: string; file: string; status: string }[];
  activeCoupon?: ActiveCoupon | null;
  missions: Mission[];
  portfolioProjects?: PortfolioItem[];
  portfolioFilter?: string;
  pendingDeletePortfolio?: string | null;
  proposals?: { id: string; project: string; client: string; value: string; date?: string; validity?: string; status: string }[];
  pgCrmMode?: Record<string, string>;
  activeTab?: string;
  benefits: Benefit[];
  favorites: string[];
  consents: { shareBriefing: boolean; transactional: boolean; marketing: boolean };
  privacyRequests: { id: string; user: string; kind: string; date: string; status: string }[];
  quoteRequests?: { id: string; store: string; items: string[]; name?: string; contact?: string; detail?: string; stage?: string }[];
  leads: { id: string; stage: string; name: string; detail: string; store: string; value: string; date?: string; notes?: string }[];
  crmContacts?: CrmContact[];
  afterSales?: AfterSale[];
  conversations?: Conversation[];
  selectedConversation?: number;
  messages: { id: string; from: string; to: string; text: string; date: string; mine: boolean }[];
  profileOverrides?: Record<string, Record<string, string>>;
  notifications: { id: string; title: string; detail: string; date: string; read: boolean }[];
  partners: { id: string; name: string; category: string; benefits: number; redemptions: number; status: string }[];
  projects: Project[];
  opportunities: Opportunity[];
  projectStep?: number;
  projectDraft?: ProjectDraft;
};

export type StoreRecord = { id: string; name: string; segment: string; img: string; rep: string; instagram: string; city: string; description: string; status: string; company: string; verified?: boolean };

export type Engine = {
  state: EngineState;
  professionals: (ProfessionalRecord & { stars?: number; points?: number; cau?: string; status?: string })[];
  baseStores: { name: string; points: number }[];
  defaultGovernance: Governance;
  roleInfo: Record<Role, RoleInfo>;
  currentStoreName: () => string;
  storeName: (id: string) => string;
  productName: (id: string) => string;
  stores: StoreRecord[];
  images: Record<string, string>;
  icon: (name: string, className?: string) => string;
  toast: (message: string, type?: 'success' | 'error') => void;
  addAudit: (action: string, area?: string) => void;
  addNotification: (title: string, detail: string) => void;
  validateBenefitCode: (code: string, partner?: string) => { ok: boolean; message: string };
  commit: () => void;
  /** Apaga os dados salvos e recarrega com os exemplos iniciais. */
  reset: () => void;
  sendSurvey: (answers: Record<string, string>) => void;
};

/** Devolve o acesso aos dados e redesenha a cada gravação. */
export function useEngine(ready = true): Engine | null {
  useDemoStore((store) => store.version);
  return ready ? demoEngine : null;
}
