import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { zodResolver } from '@hookform/resolvers/zod';
import type { FormEvent } from 'react';
import { Controller, useForm, type FieldErrors } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import GSelect from '../components/GSelect';
import { assetUrl } from '../pages/useDemoData';
import type { Engine, ProjectDraft } from './engine';
import { Icon, PageHeading } from './ui';
import { appHref } from '@/lib/routes';

const STEPS = [
  ['01', 'Sobre o projeto', 'Identifique o espaço e o contexto.'],
  ['02', 'O que você precisa', 'Detalhe o que deseja realizar.'],
  ['03', 'Para quem enviar', 'Escolha quem receberá a solicitação.'],
];

const TYPES = ['Interiores residenciais', 'Arquitetura residencial', 'Reforma', 'Projeto comercial', 'Consultoria', 'Paisagismo', 'Outro'];
const LOCATIONS = ['Belém · PA', 'Ananindeua · PA', 'Marituba · PA', 'Outra localidade'];
const STAGES = ['Ideia inicial', 'Em planejamento', 'Projeto em andamento', 'Reforma em andamento'];
const NEEDS = ['Projeto completo', 'Consultoria', 'Reforma e execução', 'Mobiliário e marcenaria', 'Iluminação', 'Revestimentos e acabamentos', 'Paisagismo', 'Outro'];
const BUDGETS = ['Ainda não definida', 'Até R$ 10 mil', 'R$ 10 mil a R$ 30 mil', 'R$ 30 mil a R$ 60 mil', 'R$ 60 mil a R$ 100 mil', 'Acima de R$ 100 mil'];

/** Briefing em 3 etapas: cada etapa valida só os seus campos (`STEP_FIELDS`). */
export const projectSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome do projeto.'),
  type: z.string(),
  location: z.string(),
  stage: z.string(),
  description: z.string(),
  need: z.string(),
  budget: z.string(),
  deadline: z.string(),
  size: z.string(),
  references: z.string(),
  recipients: z.array(z.string()).min(1, 'Selecione pelo menos um profissional.'),
  consent: z.boolean().refine(Boolean, 'É necessário autorizar o compartilhamento com os profissionais selecionados.'),
});
type ProjectValues = z.infer<typeof projectSchema>;

const STEP_FIELDS: (keyof ProjectValues)[][] = [
  ['name', 'type', 'location', 'stage', 'description'],
  ['need', 'budget', 'deadline', 'size', 'references'],
  ['recipients', 'consent'],
];

function Problem({ errors, name }: { errors: FieldErrors<ProjectValues>; name: keyof ProjectValues }) {
  const message = errors[name]?.message as string | undefined;
  return message ? <p className="form-help" role="alert">{message}</p> : null;
}

/** Grava o projeto e uma oportunidade para cada profissional escolhido. */
export function submitProject(engine: Engine, draft: ProjectDraft, now = Date.now()) {
  const { state } = engine;
  const recipients = draft.recipients ?? [];
  const id = `PRJ-${String(now).slice(-4)}`;
  const title = draft.name || 'Novo projeto';
  const detail = draft.description || draft.references;
  state.projects.unshift({ id, name: title, type: draft.type || 'Projeto', date: new Date(now).toLocaleDateString('pt-BR'), status: 'Aguardando propostas', recipients: recipients.length, description: detail || 'Briefing enviado pelo Meu Projeto G+', professional: 'A definir', location: draft.location || 'Belém · PA', budget: draft.budget || 'A definir', professionalIds: [...recipients] });
  recipients.forEach((professionalId, index) => {
    const professional = engine.professionals.find((item) => item.id === professionalId);
    state.opportunities.unshift({ id: `OP-${String(now + index).slice(-4)}`, title, client: 'Mariana Costa', location: draft.location || 'Belém · PA', budget: draft.budget || 'A definir', date: 'Agora', status: 'Nova', detail: detail || 'Solicitação enviada pelo Meu Projeto G+.', professional: professional?.name || 'Profissional', projectId: id, professionalId });
  });
  engine.addNotification('Solicitação enviada', `${title} foi compartilhado com ${recipients.length} profissional(is).`);
  engine.addAudit(`Criou projeto ${id}`, 'Meu Projeto G+');
  state.projectDraft = {};
  state.projectStep = 1;
}

