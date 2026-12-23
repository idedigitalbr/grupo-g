/* eslint-disable @typescript-eslint/no-explicit-any -- registros de demonstração, sem esquema fixo até o backend existir */
import type { Engine } from './engine';

/* Ações dos painéis (botões sem janela). As janelas ficam em `modals.ts`. */

export type Go = (path: string) => void;

export const stamp = (prefix: string, size = 4) => `${prefix}-${Date.now().toString().slice(-size)}`;
export const today = () => new Date().toLocaleDateString('pt-BR');
export const code = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

export function downloadFile(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function toCsv(rows: unknown[][]) {
  return rows.map((row) => row.map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
}

const csv = (filename: string, rows: unknown[][]) => downloadFile(filename, `\ufeff${toCsv(rows)}`, 'text/csv;charset=utf-8;');

const escapeXml = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char);

export function badgeSvg(name: string, stars: number) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="720" viewBox="0 0 1200 720"><rect width="1200" height="720" rx="48" fill="#0E0D0B"/><circle cx="1040" cy="130" r="250" fill="#242019"/><path d="M0 590 Q350 450 700 650 T1200 550 V720 H0Z" fill="#171512"/><rect x="72" y="72" width="110" height="110" rx="28" fill="#E5B842"/><text x="127" y="145" text-anchor="middle" font-family="Arial" font-size="58" font-weight="700" fill="#0E0D0B">G+</text><text x="72" y="290" font-family="Arial" font-size="25" letter-spacing="8" fill="#E5B842">REDE DE PROFISSIONAIS</text><text x="72" y="405" font-family="Arial" font-size="68" font-weight="700" fill="#FFFFFF">${escapeXml(name)}</text><text x="72" y="490" font-family="Arial" font-size="34" letter-spacing="3" fill="#E5B842">ARQUITETO G+ · ${stars} ESTRELAS</text><text x="72" y="630" font-family="Arial" font-size="20" letter-spacing="5" fill="#C4BCB0">GRUPO G+ · BELÉM / PARÁ</text></svg>`;
}

const slug = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Salva, redesenha e avisa. */
export function done(engine: Engine, message?: string) {
  engine.commit();
  if (message) engine.toast(message);
}

const FIFTEEN_MINUTES = 15 * 60 * 1000;

/**
 * Executa uma ação de botão. Devolve `false` quando o nome não é uma ação daqui,
 * para o clique seguir para outro tratador.
 */
export function runAction(engine: Engine, action: string, id: string, go: Go): boolean {
  const state = engine.state as any;
  const find = (list: any[] | undefined) => (list ?? []).find((item) => item.id === id);

  switch (action) {
    case 'portfolio-filter': state.portfolioFilter = id || 'Todos'; done(engine); break;
    case 'delete-portfolio': state.pendingDeletePortfolio = id; done(engine); break;
    case 'cancel-delete-portfolio': state.pendingDeletePortfolio = null; done(engine); break;
    case 'confirm-delete-portfolio': {
      const item = find(state.portfolioProjects);
      if (!item) break;
      state.portfolioProjects = state.portfolioProjects.filter((entry: any) => entry.id !== id);
      state.pendingDeletePortfolio = null;
      engine.addAudit(`Removeu projeto do portfólio ${item.title}`, 'Portfólio');
      done(engine, 'Projeto removido do portfólio.');
      break;
    }
    case 'open-store-public': go(`/lojas/${id || state.activeStoreId}`); break;
    case 'open-public-validator': go('/validar-cupom'); break;
    case 'switch-store': state.activeStoreId = id; done(engine, `Contexto alterado para ${engine.storeName(id)}.`); break;
    case 'accept-opportunity':
    case 'decline-opportunity': {
      const opportunity = find(state.opportunities);
      if (!opportunity) break;
      const accepted = action === 'accept-opportunity';
      opportunity.status = accepted ? 'Em conversa' : 'Recusada';
      const project = state.projects.find((item: any) => item.id === opportunity.projectId);
      if (project && accepted) {
        project.status = 'Em andamento';
        project.professional = opportunity.professional || engine.professionals[0].name;
      }
      engine.addNotification(accepted ? 'Oportunidade aceita' : 'Oportunidade recusada', opportunity.title);
      engine.addAudit(`${accepted ? 'Aceitou' : 'Recusou'} oportunidade ${opportunity.id}`, 'Oportunidades');
      done(engine, accepted ? 'Oportunidade aceita. O cliente será notificado.' : 'Oportunidade recusada.');
      break;
    }
    case 'activate-employee-benefit': {
      const benefit = find(state.employeeBenefits);
      if (!benefit) break;
      state.activeEmployeeVoucher = { code: code('GC'), benefitId: benefit.id, name: benefit.name, partner: benefit.partner, rule: benefit.rule, createdAt: Date.now(), expiresAt: Date.now() + FIFTEEN_MINUTES, used: false };
      done(engine, 'Vantagem ativada. Voucher válido por 15 minutos.');
      go('/painel/colaborador/voucher');
      break;
    }
    case 'clear-employee-voucher': state.activeEmployeeVoucher = null; done(engine); go('/painel/colaborador/beneficios'); break;
    case 'activate-benefit': {
      const benefit = find(state.benefits);
      if (!benefit) break;
      if ((engine.professionals[0].stars ?? 0) < benefit.stars) { engine.toast('Seu nível atual ainda não libera este benefício.', 'error'); break; }
      const month = new Date().getMonth();
      const used = state.redemptions.filter((item: any) => item.benefit === benefit.id && new Date(item.timestamp || Date.now()).getMonth() === month).length;
      if (benefit.limit && used >= benefit.limit) { engine.toast('O limite mensal deste benefício foi atingido.', 'error'); break; }
      state.activeCoupon = { code: code('GP'), benefitId: benefit.id, name: benefit.name, partner: benefit.partner, rule: benefit.rule, createdAt: Date.now(), expiresAt: Date.now() + FIFTEEN_MINUTES, used: false };
      done(engine, 'Cupom ativado. Código válido por 15 minutos.');
      go('/painel/profissional/cupom');
      break;
    }
    case 'clear-coupon': state.activeCoupon = null; done(engine); go('/painel/profissional/beneficios'); break;
    case 'event-rsvp': {
      const event = find(state.events);
      if (!event) break;
      if (event.attendees >= event.capacity) { engine.toast('Este evento já atingiu a capacidade informada.', 'error'); break; }
      event.rsvps = event.rsvps || [];
      if (event.rsvps.includes('Marina Cavalcante')) { engine.toast('Sua presença já foi confirmada.'); break; }
      event.attendees += 1;
      event.rsvps.push('Marina Cavalcante');
      engine.addNotification('Inscrição confirmada', event.name);
      done(engine, 'Presença confirmada no evento.');
      break;
    }
    case 'event-user-checkin': {
      const event = find(state.events);
      if (!event) break;
      if (!event.checkinOpen) { engine.toast('O check-in ainda não está aberto para este evento.', 'error'); break; }
      if (event.checkedIn) { engine.toast('Seu check-in já foi registrado.'); break; }
      event.checkedIn = true;
      event.checkins = (event.checkins || 0) + 1;
      const mission = state.missions.find((item: any) => item.kind === 'event-checkin');
      if (mission) mission.progress = Math.min(mission.target, mission.progress + 1);
      engine.addNotification('Check-in registrado', event.name);
      engine.addAudit(`Realizou check-in em ${event.name}`, 'Eventos');
      done(engine, 'Check-in registrado. Missões elegíveis podem ser atualizadas.');
      break;
    }
    case 'event-checkin': {
      const event = find(state.events);
      if (!event) break;
      event.checkinOpen = !event.checkinOpen;
      engine.addAudit(`${event.checkinOpen ? 'Abriu' : 'Encerrou'} check-in de ${event.name}`, 'Eventos');
      done(engine, event.checkinOpen ? 'Check-in aberto.' : 'Check-in encerrado.');
      break;
    }
    case 'approve-user':
    case 'reject-user': {
      const user = find(state.users);
      if (!user) break;
      const approved = action === 'approve-user';
      user.status = approved ? 'Aprovado' : 'Recusado';
      engine.addAudit(`${approved ? 'Aprovou' : 'Recusou'} usuário ${user.name}`, 'Cadastros');
      done(engine, `Cadastro ${approved ? 'aprovado' : 'recusado'}.`);
      break;
    }
    case 'community-intro': engine.toast('Interesse registrado. A conexão depende de revisão e consentimento.'); break;
    case 'postlaunch-preview': engine.toast('Prévia demonstrativa. Este recurso pertence à fase pós-lançamento.'); break;
    case 'toggle-mission': {
      const mission = find(state.missions);
      if (!mission) break;
      mission.status = mission.status === 'Ativa' ? 'Pausada' : 'Ativa';
      engine.addAudit(`${mission.status === 'Ativa' ? 'Ativou' : 'Pausou'} missão ${mission.id}`, 'Jogo G+');
      done(engine, 'Status da missão atualizado.');
      break;
    }
    case 'resolve-correction': {
      const correction = find(state.corrections);
      if (!correction) break;
      correction.status = 'Analisada';
      engine.addNotification('Solicitação de correção analisada', `${correction.id} foi analisada pela administração.`);
      engine.addAudit(`Analisou correção ${correction.id}`, 'Pontuação');
      done(engine, 'Solicitação analisada.');
      break;
    }
    case 'reverse-points': {
      const record = find(state.points);
      if (!record || record.status === 'Estornada') break;
      record.status = 'Estornada';
      engine.addNotification('Pontuação estornada', `O lançamento ${record.id} foi estornado. O profissional será avisado.`);
      engine.addNotification('Estorno registrado para a loja', `O lançamento ${record.id} foi estornado.`);
      engine.addNotification('Estorno para acompanhamento administrativo', `O lançamento ${record.id} exige registro e auditoria.`);
      engine.addAudit(`Estornou lançamento ${record.id}`, 'Pontuação');
      done(engine, 'Estorno registrado e notificação simulada criada.');
      break;
    }
    case 'resolve-privacy-request': {
      const request = find(state.privacyRequests);
      if (!request) break;
      request.status = request.status === 'Recebida' ? 'Em atendimento' : 'Concluída';
      engine.addAudit(`Atualizou solicitação ${request.id}`, 'Privacidade');
      done(engine, 'Status da solicitação atualizado.');
      break;
    }
    case 'pg-support-status': {
      const request = find(state.supportRequests);
      if (!request) break;
      request.status = request.status === 'Recebida' ? 'Em atendimento' : 'Concluída';
      engine.addAudit(`Atualizou ${request.id}`, 'Suporte');
      done(engine);
      break;
    }
    case 'download-badge': {
      const professional = engine.professionals[0];
      const name = document.querySelector<HTMLInputElement>('#badge-name')?.value || professional.name;
      const stars = Number(document.querySelector<HTMLInputElement>('#badge-stars')?.value || professional.stars);
      downloadFile(`selo-gplus-${slug(name)}.svg`, badgeSvg(name, stars), 'image/svg+xml');
      engine.toast('Selo SVG gerado.');
      break;
    }
    case 'export-stores': csv('gplus-lojas-demonstrativas.csv', [['Loja', 'Segmento', 'Representante', 'Instagram'], ...engine.stores.map((store) => [store.name, store.segment, store.rep, store.instagram])]); break;
    case 'export-points': csv('gplus-pontuacao-demonstrativa.csv', [['ID', 'Profissional', 'Loja', 'Valor', 'Pontos', 'Data', 'Status'], ...state.points.map((item: any) => [item.id, item.professional, engine.storeName(item.store), item.amount, item.points, item.date, item.status])]); break;
    case 'export-redemptions': csv('gplus-resgates-demonstrativos.csv', [['Código', 'Benefício', 'Parceiro', 'Participante', 'Data', 'Status'], ...state.redemptions.map((item: any) => [item.code, item.benefitName, item.partner, item.professional, item.date, item.status])]); break;
    case 'export-leads': csv('gplus-leads-demonstrativos.csv', [['ID', 'Nome', 'Interesse', 'Etapa', 'Valor', 'Loja'], ...state.leads.map((item: any) => [item.id, item.name, item.detail, item.stage, item.value, engine.storeName(item.store)])]); break;
    case 'download-crm-template': csv('modelo-inventario-crm-gplus.csv', [['Tabela', 'Campo', 'Descrição', 'Tipo', 'Período', 'Observação'], ['arquitetos', 'id', 'Identificador', 'texto', '', ''], ['lojas', 'id', 'Identificador', 'texto', '', ''], ['pontuacoes', 'valor', 'Valor da compra', 'decimal', '', 'Regra histórica a documentar']]); break;
    case 'mark-notifications-read':
      state.notifications.forEach((item: any) => { item.read = true; });
      done(engine, 'Notificações marcadas como lidas.');
      break;
    case 'reset-demo': engine.reset(); break;
    default: return false;
  }
  return true;
}

/** Formulários dos painéis enviados por `data-form`. */
export function runForm(engine: Engine, form: HTMLFormElement): boolean {
  const state = engine.state as any;
  const data = Object.fromEntries(new FormData(form).entries()) as Record<string, any>;
  switch (form.dataset.form) {
    case 'crm-segment':
      state.crmSegment = data.segment;
      state.crmFilters = { store: data.store, period: data.period };
      done(engine, 'Segmentação aplicada.');
      return true;
    case 'governance': {
      const yesNo = (value: string) => (value === 'Sim' ? true : value === 'Não' ? false : null);
      state.governance = { rateioMethod: data.rateioMethod, budget: data.budget, awardCap: data.awardCap, annualTripAlternative: data.annualTripAlternative, legalReview: data.legalReview, includeOca: yesNo(data.includeOca), includeLasso: yesNo(data.includeLasso), rulesStatus: 'Premissas salvas para validação' };
      engine.addAudit('Atualizou premissas de rateio e premiação', 'Governança');
      done(engine, 'Premissas salvas. Nenhuma cobrança foi gerada.');
      return true;
    }
    case 'import-crm': {
      const file = form.querySelector<HTMLInputElement>('input[type=file]')?.files?.[0];
      if (!file) { engine.toast('Selecione um arquivo para registrar a etapa.', 'error'); return true; }
      state.importLog = state.importLog || [];
      state.importLog.unshift({ name: file.name, size: file.size, date: new Date().toLocaleString('pt-BR'), status: 'Arquivo selecionado — não enviado' });
      engine.addAudit(`Selecionou arquivo ${file.name}`, 'Migração');
      done(engine, 'Arquivo registrado localmente. Nenhum dado foi importado.');
      return true;
    }
    default: return false;
  }
}

export function setMigrationStep(engine: Engine, index: number, checked: boolean) {
  const state = engine.state as any;
  state.migrationSteps = state.migrationSteps || [false, false, false, false, false];
  state.migrationSteps[index] = checked;
  done(engine, 'Checklist de migração atualizado.');
}
