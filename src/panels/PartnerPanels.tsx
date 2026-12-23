import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import GSelect from '../components/GSelect';
import { LoadMoreButton, useLoadMore } from '../pages/LoadMore';
import { assetUrl } from '../pages/useDemoData';
import ProfileForm from './ProfileForm';
import RolePanel, { type ScreenProps } from './RolePanel';
import { EmptyState, Icon, Kpi, PageHeading, Panel, Pill, QuickLink, StatusChip, Table, Validity } from './ui';
import { appHref } from '@/lib/routes';
import { useOwnRegistration, saveOwnRegistration, type OwnRegistration } from '@/api/ownRegistration';
import { OFFER_MONTHS, OFFER_MONTHS_LABEL, PARTNER_CATEGORIES } from './onboardingConfig';
import type { Engine } from './engine';

/* ---------------- Parceiro ---------------- */

function PartnerHome({ engine }: ScreenProps) {
  return (
    <>
      <PageHeading title="Bem-vindo ao Clube de Parceiros G+" subtitle="Gerencie suas vantagens e valide os códigos apresentados pelos participantes." action={<Button asChild><a href={appHref('/painel/parceiro/resgates')}>Validar cupom <Icon engine={engine} name="scan-line" /></a></Button>} />
      <div className="grid md:grid-cols-3 gap-4">
        <Kpi engine={engine} label="Vantagens ativas" value={String(engine.state.benefits.length)} delta="Disponíveis na rede" icon="gift" />
        <Kpi engine={engine} label="Resgates demonstrativos" value="56" delta="No período" icon="ticket" tone="green" />
        <Kpi engine={engine} label="Validações pendentes" value="02" delta="Acompanhar códigos" icon="qr-code" tone="yellow" />
      </div>
      <div className="grid xl:grid-cols-[1fr_.8fr] gap-5 mt-5">
        <Panel title="Suas vantagens" sub="Benefícios vinculados ao seu estabelecimento" action={<Button asChild variant="outline"><a href={appHref('/painel/parceiro/beneficios')}>Gerenciar vantagens</a></Button>}>
          <div className="activity-list">
            {engine.state.benefits.slice(0, 3).map((item) => (
              <div className="activity-row" key={item.id}><img className="mini-avatar" src={assetUrl(item.img)} alt="" /><div><strong>{item.name}</strong><small>{item.category}</small><Validity engine={engine} value={item.validity} /></div><Pill text="Ativo" kind="success" /></div>
            ))}
          </div>
        </Panel>
        <Panel title="Validar no balcão" sub="O atendente pode consultar o código sem entrar no painel">
          <div className="validation-callout"><span><Icon engine={engine} name="scan-line" className="w-8 h-8" /></span><h3>Validação simples e segura</h3><p>Consulte o código temporário, confira validade e limite de uso e registre o resgate.</p><Button asChild className="w-full"><a href={appHref('/painel/parceiro/resgates')}>Abrir validador</a></Button></div>
        </Panel>
      </div>
    </>
  );
}

function PartnerBenefits({ engine }: ScreenProps) {
  const rows = [...engine.state.benefits, ...engine.state.employeeBenefits].map((item) => [
    item.name, item.category, item.stars ? `A partir de ${item.stars} estrela(s)` : 'Colaboradores elegíveis', <Validity engine={engine} value={item.validity} />,
    String(engine.state.redemptions.filter((entry) => entry.benefit === item.id).length), <Pill text="Ativo" kind="success" />,
  ]);
  return (
    <>
      <PageHeading title="Minhas vantagens" subtitle="Cadastre e atualize os benefícios que seu estabelecimento oferece." action={<Button type="button" data-action="new-benefit">Cadastrar vantagem <Icon engine={engine} name="plus" /></Button>} />
      <div className="panel"><Table paged headers={['Benefício', 'Categoria', 'Elegibilidade', 'Validade', 'Resgates', 'Status']} rows={rows} /></div>
    </>
  );
}

const validateSchema = z.object({ partner: z.string().min(1), code: z.string().trim().min(1, 'Informe o código.') });

