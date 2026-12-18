import { useEffect, useReducer } from 'react';
import { useLegacyData, type LegacyProfessional } from '../pages/useLegacyData';

/*
 * Acesso tipado ao estado do protótipo para as telas internas em React.
 * Enquanto a migração não termina, o motor legado continua dono do estado:
 * as telas alteram `engine.state` e chamam `engine.commit()` para salvar e redesenhar.
 */

export type Role = 'cliente' | 'profissional' | 'lojista' | 'parceiro' | 'colaborador' | 'admin';

export type RoleInfo = {
  label: string;
  sub: string;
  name: string;
  initials: string;
  nav: [label: string, url: string, icon: string, group?: string, count?: string | number][];
};

export type Project = { id: string; name: string; type: string; date: string; status: string; recipients: number; description: string; professional: string };
export type Opportunity = { id: string; title: string; client: string; location: string; budget: string; date: string; status: string; detail: string; professional?: string; projectId?: string; professionalId?: string };
export type ProjectDraft = Partial<Record<'name' | 'type' | 'location' | 'stage' | 'description' | 'need' | 'budget' | 'deadline' | 'size' | 'references', string>> & { recipients?: string[]; consent?: string };

export type ChatMessage = { id: string; text: string; date: string; fromClient: boolean };
export type Conversation = { proName: string; proImg?: string; clientName: string; clientInitials?: string; project: string; time: string; unread: boolean; messages: ChatMessage[] };
export type Benefit = { id: string; name: string; category: string; partner: string; img: string; stars: number; validity: string; rule: string };

export type EngineState = {
  activeTab?: string;
  benefits: Benefit[];
  favorites: string[];
  consents: { shareBriefing: boolean; transactional: boolean; marketing: boolean };
  privacyRequests: { id: string; user: string; kind: string; date: string; status: string }[];
  quoteRequests?: { id: string; store: string; items: string[] }[];
  leads: { id: string; stage: string }[];
  conversations?: Conversation[];
  selectedConversation?: number;
  messages: { id: string; from: string; to: string; text: string; date: string; mine: boolean }[];
  profileOverrides?: Record<string, Record<string, string>>;
  notifications: { id: string; title: string; detail: string; date: string; read: boolean }[];
  partners: { name: string; redemptions: number }[];
  projects: Project[];
  opportunities: Opportunity[];
  projectStep?: number;
  projectDraft?: ProjectDraft;
};

export type Engine = {
  state: EngineState;
  professionals: (LegacyProfessional & { stars?: number })[];
  roleInfo: Record<Role, RoleInfo>;
  currentStoreName: () => string;
  storeName: (id: string) => string;
  productName: (id: string) => string;
  stores: { id: string; name: string; segment: string; img: string }[];
  images: Record<string, string>;
  icon: (name: string, className?: string) => string;
  toast: (message: string, type?: 'success' | 'error') => void;
  addAudit: (action: string, area?: string) => void;
  addNotification: (title: string, detail: string) => void;
  validateBenefitCode: (code: string, partner?: string) => { ok: boolean; message: string };
  commit: () => void;
};

/** Devolve o motor quando os scripts legados terminam de carregar e redesenha a cada mudança. */
export function useEngine(ready: boolean): Engine | null {
  useLegacyData(ready);
  const [, refresh] = useReducer((value: number) => value + 1, 0);
  useEffect(() => {
    if (ready) refresh();
  }, [ready]);
  return ready ? window.gplusLegacyBridge?.engine ?? null : null;
}
