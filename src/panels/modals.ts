/* eslint-disable @typescript-eslint/no-explicit-any -- registros de demonstração, sem esquema fixo até o backend existir */
import { done, stamp, today } from './actions';
import { CRM_STAGES, LEAD_STAGES, leadBoardId, leadStageName, opportunityBoardId, stageChoices } from './crmStages';
import { decodeAddTarget, insertAfter } from './kanbanConfig';
import type { Engine } from './engine';
import type { ProfileField } from './ProfileForm';

/* Janelas dos painéis: campos de cada formulário e o que acontece ao salvar. */

export type ModalConfig = {
  title: string;
  desc: string;
  fields: ProfileField[];
  /** Devolve `false` para manter a janela aberta. */
  submit: (data: Record<string, any>) => boolean | void;
};

const PARTNER_CATEGORIES = ['Cafeteria', 'Restaurante', 'Bem-estar e academia', 'Floricultura', 'Estacionamento', 'Gráfica', 'Fotografia', 'Cursos e softwares', 'Coworking', 'Outro'];
const PRODUCT_CATEGORIES = ['Mobiliário', 'Iluminação', 'Revestimentos', 'Decoração', 'Automação', 'Construção', 'Paisagismo', 'Outro'];
const PORTFOLIO_CATEGORIES = ['Residencial', 'Arquitetura', 'Interiores', 'Comercial', 'Paisagismo', 'Reforma'];
const BENEFIT_CATEGORIES = ['Educação', 'Saúde', 'Gastronomia', 'Serviços'];
const AUDIENCES = ['Todos os arquitetos', 'Sem pontuar há 60 dias', 'Profissionais 1–2 estrelas', 'Profissionais 3 estrelas', 'Profissionais 4–5 estrelas', 'Por loja', 'Por bimestre'];
const ACCESS = ['Leitura', 'Operação', 'Gestão', 'Administrador'];

const text = (name: string, label: string, extra: Partial<ProfileField> = {}): ProfileField => ({ name, label, ...extra });
const required = (name: string, label: string, extra: Partial<ProfileField> = {}): ProfileField => ({ name, label, required: true, ...extra });
const select = (name: string, label: string, options: string[], value?: string): ProfileField => ({ name, label, options, value: value ?? options[0] });
const area = (name: string, label: string, value = '', placeholder?: string): ProfileField => ({ name, label, type: 'textarea', value, placeholder });