function Redemptions({ engine }: ScreenProps) {
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const { register, control, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(validateSchema), defaultValues: { partner: 'Café Exemplo', code: '' } });
  const submit = handleSubmit(({ partner, code }) => setResult(engine.validateBenefitCode(code, partner)));
  return (
    <>
      <PageHeading title="Validação de cupons" subtitle="Consulte códigos temporários apresentados pelos participantes." action={<Button type="button" variant="outline" data-action="open-public-validator">Abrir validador público <Icon engine={engine} name="external-link" /></Button>} />
      <div className="grid xl:grid-cols-[.8fr_1fr] gap-5">
        <form className="panel space-y-4" onSubmit={submit} noValidate>
          <h2 className="display text-2xl text-gplus-plum">Conferir código</h2>
          <div><Label htmlFor="partner-name">Estabelecimento</Label><Controller control={control} name="partner" render={({ field }) => <GSelect id="partner-name" value={field.value} onChange={field.onChange} options={engine.state.partners.map((item) => ({ value: item.name, label: item.name }))} />} /></div>
          <div><Label htmlFor="partner-code">Código do benefício *</Label><Input id="partner-code" placeholder="Ex.: GP-7K4P2" {...register('code')} />{errors.code && <p className="form-help" role="alert">{errors.code.message}</p>}</div>
          <Button type="submit">Validar agora <Icon engine={engine} name="scan-line" /></Button>
          <div aria-live="polite">{result && <div className={`validation-result ${result.ok ? 'valid' : 'invalid'}`}><Icon engine={engine} name={result.ok ? 'check-circle-2' : 'alert-circle'} /><strong>{result.message}</strong></div>}</div>
        </form>
        <Panel title="Últimos resgates" sub="Histórico demonstrativo">
          <Table headers={['Código', 'Benefício', 'Participante', 'Data', 'Status']} rows={engine.state.redemptions.map((item) => [item.code, item.benefitName, item.professional, item.date, <StatusChip status={item.status} />])} />
        </Panel>
      </div>
      <div className="detail-side-note mt-5">O código é temporário e expira após 15 minutos. No protótipo, o QR é apenas ilustrativo e a validação acontece pelo código textual.</div>
    </>
  );
}

function Reports({ engine }: ScreenProps) {
  return (
    <>
      <PageHeading title="Relatórios do parceiro" subtitle="Acompanhe a utilização das vantagens disponibilizadas." />
      <div className="grid md:grid-cols-3 gap-4">
        <Kpi engine={engine} label="Benefícios publicados" value={String(engine.state.benefits.length)} delta="Exemplo" icon="gift" />
        <Kpi engine={engine} label="Resgates registrados" value={String(engine.state.redemptions.length)} delta="Neste navegador" icon="ticket" tone="green" />
        <Kpi engine={engine} label="Taxa de utilização" value="68%" delta="Estimativa ilustrativa" icon="chart-no-axes-combined" tone="yellow" />
      </div>
      <div className="panel mt-5">
        <Table paged headers={['Benefício', 'Categoria', 'Resgates demonstrativos', 'Validade']} rows={engine.state.benefits.map((item) => [item.name, item.category, String(engine.state.redemptions.filter((entry) => entry.benefit === item.id).length), <Validity engine={engine} value={item.validity} />])} />
        <Button type="button" variant="outline" className="mt-5" data-action="export-redemptions">Exportar relatório CSV <Icon engine={engine} name="download" /></Button>
      </div>
    </>
  );
}

/** Salva só o que mudou no cadastro próprio (o servidor valida de novo e recusa o que não é do dono). */
async function saveChanged(engine: Engine, reg: OwnRegistration, data: Record<string, string>, optional: string[], label: string) {
  const current = reg.record ?? {};
  const changed = Object.fromEntries(Object.entries(data).filter(([key, value]) => value !== String(current[key] ?? '') && (value !== '' || optional.includes(key))));
  if (!Object.keys(changed).length) { engine.toast('Nada mudou para salvar.'); return; }
  try {
    await saveOwnRegistration(reg.collection, reg.slug, changed);
    reg.reload();
    engine.addAudit(`Atualizou ${label}`, 'Perfil e configurações');
    engine.toast('Cadastro salvo no banco.');
  } catch (failure) {
    engine.toast(failure instanceof Error ? failure.message : 'Não foi possível salvar.', 'error');
  }
}