export default function ProjectWizard({ engine }: { engine: Engine }) {
  const navigate = useNavigate();
  const step = engine.state.projectStep || 1;
  const draft = engine.state.projectDraft || {};
  const { register, control, handleSubmit, trigger, getValues, formState: { errors } } = useForm<ProjectValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: draft.name || '', type: draft.type || TYPES[0], location: draft.location || LOCATIONS[0], stage: draft.stage || STAGES[0], description: draft.description || '',
      need: draft.need || NEEDS[0], budget: draft.budget || BUDGETS[0], deadline: draft.deadline || '', size: draft.size || '', references: draft.references || '',
      recipients: draft.recipients || [], consent: Boolean(draft.consent),
    },
  });

  const goToStep = (next: number) => {
    engine.state.projectDraft = { ...engine.state.projectDraft, ...getValues() };
    engine.state.projectStep = Math.min(3, Math.max(1, next));
    engine.commit();
  };

  const submit = handleSubmit((values) => {
    submitProject(engine, values);
    engine.commit();
    engine.toast('Projeto criado e solicitações encaminhadas.');
    navigate('/painel/cliente/projetos');
  }, (problems) => {
    const first = problems.recipients?.message || problems.consent?.message || problems.name?.message;
    if (first) engine.toast(String(first), 'error');
  });

  const next = async () => { if (await trigger(STEP_FIELDS[step - 1])) goToStep(step + 1); };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (step < 3) { event.preventDefault(); void next(); return; }
    void submit(event);
  };

  const select = (label: string, name: 'type' | 'location' | 'stage' | 'need' | 'budget', options: string[]) => (
    <div>
      <Label htmlFor={`wizard-${name}`}>{label}</Label>
      <Controller control={control} name={name} render={({ field }) => <GSelect id={`wizard-${name}`} name={name} value={field.value} onChange={field.onChange} options={options.map((item) => ({ value: item, label: item }))} />} />
    </div>
  );
  const text = (label: string, name: 'name' | 'deadline' | 'size', placeholder: string, mandatory = false) => (
    <div>
      <Label htmlFor={`wizard-${name}`}>{label}{mandatory ? ' *' : ''}</Label>
      <Input id={`wizard-${name}`} placeholder={placeholder} aria-invalid={Boolean(errors[name])} {...register(name)} />
      <Problem errors={errors} name={name} />
    </div>
  );
  const area = (label: string, name: 'description' | 'references', placeholder: string) => (
    <div>
      <Label htmlFor={`wizard-${name}`}>{label}</Label>
      <Textarea id={`wizard-${name}`} rows={4} placeholder={placeholder} {...register(name)} />
    </div>
  );

  return (
    <>
      <PageHeading title="Criar Meu Projeto G+" subtitle="Conte o que você está planejando. Você poderá revisar antes de enviar." action={<Button asChild variant="outline"><a href={appHref('/painel/cliente/projetos')}>Voltar aos projetos</a></Button>} />
      <div className="wizard-layout">
        <aside className="wizard-aside">
          
          <h2>Uma boa ideia merece boas conexões.</h2>
          <p>Organize seu briefing para que os profissionais entendam sua necessidade.</p>
          <div className="wizard-steps">
            {STEPS.map(([number, title, hint], index) => (
              <div key={number} className={`wizard-step${step === index + 1 ? ' active' : step > index + 1 ? ' done' : ''}`}>
                <span>{step > index + 1 ? '✓' : number}</span><div><strong>{title}</strong><small>{hint}</small></div>
              </div>
            ))}
          </div>
        </aside>
        <form key={step} className="wizard-form" onSubmit={onSubmit} noValidate>
          <div className="wizard-form-head"><span>ETAPA {step} DE 3</span><strong>{STEPS[step - 1][1]}</strong></div>
          {step === 1 && (
            <>
              <div className="form-grid">
                {text('Nome do projeto', 'name', 'Ex.: Apartamento no Umarizal', true)}
                {select('Tipo de projeto', 'type', TYPES)}
                {select('Onde será realizado?', 'location', LOCATIONS)}
                {select('Etapa atual', 'stage', STAGES)}
              </div>
              {area('Conte um pouco sobre o espaço', 'description', 'O que existe hoje e o que você imagina transformar?')}
            </>
          )}
          {step === 2 && (
            <>
              <div className="form-grid">
                {select('Principal necessidade', 'need', NEEDS)}
                {select('Faixa de investimento', 'budget', BUDGETS)}
                {text('Prazo desejado', 'deadline', 'Ex.: próximos 3 meses')}
                {text('Tamanho aproximado', 'size', 'Ex.: 90 m²')}
              </div>
              {area('Referências e observações', 'references', 'Estilo, materiais, necessidades e referências que ajudam a entender seu projeto.')}
            </>
          )}
          {step === 3 && (
            <>
              <div className="form-help-box">Selecione os profissionais que poderão receber o briefing. O compartilhamento é limitado aos destinatários escolhidos.</div>
              <Controller control={control} name="recipients" render={({ field }) => (
                <div className="recipient-list">
                  {engine.professionals.slice(0, 4).map((professional) => (
                    <label className="recipient-option" key={professional.id}>
                      <Checkbox
                        name="recipients"
                        value={professional.id}
                        checked={field.value.includes(professional.id)}
                        onCheckedChange={(checked) => field.onChange(checked === true ? [...field.value, professional.id] : field.value.filter((id) => id !== professional.id))}
                      />
                      <img src={assetUrl(professional.img)} alt="" />
                      <span><strong>{professional.name}</strong><small>{professional.specialty}</small></span>
                      <span className="recipient-stars">{professional.stars} ★</span>
                    </label>
                  ))}
                </div>
              )} />
              <Problem errors={errors} name="recipients" />
              <label className="consent-row"><Controller control={control} name="consent" render={({ field }) => <Checkbox name="consent" checked={field.value} onCheckedChange={(value) => field.onChange(value === true)} />} /> Autorizo o compartilhamento deste briefing com os profissionais selecionados para que possam responder à solicitação.</label>
              <Problem errors={errors} name="consent" />
              <div className="detail-side-note">A contratação e a negociação acontecem diretamente entre cliente e profissional. O G+ organiza a conexão e o acompanhamento.</div>
            </>
          )}
          <div className="wizard-actions">
            {step > 1 && <Button variant="outline" type="button" onClick={() => goToStep(step - 1)}>Voltar</Button>}
            <span className="flex-1" />
            {step < 3
              ? <Button key="next" type="button" onClick={next}>Continuar <Icon engine={engine} name="arrow-right" /></Button>
              : <Button key="send" type="submit">Revisar e enviar solicitação <Icon engine={engine} name="send" /></Button>}
          </div>
        </form>
      </div>
    </>
  );
}