export function modalConfig(engine: Engine, name: string, id: string): ModalConfig | null {
  const state = engine.state as any;
  const storeNames = () => engine.stores.map((store) => store.name);
  const storeByName = (value: string) => engine.stores.find((store) => store.name === value) ?? engine.stores.find((store) => store.id === state.activeStoreId) ?? engine.stores[0];
  const find = (list: any[] | undefined) => (list ?? []).find((item) => item.id === id);
  /** Grava, registra na auditoria, fecha e avisa. */
  const save = (audit: string, area_: string, message: string) => {
    engine.addAudit(audit, area_);
    done(engine, message);
  };

  switch (name) {
    case 'request-store-contact': {
      const store = engine.stores.find((item) => item.id === id) ?? engine.stores.find((item) => item.id === state.activeStoreId) ?? engine.stores[0];
      return {
        title: 'Solicitar contato da loja', desc: `Envie uma solicitação de contato para ${store.name}. A loja receberá o registro no CRM demonstrativo.`,
        fields: [required('name', 'Seu nome'), required('contact', 'E-mail ou telefone', { placeholder: 'Como a loja pode retornar?' }), select('subject', 'Assunto', ['Produto ou solução', 'Orçamento', 'Visita ao showroom', 'Informações gerais']), area('message', 'Mensagem', '', 'Conte o que você procura.')],
        submit: (d) => {
          state.leads.unshift({ id: stamp('LD'), name: d.name, contact: d.contact, detail: `${d.subject}: ${d.message || 'Solicitação de contato'}`, value: 'A definir', stage: 'Novo contato', store: store.id });
          engine.addNotification('Solicitação enviada à loja', `Seu pedido de contato para ${store.name} foi registrado.`);
          save(`Solicitou contato de ${store.name}`, 'Portal público', 'Solicitação de contato enviada à loja.');
        },
      };
    }    case 'new-campaign': return {
      title: 'Criar campanha', desc: 'Configure uma ação comercial e os canais de divulgação.',
      fields: [required('name', 'Nome da campanha', { placeholder: 'Ex.: Semana dos ambientes' }), select('store', 'Loja responsável', storeNames(), engine.currentStoreName()), select('audience', 'Público', ['Arquitetos e clientes', 'Profissionais', 'Clientes', 'Lojistas', 'Todos']), required('period', 'Período', { placeholder: 'Ex.: 01–15 jan, 2027' }), { name: 'channels', label: 'Canais de divulgação', type: 'checks', options: ['Portal', 'Instagram', 'WhatsApp', 'E-mail'], values: ['Portal', 'Instagram'] }, area('description', 'Descrição e regras')],
      submit: (d) => { state.campaigns.unshift({ id: stamp('CMP'), name: d.name, audience: d.audience, period: d.period, status: 'Agendada', reach: '—', store: storeByName(d.store).id, channels: d.channels, description: d.description }); save(`Criou campanha ${d.name}`, 'Campanhas', 'Campanha criada como agendada.'); },
    };
    case 'new-product': return {
      title: 'Adicionar item ao catálogo', desc: 'Cadastre produtos, serviços e soluções para a vitrine da loja.',
      fields: [required('name', 'Nome do item'), select('category', 'Categoria', PRODUCT_CATEGORIES), area('description', 'Descrição breve'), text('tags', 'Tags / segmentos'), { name: 'img', label: 'Foto do item', type: 'image', imageKind: 'photo', value: '', help: 'Aparece no catálogo e na vitrine da loja.' }, select('status', 'Status', ['Em revisão', 'Publicado', 'Rascunho'], 'Publicado')],
      submit: (d) => { state.products.unshift({ id: stamp('SKU'), ...d, store: state.activeStoreId }); save(`Cadastrou item ${d.name}`, 'Catálogo', 'Item adicionado ao catálogo.'); },
    };
    case 'edit-product': {
      const item = find(state.products);
      return item ? {
        title: 'Editar item do catálogo', desc: 'Atualize as informações deste item.',
        fields: [required('name', 'Nome do item', { value: item.name }), select('category', 'Categoria', PRODUCT_CATEGORIES, item.category), area('description', 'Descrição', item.description), text('tags', 'Tags / segmentos', { value: item.tags ?? '' }), { name: 'img', label: 'Foto do item', type: 'image', imageKind: 'photo', value: item.img ?? '', help: 'Aparece no catálogo e na vitrine da loja.' }, select('status', 'Status', ['Em revisão', 'Publicado', 'Rascunho'], item.status)],
        submit: (d) => { Object.assign(item, d); save(`Atualizou item ${item.id}`, 'Catálogo', 'Item atualizado.'); },
      } : null;
    }
    case 'new-lead': {
      const target = decodeAddTarget(id);
      const { stages, labels } = stageChoices(leadBoardId(state.activeStoreId), LEAD_STAGES, leadStageName);
      const first = stages.includes(target.stage) ? target.stage : stages[0];
      return {
        title: 'Registrar contato', desc: target.stage ? `Adicione um contato em "${labels[first]}".` : 'Adicione um contato recebido fora do formulário público.',
        fields: [required('name', 'Nome do contato'), required('detail', 'Interesse'), text('value', 'Valor estimado', { placeholder: 'R$ 0,00' }), { ...select('stage', 'Etapa do CRM', stages, first), optionLabels: labels }],
        submit: (d) => { insertAfter(state.leads, { id: stamp('LD'), ...d, value: d.value || 'A definir', date: 'Hoje', store: state.activeStoreId }, target.after); save(`Registrou lead ${d.name}`, 'CRM', 'Contato registrado no CRM.'); },
      };
    }
    case 'new-opportunity': {
      const target = decodeAddTarget(id);
      const { stages, labels } = stageChoices(opportunityBoardId('profissional'), CRM_STAGES);
      const first = stages.includes(target.stage) ? target.stage : stages[0];
      return {
        title: 'Registrar oportunidade', desc: target.stage ? `Adicione uma oportunidade em "${labels[first]}".` : 'Registre uma oportunidade que chegou fora da plataforma.',
        fields: [required('client', 'Nome do contato'), required('title', 'Projeto'), text('location', 'Local'), text('budget', 'Valor estimado', { placeholder: 'R$ 0,00' }), { ...select('status', 'Etapa do CRM', stages, first), optionLabels: labels }],
        submit: (d) => { insertAfter(state.opportunities, { id: stamp('OP'), client: d.client, title: d.title, location: d.location || '—', budget: d.budget || 'A definir', date: 'Hoje', status: d.status, detail: 'Oportunidade registrada manualmente.' }, target.after); save(`Registrou oportunidade ${d.title}`, 'CRM', 'Oportunidade registrada no CRM.'); },
      };
    }
    case 'new-proposal': return {
      title: 'Nova proposta', desc: 'Registre uma estimativa inicial vinculada a uma solicitação.',
      fields: [required('project', 'Projeto'), required('client', 'Cliente'), required('value', 'Valor estimado', { placeholder: 'R$ 0,00' }), text('validity', 'Validade', { placeholder: 'Ex.: 15 dias' }), area('notes', 'Observações')],
      submit: (d) => {
        const opportunity = state.opportunities.find((item: any) => item.title === d.project);
        if (opportunity) {
          opportunity.status = 'Proposta enviada';
          const project = state.projects.find((item: any) => item.id === opportunity.projectId);
          if (project) project.status = 'Proposta recebida';
        }
        state.proposals.unshift({ id: stamp('PROP'), ...d, status: 'Enviada', date: today(), validity: d.validity || 'A definir' });
        engine.addNotification('Proposta enviada', `Uma proposta foi registrada para ${d.project}.`);
        save(`Criou proposta ${d.project}`, 'Propostas', 'Proposta registrada.');
      },
    };
    case 'new-employee-benefit': return {
      title: 'Cadastrar benefício para colaborador', desc: 'Defina categoria, parceiro, validade e limite de uso para colaboradores elegíveis.',
      fields: [required('name', 'Nome do benefício'), required('partner', 'Parceiro'), select('category', 'Categoria', BENEFIT_CATEGORIES), text('validity', 'Validade', { placeholder: '31/12/2027' }), text('limit', 'Limite mensal', { type: 'number', value: '1' }), area('rule', 'Regra de elegibilidade e uso')],
      submit: (d) => {
        state.employeeBenefits.unshift({ id: stamp('EMP'), ...d, validity: d.validity || 'A definir', limit: Number(d.limit) || 1, img: engine.images.cafe });
        if (!state.partners.some((item: any) => item.name === d.partner)) state.partners.unshift({ id: stamp('PAR'), name: d.partner, category: d.category, status: 'Pendente', benefits: 1, redemptions: 0 });
        save(`Cadastrou benefício de colaborador ${d.name}`, 'Benefícios colaborador', 'Benefício de colaborador cadastrado.');
      },
    };
    case 'new-benefit': return {
      title: 'Cadastrar vantagem', desc: 'Defina regra, validade, limite de uso e nível de elegibilidade.',
      fields: [required('name', 'Nome da vantagem'), required('partner', 'Parceiro'), select('category', 'Categoria', PARTNER_CATEGORIES), select('stars', 'Nível mínimo', ['1', '2', '3', '4', '5']), text('validity', 'Validade', { placeholder: '31/03/2027' }), text('limit', 'Limite de uso por mês', { type: 'number', value: '1' }), area('rule', 'Regra e condições')],
      submit: (d) => {
        state.benefits.unshift({ id: stamp('BEN'), ...d, stars: Number(d.stars) || 1, validity: d.validity || 'A definir', img: engine.images.cafe, limit: Number(d.limit) || 1 });
        const partner = state.partners.find((item: any) => item.name === d.partner);
        if (partner) partner.benefits += 1;
        else state.partners.unshift({ id: stamp('PAR'), name: d.partner, category: d.category, status: 'Pendente', benefits: 1, redemptions: 0 });
        save(`Cadastrou benefício ${d.name}`, 'Clube de Parceiros', 'Vantagem cadastrada.');
      },
    };
    case 'new-store-coupon': return {
      title: 'Criar cupom da loja', desc: 'Configure uma promoção exclusiva para profissionais ou clientes.',
      fields: [required('name', 'Nome da promoção'), required('code', 'Código do cupom', { placeholder: 'Ex.: GPLUS10' }), required('validity', 'Validade', { placeholder: '31/01/2027' }), text('limit', 'Limite de usos', { type: 'number', value: '50' }), area('rule', 'Regras de utilização')],
      submit: (d) => { state.coupons.unshift({ id: stamp('CUP'), ...d, code: d.code.toUpperCase(), store: state.activeStoreId, status: 'Ativo', uses: 0, limit: Number(d.limit) || 0 }); save(`Criou cupom ${d.code}`, 'Cupons', 'Cupom criado.'); },
    };
    case 'new-banner': return {
      title: 'Novo banner', desc: 'Adicione um destaque à home ou à área logada.',
      fields: [required('title', 'Título'), text('subtitle', 'Subtítulo'), required('image', 'Imagem (URL)', { type: 'url', placeholder: 'https://...' }), select('placement', 'Posicionamento', ['Home principal', 'Home secundário', 'Área logada', 'Campanha patrocinada']), select('status', 'Status', ['Rascunho', 'Agendado', 'Publicado'])],
      submit: (d) => { state.banners.unshift({ id: stamp('BNR'), ...d }); save(`Criou banner ${d.title}`, 'Conteúdo', 'Banner cadastrado.'); },
    };
    case 'new-event': return {
      title: 'Criar evento', desc: 'Organize encontro, agenda, capacidade e check-in.',
      fields: [required('name', 'Nome do evento'), text('date', 'Data', { placeholder: 'DD/MM/AAAA' }), text('time', 'Horário', { placeholder: '19h' }), text('place', 'Local'), text('capacity', 'Capacidade', { type: 'number', value: '60' }), select('status', 'Status', ['Em planejamento', 'Inscrições abertas', 'Encerrado'])],
      submit: (d) => { state.events.unshift({ id: stamp('EVT'), ...d, capacity: Number(d.capacity) || 60, attendees: 0, host: 'G+ Connect' }); save(`Criou evento ${d.name}`, 'Eventos', 'Evento cadastrado.'); },
    };
    case 'new-survey': return {
      title: 'Criar pesquisa', desc: 'Configure uma pesquisa de relacionamento e NPS.',
      fields: [required('name', 'Nome da pesquisa'), select('audience', 'Público', ['Arquitetos', 'Lojistas', 'Clientes', 'Parceiros', 'Todos']), text('questions', 'Quantidade de perguntas', { type: 'number', value: '3' }), select('trigger', 'Disparo', ['Periódico', 'Após evento', 'Após atendimento', 'Manual'])],
      submit: (d) => { state.surveys.unshift({ id: stamp('NPS'), ...d, status: 'Rascunho', responses: 0, score: '—', questions: Number(d.questions) || 3 }); save(`Criou pesquisa ${d.name}`, 'Pesquisas', 'Pesquisa criada como rascunho.'); },
    };
    case 'new-mission': return {
      title: 'Criar missão', desc: 'As regras podem ser alteradas pela administração sem nova versão do app.',
      fields: [select('star', 'Nível de estrela', ['1', '2', '3', '4', '5']), required('title', 'Nome da missão'), area('detail', 'Descrição'), select('kind', 'Tipo de validação', ['profile', 'points-stores', 'survey', 'proof', 'event-checkin', 'manual'], 'manual'), text('target', 'Meta', { type: 'number', value: '1' }), select('status', 'Status', ['Ativa', 'Pendente de validação', 'Pausada'], 'Pendente de validação')],
      submit: (d) => { state.missions.push({ id: stamp(`M${d.star}`), ...d, star: Number(d.star), target: Number(d.target) || 1, progress: 0 }); save(`Criou missão ${d.title}`, 'Jogo G+', 'Missão cadastrada.'); },
    };
    case 'new-partner': return {
      title: 'Cadastrar parceiro', desc: 'Inclua uma empresa externa ao segmento de arquitetura no Clube G+ Partner.',
      fields: [required('name', 'Nome do parceiro'), select('category', 'Categoria', PARTNER_CATEGORIES), text('address', 'Endereço'), text('contact', 'Contato'), text('email', 'E-mail', { type: 'email' })],
      submit: (d) => { state.partners.unshift({ id: stamp('PAR'), ...d, status: 'Pendente', benefits: 0, redemptions: 0 }); save(`Cadastrou parceiro ${d.name}`, 'Parceiros', 'Parceiro cadastrado para revisão.'); },
    };
    case 'invite-member': return {
      title: 'Convidar usuário', desc: 'Registre um convite demonstrativo com perfil e permissões.',
      fields: [required('name', 'Nome'), required('email', 'E-mail', { type: 'email' }), select('role', 'Perfil', ['Cliente', 'Profissional', 'Lojista', 'Parceiro', 'Colaborador', 'Administrador']), select('access', 'Acesso', ACCESS)],
      submit: (d) => { state.users.unshift({ id: stamp('USR'), ...d, status: 'Pendente' }); save(`Convidou ${d.name}`, 'Usuários', 'Convite registrado no protótipo.'); },
    };
    case 'add-company': return {
      title: 'Cadastrar empresa', desc: 'Inclua uma empresa na rede G+.',
      fields: [required('name', 'Nome público'), text('category', 'Segmento'), text('rep', 'Representante'), text('instagram', 'Instagram', { placeholder: '@perfil' })],
      submit: (d) => {
        const slug = d.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        state.customStores = state.customStores || [];
        state.customStores.unshift({ id: slug, name: d.name, segment: d.category || 'A confirmar', rep: d.rep || 'A confirmar', instagram: d.instagram || 'A confirmar', img: engine.images.room, city: 'Belém · PA', status: 'Pendente', company: d.name, score: '—', visits: 0, leads: 0, points: 0, description: 'Empresa adicionada no protótipo. Dados oficiais pendentes.' });
        save(`Adicionou empresa ${d.name}`, 'Empresas', 'Empresa adicionada à base demonstrativa.');
      },
    };
    case 'submit-invoice': return {
      title: 'Enviar nota ou comprovante', desc: 'Solicite análise de pontuação com base em uma compra realizada em loja associada.',
      fields: [select('store', 'Loja', storeNames(), engine.currentStoreName()), required('amount', 'Valor da compra', { placeholder: 'R$ 0,00' }), text('fileName', 'Arquivo do comprovante', { placeholder: 'Nome do arquivo (simulação)' }), text('date', 'Data da compra', { type: 'date' }), area('notes', 'Observação')],
      submit: (d) => {
        state.pointRequests.unshift({ id: stamp('NF'), professional: 'Marina Cavalcante', store: storeByName(d.store).id, amount: d.amount, date: today(), status: 'Em análise', file: d.fileName || 'comprovante-selecionado.pdf', notes: d.notes });
        engine.addNotification('Comprovante enviado', 'Sua solicitação de pontuação está em análise.');
        save('Enviou comprovante de pontuação', 'Pontuação', 'Comprovante enviado para análise.');
      },
    };
    case 'point-correction': return {
      title: 'Solicitar correção ou estorno', desc: 'Registre a justificativa e o lançamento que precisa ser revisado.',
      fields: [select('pointId', 'Lançamento', state.points.map((item: any) => `${item.id} · ${item.professional} · ${engine.storeName(item.store)}`)), select('kind', 'Tipo', ['Correção', 'Estorno']), area('reason', 'Justificativa')],
      submit: (d) => {
        state.corrections = state.corrections || [];
        state.corrections.unshift({ id: `COR-${Date.now()}`, pointId: String(d.pointId).split(' · ')[0], kind: d.kind, reason: d.reason, status: 'Em análise' });
        engine.addNotification('Correção de pontuação solicitada', `Solicitação ${d.kind.toLowerCase()} enviada para análise.`);
        save(`Solicitou ${d.kind.toLowerCase()} de pontuação`, 'Pontuação', 'Solicitação registrada para análise.');
      },
    };
    case 'submit-story': return {
      title: 'Enviar comprovante de stories', desc: 'A missão exige link ou print e aprovação administrativa; uso de imagem precisa de autorização.',
      fields: [required('url', 'Link do story ou publicação', { type: 'url', placeholder: 'https://...' }), text('store', 'Loja associada'), select('authorization', 'Autorizo o uso de imagem pelo G+', ['Sim, autorizo', 'Não autorizo'], 'Não autorizo'), area('notes', 'Observação')],
      submit: (d) => {
        state.storySubmissions = state.storySubmissions || [];
        state.storySubmissions.unshift({ ...d, id: `ST-${Date.now()}`, status: 'Aguardando aprovação' });
        engine.addNotification('Comprovante de missão enviado', 'O conteúdo será analisado pela administração.');
        save('Enviou comprovante de stories', 'Jogo G+', 'Comprovante enviado para revisão.');
      },
    };
    case 'crm-send': return {
      title: 'Preparar comunicação segmentada', desc: 'Monte uma comunicação demonstrativa. Nenhum e-mail será enviado.',
      fields: [required('name', 'Nome da campanha'), select('audience', 'Público', AUDIENCES), required('subject', 'Assunto do e-mail'), area('message', 'Mensagem')],
      submit: (d) => { state.crmCampaigns.unshift({ id: `CRM-${Date.now()}`, ...d, channels: ['E-mail', 'Portal', 'WhatsApp', 'Instagram'], status: 'Preparada' }); save(`Preparou comunicação ${d.name}`, 'CRM', 'Comunicação preparada. Nenhum envio real foi realizado.'); },
    };
    case 'review-point-request':
    case 'approve-point-request': {
      const request = find(state.pointRequests);
      return request ? {
        title: 'Analisar comprovante', desc: 'Aprovar ou manter em análise a solicitação enviada pelo profissional.',
        fields: [required('points', 'Pontos a creditar', { type: 'number', placeholder: 'Pontos conforme regra vigente' }), area('notes', 'Observação')],
        submit: (d) => {
          const points = Number(d.points);
          if (!points || points <= 0) { engine.toast('Informe a pontuação calculada pela regra vigente.', 'error'); return false; }
          request.status = 'Aprovada';
          request.points = points;
          state.points.unshift({ id: stamp('PT', 5), professional: request.professional, store: request.store, amount: request.amount, points, date: today(), status: 'Confirmada', type: 'Comprovante aprovado' });
          engine.addNotification('Pontuação confirmada', `${request.professional} recebeu ${points} pontos de ${engine.storeName(request.store)}.`);
          save(`Aprovou comprovante ${request.id}`, 'Pontuação', 'Comprovante analisado e aprovado.');
          return true;
        },
      } : null;
    }
    case 'validate-store-coupon': return {
      title: 'Validar cupom da loja', desc: 'Consulte um código promocional cadastrado pela loja ativa.',
      fields: [required('code', 'Código do cupom', { placeholder: 'Ex.: GPLUS-2027' })],
      submit: (d) => {
        const value = String(d.code).trim().toUpperCase();
        const coupon = state.coupons.find((item: any) => item.code.toUpperCase() === value && item.store === state.activeStoreId && item.status === 'Ativo');
        if (!coupon) { engine.toast('Código não encontrado ou inativo para esta loja.', 'error'); return false; }
        if (coupon.limit && coupon.uses >= coupon.limit) { engine.toast('O limite de usos deste cupom foi atingido.', 'error'); return false; }
        coupon.uses += 1;
        state.storeCouponUses = state.storeCouponUses || [];
        state.storeCouponUses.unshift({ code: value, store: coupon.store, date: new Date().toLocaleString('pt-BR') });
        save(`Validou cupom ${value}`, 'Cupons', 'Cupom da loja validado.');
        return true;
      },
    };
    case 'add-portfolio':
    case 'edit-portfolio': {
      const item = name === 'edit-portfolio' ? find(state.portfolioProjects) : null;
      if (name === 'edit-portfolio' && !item) return null;
      return {
        title: item ? 'Editar projeto do portfólio' : 'Adicionar projeto ao portfólio', desc: item ? 'Atualize as informações exibidas no seu perfil público.' : 'Inclua um projeto e uma imagem autorizada para exibição no perfil público.',
        fields: [required('title', 'Título do projeto', { value: item?.title ?? '' }), select('category', 'Categoria', PORTFOLIO_CATEGORIES, item?.category), text('image', 'Imagem (URL ou caminho)', { value: item?.image ?? '', placeholder: 'assets/img/stitch/photo-05.webp' }), text('year', 'Ano do projeto', { type: 'number', value: String(item?.year ?? new Date().getFullYear()) }), area('description', 'Descrição', item?.description ?? '')],
        submit: (d) => {
          if (item) {
            Object.assign(item, { ...d, image: d.image || item.image, year: d.year || item.year });
            save(`Atualizou projeto do portfólio ${item.title}`, 'Portfólio', 'Projeto do portfólio atualizado.');
            return;
          }
          state.portfolioProjects = state.portfolioProjects || [];
          state.portfolioProjects.unshift({ id: stamp('PF'), ...d, image: d.image || engine.images.room });
          save(`Adicionou projeto ao portfólio ${d.title}`, 'Portfólio', 'Projeto adicionado ao portfólio.');
        },
      };
    }
    case 'new-content': return {
      title: 'Criar conteúdo', desc: 'Prepare uma publicação para o portal e para o G+ Connect.',
      fields: [required('title', 'Título'), select('kind', 'Tipo', ['Editorial', 'Institucional', 'Destaque', 'Evento', 'Material de apoio']), area('summary', 'Resumo'), text('image', 'Imagem (URL)', { type: 'url' }), select('status', 'Status', ['Rascunho', 'Em revisão', 'Publicado'], 'Em revisão')],
      submit: (d) => { state.contents.unshift({ id: stamp('CNT'), ...d, date: today() }); save(`Criou conteúdo ${d.title}`, 'Conteúdo', 'Conteúdo criado.'); },
    };
    case 'content-review': {
      const item = find(state.contents);
      return item ? {
        title: 'Revisar conteúdo', desc: `Modere a publicação “${item.title}”.`,
        fields: [select('status', 'Status editorial', ['Rascunho', 'Em revisão', 'Agendado', 'Publicado', 'Reprovado'], item.status), area('notes', 'Observação')],
        submit: (d) => { item.status = d.status; item.reviewNotes = d.notes; save(`Moderou conteúdo ${item.title}: ${item.status}`, 'Conteúdo', 'Decisão editorial registrada.'); },
      } : null;
    }
    case 'user-permissions': {
      const user = find(state.users);
      const labels = ['Visualizar dados', 'Criar registros', 'Editar registros', 'Aprovar cadastros', 'Exportar relatórios', 'Gerenciar equipe'];
      return user ? {
        title: 'Permissões do usuário', desc: `Defina o que ${user.name} pode consultar e executar no perfil ${user.role}.`,
        fields: [select('access', 'Nível de acesso', ACCESS, user.access || 'Leitura'), { name: 'permissions', label: 'Permissões específicas', type: 'checks', options: labels, values: user.permissions ?? [labels[0]] }],
        submit: (d) => { user.access = d.access; user.permissions = d.permissions; save(`Atualizou permissões de ${user.name}`, 'Usuários', 'Permissões demonstrativas atualizadas.'); },
      } : null;
    }
    case 'review-professional': {
      const professional = engine.professionals.find((item) => item.id === id) as any;
      return professional ? {
        title: 'Revisar profissional', desc: `Confira os dados de ${professional.name} antes de publicar o perfil.`,
        fields: [select('status', 'Status do cadastro', ['Pendente', 'Aprovado', 'Recusado'], professional.status || (professional.id === engine.professionals[1]?.id ? 'Pendente' : 'Aprovado')), text('cau', 'Registro profissional', { value: professional.cau || 'A confirmar' }), area('notes', 'Observação da revisão')],
        submit: (d) => {
          Object.assign(professional, { status: d.status, cau: d.cau, reviewNotes: d.notes });
          engine.addNotification('Revisão de perfil concluída', `${professional.name}: ${professional.status}.`);
          save(`Revisou perfil de ${professional.name}: ${professional.status}`, 'Profissionais', 'Revisão do profissional salva.');
        },
      } : null;
    }
    case 'partner-detail': {
      const partner = find(state.partners);
      return partner ? {
        title: 'Gerenciar parceiro', desc: `Atualize o cadastro de ${partner.name}.`,
        fields: [required('name', 'Nome', { value: partner.name }), text('category', 'Categoria', { value: partner.category }), select('status', 'Status', ['Pendente', 'Ativo', 'Suspenso'], partner.status), text('contact', 'Contato', { value: partner.contact ?? '' }), text('email', 'E-mail', { type: 'email', value: partner.email ?? '' })],
        submit: (d) => { Object.assign(partner, d); save(`Atualizou parceiro ${partner.name}`, 'Parceiros', 'Cadastro do parceiro atualizado.'); },
      } : null;
    }
    case 'employee-benefit-detail': {
      const benefit = find(state.employeeBenefits);
      return benefit ? {
        title: 'Editar benefício de colaborador', desc: `Atualize ${benefit.name}.`,
        fields: [required('name', 'Nome', { value: benefit.name }), required('partner', 'Parceiro', { value: benefit.partner }), select('category', 'Categoria', BENEFIT_CATEGORIES, benefit.category), text('validity', 'Validade', { value: benefit.validity }), text('limit', 'Limite mensal', { type: 'number', value: String(benefit.limit) }), area('rule', 'Regra', benefit.rule)],
        submit: (d) => { Object.assign(benefit, { ...d, limit: Number(d.limit) || 1 }); save(`Atualizou benefício ${benefit.name}`, 'Benefícios colaborador', 'Benefício atualizado.'); },
      } : null;
    }
    default: return null;
  }
}