function PartnerProfile({ engine }: ScreenProps) {
  const reg = useOwnRegistration('partners');
  if (!reg.slug) {
    return (
      <>
        <PageHeading title="Perfil do parceiro" subtitle="Atualize os dados de identificação e contato do estabelecimento." />
        <ProfileForm engine={engine} type="partner-profile" submitLabel="Salvar perfil" className="max-w-2xl" fields={[
          { name: 'name', label: 'Nome do estabelecimento', value: 'Parceiro Exemplo', required: true },
          { name: 'category', label: 'Categoria', value: 'Cafeteria' },
          { name: 'address', label: 'Endereço', value: 'A confirmar' },
          { name: 'contact', label: 'Contato responsável' },
          { name: 'whatsapp', label: 'WhatsApp', type: 'tel', placeholder: '(91) 99999-9999' },
        ]} />
      </>
    );
  }
  if (reg.loading || !reg.record) return <p role="status">{reg.error || 'Carregando o cadastro…'}</p>;
  const r = reg.record as Record<string, string>;
  return (
    <>
      <PageHeading title="Perfil do parceiro" subtitle="Atualize os dados do estabelecimento e a vantagem que ele oferece." action={<StatusChip status={r.status ?? 'Em análise'} />} />
      <ProfileForm key={`${reg.slug}-${(r._meta as unknown as { updatedAt?: string } | undefined)?.updatedAt ?? ''}`} engine={engine} type="partner-profile" submitLabel="Salvar alterações" className="max-w-2xl" onSave={(data) => saveChanged(engine, reg, data, ['contactEmail', 'instagram'], `cadastro de ${r.name}`)} fields={[
        { name: 'name', label: 'Nome do estabelecimento', value: r.name, required: true },
        { name: 'category', label: 'Categoria', value: r.category, options: [...new Set([...PARTNER_CATEGORIES, r.category].filter(Boolean))] },
        { name: 'description', label: 'Sobre o estabelecimento', type: 'textarea', value: r.description ?? '', help: 'Mínimo de 40 caracteres.' },
        { name: 'rep', label: 'Responsável', value: r.rep ?? '' },
        { name: 'phone', label: 'Telefone ou WhatsApp', type: 'tel', value: r.phone ?? '', placeholder: '(91) 90000-0000' },
        { name: 'contactEmail', label: 'E-mail de contato', type: 'email', value: r.contactEmail ?? '' },
        { name: 'instagram', label: 'Instagram', value: r.instagram ?? '' },
        { name: 'address', label: 'Endereço', value: r.address ?? '', placeholder: 'Rua, número e bairro' },
        { name: 'place', label: 'Cidade e estado', value: r.place ?? '', placeholder: 'Belém · PA', help: 'No formato Cidade · UF.' },
        { name: 'logo', label: 'Logo', type: 'image', imageKind: 'logo', value: r.logo ?? '', help: 'PNG, JPG ou WebP. Fundo claro funciona melhor.' },
        { name: 'img', label: 'Foto do estabelecimento', type: 'image', imageKind: 'photo', value: r.img ?? '', help: 'Fachada ou ambiente. Imagem horizontal fica melhor.' },
        { name: 'offerName', label: 'Vantagem oferecida', value: r.offerName ?? '' },
        { name: 'offerRule', label: 'Regra de uso da vantagem', type: 'textarea', value: r.offerRule ?? '' },
        { name: 'offerMonths', label: 'Validade da vantagem', value: r.offerMonths ?? '12', options: OFFER_MONTHS, optionLabels: OFFER_MONTHS_LABEL },
      ]} />
    </>
  );
}

/* ---------------- Colaborador ---------------- */

