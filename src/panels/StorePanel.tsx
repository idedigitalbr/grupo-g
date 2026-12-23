import { useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { LoadMoreButton, useLoadMore } from '../pages/LoadMore';
import { assetUrl } from '../pages/useDemoData';
import type { Engine, StoreRecord } from './engine';
import { parseMoney, sortRows, type CrmSort } from './CrmFilters';
import { CrmBar, CrmHead } from './CrmLayout';
import CrmCardDialog from './CrmCardDialog';
import { ReportsPanel, useCrmTab } from './CrmTabs';
import { ContactsTab } from './CrmContacts';
import { saveAfterSale, saveCardNote } from './crmActions';
import { AfterSalesTab } from './CrmAfterSales';
import KanbanBoard, { useKanbanBoard } from './Kanban';
import { LEAD_STAGES, LEAD_TONES, leadBoardId, leadStageName } from './crmStages';
import ProfileForm from './ProfileForm';
import RolePanel, { type ScreenProps } from './RolePanel';
import { ChartPanel } from './shared';
import { Icon, Kpi, PageHeading, Panel, Pill, QuickLink, StatusChip, Table, Validity } from './ui';
import { appHref } from '@/lib/routes';
import { canSaveToDatabase, saveStoreProfile } from '@/api/storeApi';
import { useLiveIdentity } from '@/api/identity';
import { STORE_SEGMENTS } from './onboardingConfig';

const activeStore = (engine: Engine): StoreRecord => engine.stores.find((store) => store.id === engine.state.activeStoreId) ?? engine.stores[0];

const action = (engine: Engine, name: string, label: string, icon = 'plus', variant = 'primary', id?: string) => (
  <Button variant="bare" type="button" className={`pill-btn pill-${variant}`} data-action={name} data-id={id}>{label} <Icon engine={engine} name={icon} /></Button>
);

function Home({ engine }: ScreenProps) {
  const store = activeStore(engine);
  const live = useLiveIdentity(); /* logado numa API de verdade: só números reais, nada ilustrativo */
  const own = engine.state.leads.filter((lead) => lead.store === store.id);
  const activeCampaigns = engine.state.campaigns.filter((item) => item.store === store.id && item.status === 'Ativa').length;
  const publishedItems = engine.state.products.filter((item) => item.store === store.id && item.status === 'Publicado').length;
  const activeCoupons = engine.state.coupons.filter((item) => item.store === store.id && item.status === 'Ativo').length;
  return (
    <>
      <PageHeading title={live ? `Olá, ${store.name}.` : `Olá, ${store.name}. Sua vitrine está em movimento.`} subtitle="Acompanhe contatos, campanhas, pontuação e desempenho da sua loja." action={<Button asChild><a href={appHref('/painel/lojista/vitrine')}>Atualizar vitrine <Icon engine={engine} name="arrow-up-right" /></a></Button>} />
      <div className="store-context-strip"><div><span>LOJA ATIVA</span><strong>{store.name}</strong><small>{store.segment} · Representante: {store.rep}</small></div>{!live && <a href={appHref('/painel/lojista/lojas')}>Trocar loja <Icon engine={engine} name="chevrons-up-down" /></a>}</div>
      {live ? (
        <div className="grid md:grid-cols-4 gap-4">
          <Kpi engine={engine} label="Contatos recebidos" value={String(own.length)} delta="No CRM da loja" icon="users" tone="green" />
          <Kpi engine={engine} label="Itens publicados" value={String(publishedItems)} delta="Na vitrine pública" icon="package" tone="yellow" />
          <Kpi engine={engine} label="Campanhas ativas" value={String(activeCampaigns)} delta="No ar nesta loja" icon="megaphone" tone="plum" />
          <Kpi engine={engine} label="Cupons ativos" value={String(activeCoupons)} delta="Disponíveis para uso" icon="ticket" />
        </div>
      ) : (
        <div className="grid md:grid-cols-4 gap-4">
          <Kpi engine={engine} label="Visualizações" value="1.284" delta="+12% no período" icon="eye" />
          <Kpi engine={engine} label="Contatos recebidos" value={String(own.length)} delta="Leads demonstrativos" icon="users" tone="green" />
          <Kpi engine={engine} label="Solicitações" value="24" delta="Novas oportunidades" icon="file-text" tone="yellow" />
          <Kpi engine={engine} label="Campanhas ativas" value={String(activeCampaigns)} delta="No ar nesta loja" icon="megaphone" tone="plum" />
        </div>
      )}
      <div className="grid xl:grid-cols-[1.15fr_.85fr] gap-5 mt-5">
        <div className="space-y-5">
          <Panel title="Leads recentes" sub="Contatos e oportunidades vinculados à loja" action={<Button asChild variant="outline"><a href={appHref('/painel/lojista/leads')}>Abrir CRM</a></Button>}>
            <div className="activity-list">
              {(live || own.length ? own : engine.state.leads).slice(0, 3).map((lead) => (
                <div className="activity-row" key={lead.id}><span className="activity-icon"><Icon engine={engine} name="user-round" /></span><div><strong>{lead.name}</strong><small>{lead.detail} · {lead.value}</small></div><StatusChip status={lead.stage} /></div>
              ))}
              {live && !own.length && <p className="form-help">Nenhum contato ainda. Quando alguém pedir contato pela sua vitrine, ele aparece aqui.</p>}
            </div>
          </Panel>
          {!live && <ChartPanel title="Desempenho da loja" sub="Visualizações, contatos e campanhas — dados ilustrativos" />}
        </div>
        <div className="space-y-5">
          <Panel title="Ações da loja">
            <div className="quick-links">
              <QuickLink engine={engine} href="/painel/lojista/catalogo" icon="package" label="Gerenciar catálogo" />
              <QuickLink engine={engine} href="/painel/lojista/campanhas" icon="megaphone" label="Criar campanha" />
              <QuickLink engine={engine} href="/painel/lojista/cupons" icon="ticket" label="Gerenciar cupons" />
              <QuickLink engine={engine} href="/painel/lojista/pontuacao" icon="award" label="Lançar pontuação" />
            </div>
          </Panel>
          <div className="store-tip"><strong>Relacionamento também é resultado.</strong><p>Registre as pontuações em dia para manter o histórico e a experiência dos profissionais atualizados.</p><a href={appHref('/painel/lojista/pontuacao')}>Registrar agora <Icon engine={engine} name="arrow-up-right" /></a></div>
        </div>
      </div>
    </>
  );
}

function Stores({ engine }: ScreenProps) {
  const live = useLiveIdentity();
  /* logado de verdade: o lojista só vê a própria loja (o vínculo vem da conta, não de um seletor de exemplo) */
  const pager = useLoadMore(live ? engine.stores.filter((store) => store.id === engine.state.activeStoreId) : engine.stores);
  return (
    <>
      <PageHeading title="Minhas lojas" subtitle="Alterne o contexto de trabalho sem misturar vitrines, pontuações ou leads." />
      {live
        ? <div className="store-context-strip"><div><span>SUA LOJA</span><strong>{live.name}</strong><small>A loja vinculada à sua conta. Para representar outras lojas, fale com a equipe G+.</small></div></div>
        : <div className="store-context-strip"><div><span>REPRESENTAÇÃO MULTILOJA</span><strong>Paulo Lopes · exemplo de acesso</strong><small>O documento do cliente indica Paulo Lopes em Bontempo e Uniflex; Jogi Mutó em Belém Shopping Vidros, GlassSystem e Voraus Door.</small></div><Pill text="Vínculos demonstrativos" kind="info" /></div>}
      <div className="grid-cards-3">
        {pager.shown.map((store) => {
          const selected = store.id === engine.state.activeStoreId;
          return (
            <article className={`store-switch-card card-glow${selected ? ' selected' : ''}`} key={store.id}>
              <img src={assetUrl(store.img)} alt="" />
              <div><span className="eyebrow">{store.segment}</span><h3>{store.name}</h3><p>Representante: {store.rep}</p><small>{selected ? 'Contexto ativo' : 'Contexto demonstrativo'}</small><Button variant="bare" type="button" className={`pill-btn ${selected ? 'pill-dark' : 'pill-outline'} w-full mt-4`} data-action="switch-store" data-id={store.id}>{selected ? 'Loja selecionada' : 'Abrir painel desta loja'}</Button></div>
            </article>
          );
        })}
      </div>
      {pager.hasMore && <LoadMoreButton onClick={pager.more} />}
      <div className="detail-side-note mt-6">Acesso multi-loja deve ser explicitamente vinculado por usuário e organização em produção. O seletor desta demonstração permite visualizar todos os registros.</div>
    </>
  );
}

function Window({ engine }: ScreenProps) {
  const store = activeStore(engine);
  const current = store as unknown as Record<string, string | undefined>;
  const live = canSaveToDatabase();
  const save = async (data: Record<string, string>) => {
    if (live) {
      /* online: grava no banco só o que mudou (o servidor valida de novo e recusa o que não é do lojista) */
      const changed = Object.fromEntries(Object.entries(data).filter(([key, value]) => value !== (current[key] ?? '') && (value !== '' || key === 'instagram' || key === 'contactEmail')));
      if (!Object.keys(changed).length) { engine.toast('Nada mudou para salvar.'); return; }
      try {
        await saveStoreProfile(store.id, changed);
        engine.addAudit(`Atualizou vitrine de ${data.name}`, 'Vitrine');
        engine.toast('Vitrine salva. Ela já aparece para quem visita a loja.');
      } catch (failure) {
        engine.toast(failure instanceof Error ? failure.message : 'Não foi possível salvar a vitrine.', 'error');
      }
      return;
    }
    engine.state.storeOverrides = { ...engine.state.storeOverrides, [store.id]: { name: data.name, segment: data.segment, rep: data.rep, instagram: data.instagram, city: data.city, description: data.description, tagline: data.tagline, whatsapp: data.whatsapp, hours: data.hours, img: data.img || store.img, logo: data.logo || current.logo || '' } };
    engine.addAudit(`Atualizou vitrine de ${data.name}`, 'Vitrine');
    engine.commit();
    engine.toast('Vitrine atualizada neste navegador.');
  };
  return (
    <>
      <PageHeading title="Minha vitrine" subtitle="Edite a apresentação pública da loja associada." action={action(engine, 'open-store-public', 'Ver vitrine pública', 'external-link', 'outline', store.id)} />
      <div className="grid xl:grid-cols-[1fr_.7fr] gap-5">
        <ProfileForm key={`${store.id}-${store.name}-${store.img}-${current.logo ?? ''}-${store.description}`} engine={engine} type="store-profile" submitLabel="Salvar alterações" onSave={save} fields={[
          { name: 'name', label: 'Nome público', value: store.name, required: true },
          { name: 'tagline', label: 'Slogan da loja', value: current.tagline ?? '', placeholder: 'Uma frase curta que resume a loja' },
          { name: 'segment', label: 'Categoria', value: store.segment, options: live ? [...new Set([...STORE_SEGMENTS, store.segment])] : [...new Set(engine.stores.map((item) => item.segment))] },
          { name: 'description', label: 'Sobre a loja', type: 'textarea', value: store.description, help: live ? 'Aparece na aba Sobre da sua vitrine. Mínimo de 40 caracteres.' : undefined },
          { name: 'rep', label: 'Responsável', value: store.rep },
          { name: 'phone', label: 'Telefone ou WhatsApp', type: 'tel', value: current.phone ?? '', placeholder: '(91) 90000-0000' },
          { name: 'whatsapp', label: 'WhatsApp', type: 'tel', value: current.whatsapp ?? '', placeholder: '(91) 90000-0000' },
          { name: 'contactEmail', label: 'E-mail de contato', type: 'email', value: current.contactEmail ?? '' },
          { name: 'instagram', label: 'Instagram', value: store.instagram },
          { name: 'address', label: 'Endereço', value: current.address ?? '', placeholder: 'Rua, número e bairro' },
          { name: 'hours', label: 'Horário de atendimento', value: current.hours ?? '', placeholder: 'Seg a Sex 9h às 18h' },
          { name: 'city', label: 'Cidade', value: store.city },
          { name: 'logo', label: 'Logo da loja', type: 'image', imageKind: 'logo', value: current.logo ?? '', help: 'PNG, JPG ou WebP. Fundo claro funciona melhor.' },
          { name: 'img', label: 'Foto da loja', type: 'image', imageKind: 'photo', value: store.img, help: 'Fachada ou ambiente. Imagem horizontal fica melhor.' },
        ]} />
        <div className="space-y-5">
          <div className="store-live-preview"><img src={assetUrl(store.img)} alt="" /><div><span className="eyebrow">PRÉVIA DA VITRINE</span><h3>{store.name}</h3><p>{store.segment} · {store.city}</p></div></div>
          <Panel title="Checklist de publicação">
            <div className="checklist-rows"><div>Nome e segmento <Pill text="Conferir" kind="warning" /></div><div>Logo e fotos oficiais <Pill text="Pendente" kind="warning" /></div><div>Endereço e contatos <Pill text="Pendente" kind="warning" /></div><div>Produtos e soluções <Pill text="Em andamento" kind="info" /></div><div>Promoções ativas <Pill text="Conferir" kind="warning" /></div></div>
          </Panel>
        </div>
      </div>
    </>
  );
}

function Catalog({ engine }: ScreenProps) {
  const items = engine.state.products.filter((item) => item.store === engine.state.activeStoreId);
  return (
    <>
      <PageHeading title="Catálogo e soluções" subtitle="Cadastre produtos, serviços e soluções para compor sua vitrine." action={action(engine, 'new-product', 'Adicionar item')} />
      <div className="panel"><Table paged headers={['Item', 'Categoria', 'Descrição', 'Status', 'Ação']} rows={items.map((item) => [item.name, item.category, item.description, <StatusChip status={item.status} />, <Button variant="bare" type="button" className="text-link" data-action="edit-product" data-id={item.id}>Editar</Button>])} /></div>
      <div className="detail-side-note mt-5">O G+ funciona como vitrine e origem de contato. Não há carrinho, checkout ou pagamento intermediado nesta proposta.</div>
    </>
  );
}

const LEAD_NEXT: Record<string, string> = { 'Novo contato': 'Fazer o primeiro contato', 'Em atendimento': 'Enviar orçamento', 'Proposta enviada': 'Acompanhar o retorno', 'Em negociação': 'Fechar condições', 'Concluído': 'Pedir avaliação' };
const moneyOf = (value: string) => Number(value.replace(/[^\d,]/g, '').replace(',', '.')) || 0;
const brl = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

function Leads({ engine }: ScreenProps) {
  const [tab, setTab] = useCrmTab();
  const board = useKanbanBoard(leadBoardId(engine.state.activeStoreId), LEAD_STAGES, { label: leadStageName, tones: LEAD_TONES });
  const [query, setQuery] = useState('');
  const [stageFilter, setStageFilter] = useState('Todas');
  const [sort, setSort] = useState<CrmSort>('recentes');
  const [onlyPriced, setOnlyPriced] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const mine = engine.state.leads.filter((lead) => lead.store === engine.state.activeStoreId);
  const needle = query.trim().toLowerCase();
  const filtersActive = stageFilter !== 'Todas' || sort !== 'recentes' || onlyPriced || needle !== '';
  const leads = sortRows(mine.filter((lead) => (stageFilter === 'Todas' || lead.stage === stageFilter) && (!onlyPriced || parseMoney(lead.value) > 0) && (!needle || `${lead.id} ${lead.name} ${lead.detail}`.toLowerCase().includes(needle))), sort);
  const total = (stage?: string) => mine.filter((lead) => !stage || lead.stage === stage).reduce((sum, lead) => sum + moneyOf(lead.value), 0);
  const open = mine.filter((lead) => lead.stage !== 'Concluído');
  const won = mine.filter((lead) => lead.stage === 'Concluído').length;
  const asRow = (lead: (typeof mine)[number]) => ({ id: lead.id, name: lead.name, title: lead.detail, status: lead.stage, value: lead.value });
  const move = (id: string, stage: string) => {
    const lead = engine.state.leads.find((item) => item.id === id);
    if (!lead) return;
    lead.stage = stage;
    engine.addAudit(`Moveu lead ${lead.id} para ${stage}`, 'CRM');
    engine.commit();
    engine.toast('Etapa do lead atualizada.');
  };
  const askReview = (row: { id: string; name: string; title: string }) => saveAfterSale(engine, engine.state.activeStoreId, { ...row, title: mine.find((lead) => lead.id === row.id)?.detail ?? row.title }, engine.state.afterSales?.find((item) => item.refId === row.id), { status: 'Avaliação pedida' }, `Pedido de avaliação enviado a ${row.name}.`);
  const openLead = mine.find((item) => item.id === openId);
  return (
    <>
      <CrmHead
        engine={engine}
        title="CRM"
        kpis={[
          { label: 'Leads abertos', value: String(open.length), icon: 'users' },
          { label: 'Valor no funil', value: brl(open.reduce((sum, lead) => sum + moneyOf(lead.value), 0)), icon: 'wallet' },
          { label: 'Fechados', value: brl(total('Concluído')), icon: 'trending-up' },
          { label: 'Taxa de fechamento', value: mine.length ? `${Math.round((won / mine.length) * 100)}%` : '—', icon: 'chart-no-axes-combined' },
        ]}
        action={action(engine, 'new-lead', 'Registrar contato')}
      />
      <CrmBar
        engine={engine}
        tab={tab}
        onTab={setTab}
        controls={{
          placeholder: 'Contato, número ou descrição', query, onQuery: setQuery, stages: [{ value: 'Todas', label: 'Todas as etapas' }, ...board.stages.map((item) => ({ value: item, label: board.label(item) }))], stage: stageFilter, onStage: setStageFilter,
          sort, onSort: setSort, onlyPriced, onOnlyPriced: setOnlyPriced, onClear: () => { setQuery(''); setStageFilter('Todas'); setSort('recentes'); setOnlyPriced(false); }, active: filtersActive,
        }}
      />
      {tab === 'contatos' && <ContactsTab engine={engine} scope={engine.state.activeStoreId} deals={mine.map((lead) => ({ id: lead.id, name: lead.name, title: lead.detail, status: board.label(lead.stage), value: lead.value }))} />}
      {tab === 'posvenda' && <AfterSalesTab engine={engine} scope={engine.state.activeStoreId} done={mine.filter((lead) => lead.stage === 'Concluído').map((lead) => ({ id: lead.id, name: lead.name, title: lead.detail }))} />}
      {tab === 'relatorios' && <ReportsPanel engine={engine} showValue rows={mine.map(asRow)} stages={board.stages} tones={Object.fromEntries(board.stages.map((stage) => [stage, board.tone(stage)]))} label={board.label} won="Concluído" />}
      {tab === 'funil' && (
        <KanbanBoard
          label="Funil de leads"
          board={board}
          items={leads}
          onOpen={(lead) => setOpenId(lead.id)}
          stageNote={(_, column) => brl(column.reduce((sum, lead) => sum + moneyOf(lead.value), 0))}
          stageOf={(lead) => lead.stage}
          describe={(lead) => ({ name: lead.name, subtitle: lead.detail.split('•')[0].trim(), value: lead.value, date: lead.date ?? '', label: lead.name })}
          onMove={(lead, stage) => { move(lead.id, stage); }}
          emptyText="Nenhum lead nesta etapa."
          addAction="new-lead"
          insertBetween={sort === 'recentes'}
        />
      )}
      <CrmCardDialog engine={engine} card={openLead ? { id: openLead.id, kind: 'Loja', name: openLead.name, title: openLead.name, status: openLead.stage, place: engine.storeName(openLead.store), value: openLead.value, when: openLead.date ?? '', detail: openLead.detail, notes: openLead.notes } : null} stages={board.stages} stageLabel={board.label} nextAction={LEAD_NEXT[openLead?.stage ?? ''] ?? 'Atualizar etapa'} onMove={(card, stage) => { move(card.id, stage); }} onAskReview={askReview} onSaveNote={(card, notes) => saveCardNote(engine, card.id, notes)} onClose={() => setOpenId(null)} />
    </>
  );
}

function Campaigns({ engine }: ScreenProps) {
  const items = engine.state.campaigns.filter((item) => item.store === engine.state.activeStoreId);
  return (
    <>
      <PageHeading title="Campanhas da loja" subtitle="Crie promoções e ações que podem ser distribuídas nos canais do G+." action={action(engine, 'new-campaign', 'Criar campanha')} />
      <div className="grid md:grid-cols-3 gap-4">
        <Kpi engine={engine} label="Campanhas cadastradas" value={String(items.length)} delta="Nesta loja" icon="megaphone" />
        <Kpi engine={engine} label="Alcance demonstrativo" value="1.240" delta="Visualizações de exemplo" icon="eye" tone="green" />
        <Kpi engine={engine} label="Canais conectados" value="03" delta="Portal, Instagram e WhatsApp" icon="share-2" tone="yellow" />
      </div>
      <div className="panel mt-5"><Table paged headers={['Campanha', 'Público', 'Período', 'Canais', 'Status']} rows={items.map((item) => [item.name, item.audience, item.period, (item.channels ?? []).join(' · '), <StatusChip status={item.status} />])} /></div>
      <div className="omni-strip mt-5"><div><strong>Uma campanha, uma mensagem.</strong><p>O cadastro central organiza a versão para portal, Instagram, WhatsApp e e-mail. Publicação real depende de integração e revisão.</p></div><a href={appHref('/painel/admin/crm')}>Ver central omnichannel <Icon engine={engine} name="arrow-up-right" /></a></div>
    </>
  );
}

function Coupons({ engine }: ScreenProps) {
  const items = engine.state.coupons.filter((item) => item.store === engine.state.activeStoreId);
  return (
    <>
      <PageHeading title="Promoções e cupons" subtitle="Crie condições exclusivas, defina validade e acompanhe utilizações." action={action(engine, 'new-store-coupon', 'Novo cupom')} />
      <div className="panel">
        <Table paged headers={['Cupom', 'Código', 'Regra', 'Validade', 'Usos', 'Status', 'Ação']} rows={items.map((item) => [item.name, <code>{item.code}</code>, item.rule, <Validity engine={engine} value={item.validity} />, String(item.uses), <StatusChip status={item.status} />, <Button variant="bare" type="button" className="text-link" data-action="validate-store-coupon" data-id={item.id}>Validar código</Button>])} />
      </div>
      <div className="detail-side-note mt-5">A validação pode ocorrer por QR ou código. Regras de validade, limite de uso e antifraude devem ser configuradas no sistema real.</div>
    </>
  );
}

function Points({ engine }: ScreenProps) {
  const store = activeStore(engine);
  const own = engine.state.points.filter((item) => item.store === store.id);
  const requests = engine.state.pointRequests.filter((item) => item.store === store.id);

  const launch = (data: Record<string, string>) => {
    const points = Number(data.points);
    if (!points || points < 0) { engine.toast('Informe a quantidade de pontos conforme a regra vigente.', 'error'); return; }
    engine.state.points.unshift({ id: `PT-${Date.now().toString().slice(-5)}`, professional: data.professional, store: store.id, amount: data.amount, points, date: data.date || new Date().toLocaleDateString('pt-BR'), status: 'Confirmada' });
    engine.addNotification('Pontuação registrada para o profissional', `${data.professional} recebeu ${points} pontos de ${store.name}.`);
    engine.addNotification('Lançamento confirmado para a loja', `${points} pontos foram registrados por ${store.name}.`);
    engine.addNotification('Novo lançamento para acompanhamento', `${store.name} registrou pontos para ${data.professional}.`);
    engine.addAudit(`Lançou ${points} pontos para ${data.professional}`, 'Pontuação');
    engine.commit();
    engine.toast('Pontuação registrada. Comprovantes e notificações simulados.');
  };

  return (
    <>
      <PageHeading title="Lançamento de pontuação" subtitle="Registre compras e pontuações conforme a regra vigente do programa." action={action(engine, 'point-correction', 'Solicitar correção / estorno', 'rotate-ccw', 'outline')} />
      <div className="grid xl:grid-cols-[.8fr_1fr] gap-5">
        <ProfileForm engine={engine} type="launch-points" submitLabel="Registrar pontuação" onSave={launch}
          header={<div><h2 className="display text-2xl mt-2 text-gplus-plum">Registrar compra</h2><p className="panel-subtitle">A confirmação gera comprovante para a loja, o profissional e a administração.</p></div>}
          footer={<label className="consent-row"><Checkbox required /> Confirmo que os dados do lançamento foram conferidos.</label>}
          fields={[
            { name: 'professional', label: 'Profissional', value: 'Marina Cavalcante', options: engine.professionals.map((item) => item.name) },
            { name: 'amount', label: 'Valor da compra', placeholder: 'R$ 0,00', required: true },
            { name: 'points', label: 'Pontos a lançar', placeholder: 'Conforme regra vigente', type: 'number', required: true, help: 'A conversão de valor em pontos não foi definida nas fontes. Informe o resultado calculado pela regra autorizada.' },
            { name: 'date', label: 'Data da compra', type: 'date' },
            { name: 'reference', label: 'Referência / documento', placeholder: 'Número da nota ou pedido' },
          ]} />
        <div className="space-y-5">
          <Panel title="Últimos lançamentos" sub="Histórico da loja">
            <Table headers={['Registro', 'Profissional', 'Valor', 'Pontos', 'Data', 'Status']} rows={own.map((item) => [item.id, item.professional, item.amount, String(item.points), item.date, <StatusChip status={item.status} />])} />
          </Panel>
          <Panel title="Comprovantes enviados por arquitetos" sub="Solicitações para conferência">
            <Table headers={['Profissional', 'Valor', 'Arquivo', 'Status', 'Ação']} rows={requests.map((item) => [item.professional, item.amount, item.file, <StatusChip status={item.status} />, <Button variant="bare" type="button" className="text-link" data-action="review-point-request" data-id={item.id}>Analisar</Button>])} />
          </Panel>
        </div>
      </div>
      <div className="detail-side-note mt-5">Cada lançamento, correção ou estorno deve gerar aviso para a loja e o profissional. A administração recebe alertas de lojas sem pontuação no período.</div>
    </>
  );
}

function Team({ engine }: ScreenProps) {
  const store = activeStore(engine);
  return (
    <>
      <PageHeading title="Equipe e acessos" subtitle="Gerencie vendedores e representantes vinculados à loja." />
      <div className="panel">
        <Table headers={['Pessoa', 'Papel', 'Lojas vinculadas', 'Permissão', 'Status']} rows={[
          ['Paulo Lopes', 'Representante', 'Bontempo · Uniflex Belém', 'Gestão multi-loja', <Pill text="Ativo" kind="success" />],
          ['Equipe comercial', 'Atendimento', store.name, 'Leads e contatos', <Pill text="Ativo" kind="success" />],
          ['Novo colaborador', 'A convidar', store.name, 'Definir acesso', <Pill text="Convite pendente" kind="warning" />],
        ]} />
        <Button type="button" className="mt-5" data-action="invite-member">Convidar pessoa <Icon engine={engine} name="plus" /></Button>
      </div>
      <div className="detail-side-note mt-5">Vínculos de referência do documento do cliente: Jogi Mutó representa Belém Shopping Vidros, GlassSystem e Voraus Door; Paulo Lopes representa Bontempo e Uniflex Belém. A permissão precisa ser concedida por loja.</div>
    </>
  );
}

function Gamification({ engine }: ScreenProps) {
  const rows: [string, string, string][] = [['Vitrine atualizada', 'Conferir', 'warning'], ['Pontuações lançadas em dia', 'Em acompanhamento', 'info'], ['Campanhas ativas', 'Participando', 'success'], ['Cupons e benefícios', 'Ativo', 'success'], ['Equipe com acesso revisado', 'Pendente', 'warning']];
  return (
    <>
      <PageHeading title="Participação G+" subtitle="Acompanhe a contribuição da loja para o ecossistema e as campanhas." />
      <div className="grid md:grid-cols-3 gap-4">
        <Kpi engine={engine} label="Pontuações registradas" value="24" delta="Neste ciclo demonstrativo" icon="award" />
        <Kpi engine={engine} label="Campanhas participantes" value="03" delta="Ações cadastradas" icon="megaphone" tone="green" />
        <Kpi engine={engine} label="Cupons validados" value="18" delta="Utilizações demonstrativas" icon="ticket" tone="yellow" />
      </div>
      <div className="grid xl:grid-cols-2 gap-5 mt-5">
        <Panel title="Participação da loja" sub="Indicadores de atividade — sem fórmula de premiação definida">
          <div className="participation-list">{rows.map(([label, text, kind]) => <div key={label}><strong>{label}</strong><Pill text={text} kind={kind} /></div>)}</div>
        </Panel>
        <Panel title="Selo de participação">
          <div className="store-seal"><span>G+</span><strong>LOJA ASSOCIADA</strong><small>{activeStore(engine).name}</small></div>
          <p className="text-xs text-gray-500 mt-4">A proposta do Edmundo inclui gamificação inicial para lojistas. A fórmula de pontos, níveis e recompensas deve ser configurada após decisão comercial.</p>
        </Panel>
      </div>
    </>
  );
}

function Indicators({ engine }: ScreenProps) {
  const funnel = [['Novos contatos', '86'], ['Em atendimento', '52'], ['Propostas enviadas', '24'], ['Conversões declaradas', '12']];
  return (
    <>
      <PageHeading title="Indicadores da loja" subtitle="Entenda a visibilidade e a geração de oportunidades da sua empresa." />
      <div className="grid md:grid-cols-4 gap-4">
        <Kpi engine={engine} label="Visualizações" value="1.284" delta="Exemplo" icon="eye" />
        <Kpi engine={engine} label="Contatos" value="86" delta="Exemplo" icon="users" tone="green" />
        <Kpi engine={engine} label="Propostas" value="24" delta="Exemplo" icon="file-check" tone="yellow" />
        <Kpi engine={engine} label="Conversões declaradas" value="12" delta="Não são vendas verificadas" icon="trending-up" tone="plum" />
      </div>
      <div className="grid xl:grid-cols-2 gap-5 mt-5">
        <ChartPanel title="Origem dos contatos" />
        <Panel title="Funil comercial" sub="Dados fictícios"><div className="funnel-list">{funnel.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div></Panel>
      </div>
    </>
  );
}

const screens = { lojas: Stores, vitrine: Window, catalogo: Catalog, leads: Leads, campanhas: Campaigns, cupons: Coupons, pontuacao: Points, equipe: Team, gamificacao: Gamification, indicadores: Indicators };

export default function StorePanel({ ready }: { ready: boolean }) {
  return <RolePanel ready={ready} role="lojista" screens={screens} home={Home} />;
}
