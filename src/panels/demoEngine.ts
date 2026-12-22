/* eslint-disable @typescript-eslint/no-explicit-any -- registros de demonstração, sem esquema fixo até o backend existir */
import icons from '@/data/demo/icons.json';
import images from '@/data/demo/images.json';
import initialState from '@/data/demo/initialState.json';
import professionals from '@/data/demo/professionals.json';
import roleInfo from '@/data/demo/roleInfo.json';
import stores from '@/data/demo/stores.json';
import { useDemoStore } from '@/stores/demoStore';
import type { Engine, StoreRecord } from './engine';

/* Consultas e regras dos dados de demonstração. */

const data = () => useDemoStore.getState().data;
const commit = () => useDemoStore.getState().commit();

const override = (store: any) => ({ ...store, ...(data().storeOverrides?.[store.id] || {}) });

/* Com a API ligada, lojas e arquitetos vêm do banco (dbStores/dbProfessionals); senão, dos arquivos de exemplo. */
const baseStoreList = (): any[] => data().dbStores ?? (stores as any[]);
const baseProfessionalList = (): any[] => data().dbProfessionals ?? (professionals as any[]);

export function allStores(): StoreRecord[] {
  return [...baseStoreList(), ...(data().customStores || [])].map(override);
}

export function storeById(id: string): StoreRecord {
  return allStores().find((store) => store.id === id) ?? allStores()[0];
}

/** Itens publicados do catálogo. */
export const publishedProducts = (): any[] => data().products.filter((item: any) => item.status === 'Publicado');

const ICON_ALIAS: Record<string, string> = {
  'check-circle-2': 'check-circle', 'alert-circle': 'info', 'badge-check': 'shield-check', 'clipboard-check': 'clipboard-list', 'file-search': 'file-text',
  'folder-kanban': 'kanban', 'layout-grid': 'layout-dashboard', 'panels-top-left': 'layout-dashboard', 'users-round': 'users', 'user-check': 'user-round',
  'badge-percent': 'award', calendar: 'calendar-days', 'chart-column': 'chart-no-axes-combined', activity: 'chart-no-axes-combined', 'building-2': 'store',
  handshake: 'users', receipt: 'file-text', 'receipt-text': 'file-text', 'scan-line': 'qr-code', 'rotate-ccw': 'repeat', plane: 'arrow-up-right',
  calculator: 'layout-dashboard', hammer: 'pencil', lamp: 'house', armchair: 'house', 'package-open': 'package', files: 'file-text', 'circle-help': 'info', globe: 'network',
};

export function icon(name: string, className = 'w-4 h-4') {
  const paths = icons as Record<string, string>;
  const path = paths[name] || paths[ICON_ALIAS[name]] || '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12h8"/>';
  return `<svg class="pg-icon ${className.replace(/["<>]/g, '')}" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
}

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char);

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export function toast(message: string, type: 'success' | 'error' = 'success') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  root.innerHTML = `<div class="toast ${type === 'error' ? 'toast-error' : ''}">${icon(type === 'error' ? 'alert-circle' : 'check-circle-2', 'w-4 h-4 text-gplus-yellow')}<span>${escapeHtml(message)}</span></div>`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { root.innerHTML = ''; }, 3200);
}

export function addAudit(action: string, area = 'Operação') {
  data().audit.unshift({ id: `AUD-${String(Date.now()).slice(-6)}`, date: new Date().toLocaleString('pt-BR'), actor: 'Usuário demonstrativo', action, area });
}

export function addNotification(title: string, detail: string) {
  data().notifications.unshift({ id: `NT-${Date.now()}`, title, detail, date: 'Agora', read: false });
}

/** Confere o código de um cupom ou voucher ativo e registra o resgate. */
export function validateBenefitCode(code: string, partnerName?: string) {
  const state = data();
  const wanted = String(code || '').trim().toUpperCase();
  const coupon = [state.activeCoupon, state.activeEmployeeVoucher].find((item: any) => item && item.code.toUpperCase() === wanted);
  if (!coupon) return { ok: false, message: 'Código não encontrado ou não pertence a um cupom ativo.' };
  if (partnerName && coupon.partner !== partnerName) return { ok: false, message: 'Este código pertence a outro estabelecimento parceiro.' };
  if (coupon.used) return { ok: false, message: 'Este código já foi utilizado.' };
  if (Date.now() > coupon.expiresAt) return { ok: false, message: 'Código expirado. O participante precisa ativar novamente.' };
  coupon.used = true;
  const benefit = state.benefits.find((item: any) => item.id === coupon.benefitId);
  const employeeBenefit = (state.employeeBenefits || []).find((item: any) => item.id === coupon.benefitId);
  state.redemptions.unshift({ audience: employeeBenefit ? 'Colaborador' : 'Profissional', id: `RES-${Date.now()}`, code: coupon.code, benefit: coupon.benefitId, benefitName: coupon.name, partner: coupon.partner, professional: employeeBenefit ? 'Colaborador Exemplo' : 'Marina Cavalcante', date: new Date().toLocaleString('pt-BR'), timestamp: Date.now(), status: 'Validado' });
  const partner = state.partners.find((item: any) => item.name === (benefit || employeeBenefit)?.partner);
  if (partner) partner.redemptions += 1;
  addAudit(`Validou o cupom ${coupon.code}`, 'Clube de Parceiros');
  addNotification('Benefício validado', `${coupon.name} foi utilizado com sucesso.`);
  commit();
  return { ok: true, message: 'Cupom válido. Resgate registrado com sucesso.' };
}

export const demoEngine: Engine = {
  get state() { return data(); },
  get professionals() { return baseProfessionalList() as Engine['professionals']; },
  roleInfo: roleInfo as unknown as Engine['roleInfo'],
  currentStoreName: () => storeById(data().activeStoreId).name,
  storeName: (id) => storeById(id).name,
  productName: (id) => publishedProducts().find((item) => item.id === id)?.name || id,
  get stores() { return allStores(); },
  images,
  get baseStores() { return baseStoreList() as Engine['baseStores']; },
  defaultGovernance: initialState.governance as Engine['defaultGovernance'],
  icon,
  toast,
  addAudit,
  addNotification,
  validateBenefitCode,
  commit,
  reset: () => useDemoStore.getState().reset(),
  sendSurvey: (answers) => {
    const state = data();
    const survey = state.surveys[0];
    if (survey) { survey.responses += 1; survey.score = 8.7; }
    state.surveyResponses = state.surveyResponses || [];
    state.surveyResponses.unshift({ ...answers, id: `ANS-${Date.now()}`, date: new Date().toLocaleDateString('pt-BR') });
    addNotification('Pesquisa recebida', 'Obrigado por compartilhar sua percepção do G+.');
  },
};
