/* eslint-disable @typescript-eslint/no-explicit-any -- registros de demonstração, sem esquema fixo até o backend existir */
import { create } from 'zustand';
import initialState from '@/data/demo/initialState.json';
import { safeLocalStorage } from '@/lib/safeStorage';
import { seedContacts } from '@/panels/crmData';

/*
 * Dados de demonstração dos painéis e das telas públicas.
 * As telas alteram `data` e chamam `commit()`, que grava no navegador e redesenha.
 * A chave e o formato são os mesmos de antes, para não perder o que já foi salvo.
 */

export const DEMO_STORAGE_KEY = 'gplus-premium-gold-v3-demo';

const seed = () => structuredClone(initialState) as any;

/** Completa dados salvos por versões antigas sem apagar o que a pessoa criou. */
export function upgradeDemoData(saved: any): any {
  const base = seed();
  const data = { ...seed(), ...(saved || {}) };
  const old = (key: string) => (saved?.[key] || 1) < 2;
  const addMissing = (key: string) => {
    if (!Array.isArray(data[key])) return;
    const have = new Set(data[key].map((item: any) => item.id));
    data[key].push(...base[key].filter((item: any) => !have.has(item.id)));
  };
  if (old('listsSeed')) { ['benefits', 'events', 'campaigns'].forEach(addMissing); data.listsSeed = 2; }
  if (old('productsSeed')) { addMissing('products'); data.productsSeed = 2; }
  if (old('portfolioSeed')) {
    const projects = data.portfolioProjects;
    if (Array.isArray(projects) && projects.length === 3 && projects.every((item: any) => /^PF-0[1-3]$/.test(item.id))) data.portfolioProjects = base.portfolioProjects;
    data.portfolioSeed = 2;
  }
  if (old('proposalsSeed')) {
    if (Array.isArray(data.proposals) && data.proposals.length === 1 && data.proposals[0]?.id === 'PROP-031') data.proposals = base.proposals;
    data.proposalsSeed = 2;
  }
  if (old('conversationsSeed') || !Array.isArray(data.conversations) || !data.conversations.length) {
    data.conversations = base.conversations;
    data.selectedConversation = 0;
    data.conversationsSeed = 2;
  }
  if (old('leadsSeed')) {
    if (Array.isArray(data.leads) && !data.leads.some((item: any) => item.store === 'bontempo')) data.leads.unshift(...base.leads.filter((item: any) => item.store === 'bontempo'));
    data.leadsSeed = 2;
  }
  if (old('benefitsSeed')) {
    for (const key of ['benefits', 'employeeBenefits']) {
      const images = Object.fromEntries(base[key].map((item: any) => [item.id, item.img]));
      if (Array.isArray(data[key])) data[key].forEach((item: any) => { if (images[item.id]) item.img = images[item.id]; });
    }
    data.benefitsSeed = 2;
  }
  if ((saved?.moreListsSeed || 0) < 1) {
    /* listas curtas completadas para 18 ou mais registros de demonstração */
    ['projects', 'opportunities', 'proposals', 'leads', 'portfolioProjects', 'employeeBenefits', 'banners', 'coupons', 'campaigns', 'products', 'contents', 'users', 'partners', 'surveys', 'audit'].forEach(addMissing);
    data.moreListsSeed = 1;
  }
  if (!Array.isArray(data.crmContacts)) data.crmContacts = seedContacts();
  if (!Array.isArray(data.afterSales)) data.afterSales = [];
  return data;
}

export function loadDemoData(): any {
  try {
    return upgradeDemoData(JSON.parse(safeLocalStorage.getItem(DEMO_STORAGE_KEY) as string || 'null'));
  } catch {
    return seed();
  }
}

/**
 * Ganchos da camada de API (`src/api/dataSync.ts`). Sem API configurada ninguém os registra
 * e tudo funciona só no navegador, como sempre foi.
 */
type DemoHooks = {
  /** Depois de gravar no navegador: a API envia o que mudou ao banco. */
  afterCommit?: (data: any) => void;
  /** Quem trata o "restaurar dados". Retorna true se tratou (ex.: recarregar do banco). */
  onReset?: () => boolean;
};
const hooks: DemoHooks = {};
export const setDemoHooks = (next: DemoHooks) => { Object.assign(hooks, next); };

type DemoStore = {
  data: any;
  version: number;
  commit: () => void;
  reset: () => void;
  /** Volta aos dados de exemplo, só no navegador. */
  resetLocal: () => void;
  /** Troca os dados (ex.: vindos do banco) e guarda uma cópia no navegador. */
  hydrate: (data: any) => void;
};

export const useDemoStore = create<DemoStore>()((set, get) => ({
  data: loadDemoData(),
  version: 0,
  commit: () => {
    safeLocalStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(get().data));
    set({ version: get().version + 1 });
    hooks.afterCommit?.(get().data);
  },
  reset: () => {
    if (hooks.onReset?.()) return;
    get().resetLocal();
  },
  resetLocal: () => {
    safeLocalStorage.removeItem(DEMO_STORAGE_KEY);
    set({ data: loadDemoData(), version: get().version + 1 });
  },
  hydrate: (data) => {
    safeLocalStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(data));
    set({ data, version: get().version + 1 });
  },
}));