function EmployeeHome({ engine }: ScreenProps) {
  return (
    <>
      <PageHeading title="Seus benefícios estão aqui" subtitle="Consulte vantagens de educação, saúde, gastronomia e serviços parceiros." action={<Button asChild><a href={appHref('/painel/colaborador/beneficios')}>Explorar benefícios <Icon engine={engine} name="arrow-up-right" /></a></Button>} />
      <div className="grid md:grid-cols-3 gap-4">
        <Kpi engine={engine} label="Benefícios disponíveis" value={String(engine.state.employeeBenefits.length)} delta="Conforme vínculo empresarial" icon="gift" />
        <Kpi engine={engine} label="Vouchers utilizados" value={String(engine.state.redemptions.filter((item) => item.audience === 'Colaborador').length)} delta="Histórico demonstrativo" icon="ticket" tone="green" />
        <Kpi engine={engine} label="Vínculo" value="A confirmar" delta="Elegibilidade depende da empresa" icon="building-2" tone="yellow" />
      </div>
      <div className="grid xl:grid-cols-[1fr_.8fr] gap-5 mt-5">
        <Panel title="Vantagens para colaboradores" sub="Educação, saúde, gastronomia e serviços" action={<Button asChild variant="outline"><a href={appHref('/painel/colaborador/beneficios')}>Ver todas</a></Button>}>
          <div className="activity-list">
            {engine.state.employeeBenefits.slice(0, 3).map((item) => (
              <div className="activity-row" key={item.id}><span className="activity-icon"><Icon engine={engine} name="gift" /></span><div><strong>{item.name}</strong><small>{item.partner} · {item.category}</small></div><Pill text="Disponível" kind="success" /></div>
            ))}
          </div>
        </Panel>
        <Panel title="Elegibilidade">
          <div className="detail-side-note">O acesso do colaborador depende de vínculo com uma empresa participante, regras de elegibilidade e limites definidos no Motor de Regras. O protótipo não verifica vínculo real.</div>
          <div className="quick-links mt-3"><QuickLink engine={engine} href="/painel/colaborador/voucher" icon="qr-code" label="Meus vouchers" /><QuickLink engine={engine} href="/painel/colaborador/perfil" icon="user-round" label="Meu cadastro" /></div>
        </Panel>
      </div>
    </>
  );
}

function EmployeeBenefits({ engine }: ScreenProps) {
  const pager = useLoadMore(engine.state.employeeBenefits);
  return (
    <>
      <PageHeading title="Benefícios para colaboradores" subtitle="Vantagens em educação, saúde, gastronomia e serviços parceiros." />
      <div className="grid-cards-3">
        {pager.shown.map((item) => (
          <article className="benefit-card card-glow" key={item.id}>
            <img src={assetUrl(item.img)} alt="" />
            <div className="benefit-card-body">
              <div className="flex justify-between"><Pill text={item.category} kind="info" /><Pill text="Elegibilidade por vínculo" /></div>
              <h3>{item.name}</h3><p>{item.partner}</p><div className="benefit-rule">{item.rule}</div>
              <Validity engine={engine} value={item.validity} /><small>Limite: {item.limit} por mês</small>
              <Button type="button" className="w-full mt-4" data-action="activate-employee-benefit" data-id={item.id}>Ativar vantagem</Button>
            </div>
          </article>
        ))}
      </div>
      {pager.hasMore && <LoadMoreButton onClick={pager.more} />}
      <div className="detail-side-note mt-6">Benefícios para colaboradores são um subperfil do ecossistema. A elegibilidade real depende de validação do vínculo e das regras definidas pela empresa participante.</div>
    </>
  );
}

