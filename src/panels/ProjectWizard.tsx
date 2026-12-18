import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import GSelect from '../components/GSelect';
import { assetUrl } from '../pages/useLegacyData';
import type { Engine, ProjectDraft } from './engine';
import { Icon, PageHeading } from './ui';

const STEPS = [
  ['01', 'Sobre o projeto', 'Identifique o espaço e o contexto.'],
  ['02', 'O que você precisa', 'Detalhe o que deseja realizar.'],
  ['03', 'Para quem enviar', 'Escolha quem receberá a solicitação.'],
];

function readForm(form: HTMLFormElement): ProjectDraft {
  const data = new FormData(form);
  const draft: Record<string, unknown> = Object.fromEntries(data.entries());
  if (form.querySelector('[name="recipients"]')) draft.recipients = data.getAll('recipients');
  return draft as ProjectDraft;
}

/** Grava o projeto e uma oportunidade para cada profissional escolhido. */
export function submitProject(engine: Engine, draft: ProjectDraft, now = Date.now()) {
  const { state } = engine;
  const recipients = draft.recipients ?? [];
  const id = `PRJ-${String(now).slice(-4)}`;
  const title = draft.name || 'Novo projeto';
  const detail = draft.description || draft.references;
  state.projects.unshift({ id, name: title, type: draft.type || 'Projeto', date: new Date(now).toLocaleDateString('pt-BR'), status: 'Aguardando propostas', recipients: recipients.length, description: detail || 'Briefing enviado pelo Meu Projeto G+', professional: 'A definir' });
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
  const formRef = useRef<HTMLFormElement>(null);
  const [, setVersion] = useState(0);
  const step = engine.state.projectStep || 1;
  const draft = engine.state.projectDraft || {};

  const goToStep = (next: number) => {
    const form = formRef.current;
    engine.state.projectDraft = { ...engine.state.projectDraft, ...(form ? readForm(form) : {}) };
    engine.state.projectStep = Math.min(3, Math.max(1, next));
    engine.commit();
    setVersion((value) => value + 1);
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (step < 3) { goToStep(step + 1); return; }
    const full = { ...engine.state.projectDraft, ...readForm(event.currentTarget) };
    if (!full.recipients?.length) { engine.toast('Selecione pelo menos um profissional.', 'error'); return; }
    if (!full.consent) { engine.toast('É necessário autorizar o compartilhamento com os profissionais selecionados.', 'error'); return; }
    submitProject(engine, full);
    engine.commit();
    engine.toast('Projeto criado e solicitações encaminhadas.');
    navigate('/cliente/projetos');
  };

  const next = () => { if (formRef.current?.reportValidity()) goToStep(step + 1); };

  const select = (label: string, name: keyof ProjectDraft & string, options: string[], value: string) => (
    <div>
      <Label htmlFor={`wizard-${name}`}>{label}</Label>
      <GSelect id={`wizard-${name}`} name={name} defaultValue={value} options={options.map((item) => ({ value: item, label: item }))} />
    </div>
  );
  const text = (label: string, name: 'name' | 'deadline' | 'size', placeholder: string, required = false) => (
    <div>
      <Label htmlFor={`wizard-${name}`}>{label}{required ? ' *' : ''}</Label>
      <Input id={`wizard-${name}`} name={name} placeholder={placeholder} defaultValue={draft[name] || ''} required={required} />
    </div>
  );
  const area = (label: string, name: 'description' | 'references', placeholder: string) => (
    <div>
      <Label htmlFor={`wizard-${name}`}>{label}</Label>
      <Textarea id={`wizard-${name}`} name={name} rows={4} placeholder={placeholder} defaultValue={draft[name] || ''} />
    </div>
  );

  return (
    <>
      <PageHeading title="Criar Meu Projeto G+" subtitle="Conte o que você está planejando. Você poderá revisar antes de enviar." action={<Button asChild variant="outline"><a href="#/cliente/projetos">Voltar aos projetos</a></Button>} />
      <div className="wizard-layout">
        <aside className="wizard-aside">
          <span className="section-kicker">MEU PROJETO G+</span>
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
        <form key={step} ref={formRef} className="wizard-form" onSubmit={onSubmit}>
          <div className="wizard-form-head"><span>ETAPA {step} DE 3</span><strong>{STEPS[step - 1][1]}</strong></div>
          {step === 1 && (
            <>
              <div className="form-grid">
                {text('Nome do projeto', 'name', 'Ex.: Apartamento no Umarizal', true)}
                {select('Tipo de projeto', 'type', ['Interiores residenciais', 'Arquitetura residencial', 'Reforma', 'Projeto comercial', 'Consultoria', 'Paisagismo', 'Outro'], draft.type || 'Interiores residenciais')}
                {select('Onde será realizado?', 'location', ['Belém · PA', 'Ananindeua · PA', 'Marituba · PA', 'Outra localidade'], draft.location || 'Belém · PA')}
                {select('Etapa atual', 'stage', ['Ideia inicial', 'Em planejamento', 'Projeto em andamento', 'Reforma em andamento'], draft.stage || 'Ideia inicial')}
              </div>
              {area('Conte um pouco sobre o espaço', 'description', 'O que existe hoje e o que você imagina transformar?')}
            </>
          )}
          {step === 2 && (
            <>
              <div className="form-grid">
                {select('Principal necessidade', 'need', ['Projeto completo', 'Consultoria', 'Reforma e execução', 'Mobiliário e marcenaria', 'Iluminação', 'Revestimentos e acabamentos', 'Paisagismo', 'Outro'], draft.need || 'Projeto completo')}
                {select('Faixa de investimento', 'budget', ['Ainda não definida', 'Até R$ 10 mil', 'R$ 10 mil a R$ 30 mil', 'R$ 30 mil a R$ 60 mil', 'R$ 60 mil a R$ 100 mil', 'Acima de R$ 100 mil'], draft.budget || 'Ainda não definida')}
                {text('Prazo desejado', 'deadline', 'Ex.: próximos 3 meses')}
                {text('Tamanho aproximado', 'size', 'Ex.: 90 m²')}
              </div>
              {area('Referências e observações', 'references', 'Estilo, materiais, necessidades e referências que ajudam a entender seu projeto.')}
            </>
          )}
          {step === 3 && (
            <>
              <div className="form-help-box">Selecione os profissionais que poderão receber o briefing. O compartilhamento é limitado aos destinatários escolhidos.</div>
              <div className="recipient-list">
                {engine.professionals.slice(0, 4).map((professional) => (
                  <label className="recipient-option" key={professional.id}>
                    <Checkbox name="recipients" value={professional.id} defaultChecked={draft.recipients?.includes(professional.id)} />
                    <img src={assetUrl(professional.img)} alt="" />
                    <span><strong>{professional.name}</strong><small>{professional.specialty}</small></span>
                    <span className="recipient-stars">{professional.stars} ★</span>
                  </label>
                ))}
              </div>
              <label className="consent-row"><Checkbox name="consent" defaultChecked={Boolean(draft.consent)} /> Autorizo o compartilhamento deste briefing com os profissionais selecionados para que possam responder à solicitação.</label>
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