function Voucher({ engine }: ScreenProps) {
  const [now] = useState(() => Date.now());
  const voucher = engine.state.activeEmployeeVoucher;
  if (!voucher) {
    return (
      <>
        <PageHeading title="Meu voucher" subtitle="Ative uma vantagem para gerar um código temporário." />
        <EmptyState engine={engine} title="Nenhum voucher ativo" copy="Escolha um benefício disponível." action={<Button asChild><a href={appHref('/painel/colaborador/beneficios')}>Ver benefícios</a></Button>} />
      </>
    );
  }
  const expired = now > voucher.expiresAt;
  return (
    <>
      <PageHeading title="Voucher do colaborador" subtitle="Apresente o código ao parceiro dentro do prazo de validade." />
      <div className="coupon-active-layout">
        <div className="coupon-pass">
          <div className="coupon-pass-head"><span>G+ BENEFÍCIOS</span><Pill text={expired ? 'Expirado' : voucher.used ? 'Utilizado' : 'Ativo'} kind={expired || voucher.used ? 'danger' : 'success'} /></div>
          <div className="coupon-pass-body">
            <span className="eyebrow">{voucher.partner}</span><h2>{voucher.name}</h2><p>{voucher.rule}</p><div className="coupon-code">{voucher.code}</div>
            <div className="qr-grid">{Array.from({ length: 81 }, (_, i) => <i key={i} className={(i * 7 + (i % 5) * 3 + Math.floor(i / 9) * 11) % 13 < 6 ? 'dark' : 'light'} />)}</div>
            <small>QR ilustrativo · validação por código</small>
          </div>
          <div className="coupon-pass-foot"><span>Voucher temporário</span><strong>Expira às {new Date(voucher.expiresAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</strong></div>
        </div>
        <div className="panel">
          <h2 className="panel-title">Como utilizar</h2><p className="panel-subtitle mt-2">A validação verifica parceiro, validade, limite de uso e elegibilidade demonstrativa.</p>
          <div className="detail-side-note mt-5">O voucher é válido por 15 minutos. O vínculo empresarial e a autorização de uso não são verificados por servidor neste protótipo.</div>
          <Button type="button" variant="outline" className="w-full mt-5" data-action="clear-employee-voucher">Encerrar voucher</Button>
        </div>
      </div>
    </>
  );
}

function EmployeeProfile({ engine }: ScreenProps) {
  const reg = useOwnRegistration('employees');
  if (!reg.slug) {
    return (
      <>
        <PageHeading title="Meu cadastro de colaborador" subtitle="Atualize seus dados e confirme a empresa vinculada." />
        <ProfileForm engine={engine} type="employee-profile" submitLabel="Salvar cadastro" className="max-w-2xl" fields={[
          { name: 'name', label: 'Nome completo', value: 'Colaborador Exemplo', required: true },
          { name: 'email', label: 'E-mail corporativo', type: 'email', placeholder: 'nome@empresa.com', required: true },
          { name: 'company', label: 'Empresa vinculada', value: 'A confirmar' },
          { name: 'employeeId', label: 'Matrícula / identificador', placeholder: 'Identificador interno' },
        ]} />
      </>
    );
  }
  if (reg.loading || !reg.record) return <p role="status">{reg.error || 'Carregando o cadastro…'}</p>;
  const r = reg.record as Record<string, string>;
  return (
    <>
      <PageHeading title="Meu cadastro de colaborador" subtitle="Atualize seus dados. A equipe G+ confere o vínculo com a empresa." action={<StatusChip status={r.status ?? 'Em análise'} />} />
      <ProfileForm key={`${reg.slug}-${(r._meta as unknown as { updatedAt?: string } | undefined)?.updatedAt ?? ''}`} engine={engine} type="employee-profile" submitLabel="Salvar cadastro" className="max-w-2xl" onSave={(data) => saveChanged(engine, reg, data, ['employeeId'], `cadastro de ${r.name}`)} fields={[
        { name: 'name', label: 'Nome completo', value: r.name, required: true },
        { name: 'company', label: 'Empresa vinculada', value: r.company ?? '', required: true },
        { name: 'jobTitle', label: 'Cargo ou setor', value: r.jobTitle ?? '' },
        { name: 'corporateEmail', label: 'E-mail corporativo', type: 'email', value: r.corporateEmail ?? '', required: true },
        { name: 'phone', label: 'Telefone ou WhatsApp', type: 'tel', value: r.phone ?? '', placeholder: '(91) 90000-0000' },
        { name: 'employeeId', label: 'Matrícula / identificador', value: r.employeeId ?? '', placeholder: 'Identificador interno' },
      ]} />
    </>
  );
}

const partnerScreens = { beneficios: PartnerBenefits, resgates: Redemptions, relatorios: Reports, perfil: PartnerProfile };
const employeeScreens = { beneficios: EmployeeBenefits, voucher: Voucher, perfil: EmployeeProfile };

export function PartnerPanel({ ready }: { ready: boolean }) {
  return <RolePanel ready={ready} role="parceiro" screens={partnerScreens} home={PartnerHome} />;
}

export function EmployeePanel({ ready }: { ready: boolean }) {
  return <RolePanel ready={ready} role="colaborador" screens={employeeScreens} home={EmployeeHome} />;
}
