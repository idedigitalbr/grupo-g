import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, ImagePlus } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm, type Resolver } from 'react-hook-form';
import { ApiError, ApiUnavailableError, hydrateFromApi, useSession } from '../api';
import GSelect from '../components/GSelect';
import { IMAGE_ACCEPT, ImageError, prepareImage, type ImageKind } from '../lib/prepareImage';
import { COPY, SCHEMAS, STEPS, emptyValues, type FieldDef, type OnboardingType } from './onboardingConfig';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- os campos mudam conforme o tipo de conta
type Values = Record<string, any>;

const IMAGE_FIELDS = new Set(['logo', 'img', 'cover']);
const draftKey = (userId: string) => `gplus-onboarding-v1:${userId}`;

/** Rascunho no navegador: guarda só texto (as fotos ficam de fora para não estourar o armazenamento). */
function loadDraft(userId: string): { values: Values; step: number } | null {
  try {
    const raw = window.localStorage.getItem(draftKey(userId));
    return raw ? JSON.parse(raw) as { values: Values; step: number } : null;
  } catch {
    return null;
  }
}

function ImageField({ field, value, error, onChange, onBusy }: { field: FieldDef; value: string; error?: string; onChange: (next: string) => void; onBusy: (busy: boolean) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const kind: ImageKind = field.imageKind ?? 'photo';

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    onBusy(true);
    setProblem('');
    try {
      onChange(await prepareImage(file, kind));
    } catch (failure) {
      setProblem(failure instanceof ImageError ? failure.message : 'Não foi possível usar essa imagem. Tente outra.');
    } finally {
      setBusy(false);
      onBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  return <div className={`onb-image onb-image--${kind}`}>
    <Label htmlFor={`onb-${field.name}`}>{field.label} *</Label>
    <div className="onb-image-row">
      <div className={`onb-image-preview${value ? ' has-image' : ''}`} aria-hidden={!value}>
        {value ? <img src={value} alt={`Prévia: ${field.label}`} /> : <ImagePlus size={26} strokeWidth={1.5} aria-hidden="true" />}
      </div>
      <div className="onb-image-actions">
        <Button type="button" variant="outline" disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Preparando…' : value ? 'Trocar imagem' : 'Escolher imagem'}</Button>
        {field.help && <p className="form-help">{field.help}</p>}
      </div>
    </div>
    <input ref={input} id={`onb-${field.name}`} className="onb-file" type="file" accept={IMAGE_ACCEPT} onChange={(event) => void pick(event.target.files?.[0])} tabIndex={-1} aria-label={field.label} />
    {(problem || error) && <p className="form-help onb-error" role="alert">{problem || error}</p>}
  </div>;
}

const DONE_TEXT: Record<OnboardingType, string> = {
  LOJISTA: 'Sua loja já está na vitrine com o selo Verificado.',
  ARQUITETO: 'Seu perfil já está na vitrine com o selo Verificado.',
  PARCEIRO: 'A equipe G+ vai analisar o cadastro do seu estabelecimento. Quando for aprovado, o painel de parceiro abre e a sua vantagem entra no Clube.',
  COLABORADOR: 'A equipe G+ vai conferir o seu vínculo com a empresa. Quando for aprovado, os benefícios para colaboradores são liberados.',
};

/** Janela de passo a passo do primeiro acesso. Não fecha: o painel só abre depois de concluir. */
export default function OnboardingModal({ type }: { type: OnboardingType }) {
  const user = useSession((state) => state.user);
  const completeOnboarding = useSession((state) => state.completeOnboarding);
  const refreshUser = useSession((state) => state.refreshUser);
  const logout = useSession((state) => state.logout);
  const userId = user?.id ?? 'anon';
  const steps = STEPS[type];
  const last = steps.length; // o passo "Revisão" vem depois dos campos
  const copy = COPY[type];
  /* parceiro e colaborador esperam a aprovação da equipe G+ */
  const review = type === 'PARCEIRO' || type === 'COLABORADOR';

  const draft = useMemo(() => loadDraft(userId), [userId]);
  const [step, setStep] = useState(Math.min(draft?.step ?? 0, last));
  const [state, setState] = useState<'form' | 'sending' | 'done'>('form');
  const [error, setError] = useState('');
  /* quantas fotos ainda estão sendo preparadas ou enviadas: os botões esperam */
  const [uploading, setUploading] = useState(0);
  const body = useRef<HTMLDivElement>(null);

  const { register, control, trigger, getValues, watch, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(SCHEMAS[type]) as unknown as Resolver<Values>,
    defaultValues: { ...emptyValues(type, user?.name ?? ''), ...(draft?.values ?? {}) },
    mode: 'onTouched',
  });

  useEffect(() => {
    const subscription = watch((values) => {
      const text = Object.fromEntries(Object.entries(values).filter(([key]) => !IMAGE_FIELDS.has(key)));
      try { window.localStorage.setItem(draftKey(userId), JSON.stringify({ values: text, step })); } catch { /* sem armazenamento: segue sem rascunho */ }
    });
    return () => subscription.unsubscribe();
  }, [watch, userId, step]);

  useEffect(() => { if (body.current) body.current.scrollTop = 0; }, [step]);

  const current = steps[step];
  const next = async () => {
    const ok = await trigger(current.fields.map((field) => field.name), { shouldFocus: true });
    if (ok) setStep(step + 1);
  };

  const finish = async () => {
    setError('');
    const everything = steps.flatMap((item) => item.fields.map((field) => field.name));
    if (!(await trigger(everything))) {
      const firstBad = steps.findIndex((item) => item.fields.some((field) => errors[field.name]));
      setStep(firstBad >= 0 ? firstBad : 0);
      return;
    }
    setState('sending');
    try {
      await completeOnboarding(getValues());
      try { window.localStorage.removeItem(draftKey(userId)); } catch { /* ok */ }
      void hydrateFromApi({ fresh: false }).catch(() => undefined);
      setState('done');
    } catch (failure) {
      setState('form');
      if (failure instanceof ApiUnavailableError) setError('Não foi possível falar com o servidor agora. Tente de novo em instantes.');
      else setError(failure instanceof ApiError ? failure.message : 'Não foi possível concluir. Tente de novo.');
    }
  };

  const label = (field: FieldDef) => {
    const value = String(getValues(field.name) ?? '');
    return field.type === 'image' ? (value ? 'Enviada' : '—') : (field.optionLabels?.[value] ?? value) || '—';
  };

  const renderField = (field: FieldDef) => {
    const id = `onb-${field.name}`;
    const error_ = errors[field.name]?.message as string | undefined;
    let node;
    if (field.type === 'image') {
      node = <Controller control={control} name={field.name} render={({ field: bound }) => <ImageField field={field} value={String(bound.value ?? '')} error={error_} onBusy={(on) => setUploading((count) => Math.max(0, count + (on ? 1 : -1)))} onChange={(next) => { bound.onChange(next); void trigger(field.name); }} />} />;
    } else if (field.type === 'select') {
      node = <>
        <Label htmlFor={id}>{field.label}{field.optional ? '' : ' *'}</Label>
        <Controller control={control} name={field.name} render={({ field: bound }) => <GSelect id={id} ariaLabel={field.label} value={String(bound.value ?? '')} onChange={(next) => { bound.onChange(next); void trigger(field.name); }} options={[{ value: '', label: field.placeholder ?? 'Escolha' }, ...(field.options ?? []).map((item) => ({ value: item, label: field.optionLabels?.[item] ?? item }))]} />} />
        {error_ && <p className="form-help onb-error" role="alert">{error_}</p>}
      </>;
    } else {
      node = <>
        <Label htmlFor={id}>{field.label}{field.optional ? ' (opcional)' : ' *'}</Label>
        {field.type === 'textarea'
          ? <Textarea id={id} rows={4} placeholder={field.placeholder} aria-invalid={error_ ? true : undefined} {...register(field.name)} />
          : <Input id={id} type={field.type} placeholder={field.placeholder} autoComplete="off" aria-invalid={error_ ? true : undefined} {...register(field.name)} />}
        {field.help && !error_ && <p className="form-help">{field.help}</p>}
        {error_ && <p className="form-help onb-error" role="alert">{error_}</p>}
      </>;
    }
    return <div key={field.name} className={`onb-field${field.half ? ' is-half' : ''}`}>{node}</div>;
  };

  const percent = state === 'done' ? 100 : Math.round(((step + 1) / (last + 1)) * 100);

  return (
    <Dialog open>
      <DialogContent
        className="onb-card"
        aria-describedby="onb-sub"
        onEscapeKeyDown={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        {state === 'done' ? (
          <div className="onb-done" data-testid="onboarding-done">
            <span className="onb-done-icon" aria-hidden="true"><Check size={30} strokeWidth={2.2} /></span>
            <DialogTitle className="onb-title">{review ? 'Cadastro enviado!' : 'Cadastro concluído!'}</DialogTitle>
            <DialogDescription id="onb-sub" className="onb-sub">{DONE_TEXT[type]}</DialogDescription>
            <Button type="button" className="onb-primary" onClick={() => void refreshUser()}>{review ? 'Ver a situação do cadastro ↗' : 'Ir para o meu painel ↗'}</Button>
          </div>
        ) : <>
          <header className="onb-head">
            <p className="onb-kicker">Primeiro acesso</p>
            <DialogTitle className="onb-title">{copy.title}</DialogTitle>
            <DialogDescription id="onb-sub" className="onb-sub">{copy.subtitle}</DialogDescription>
            <div className="onb-progress" role="progressbar" aria-label="Progresso do cadastro" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
              <span style={{ width: `${percent}%` }} />
            </div>
            <ol className="onb-steps" aria-label="Passos">
              {[...steps.map((item) => item.title), 'Revisão'].map((title, index) => <li key={title} className={index === step ? 'is-current' : index < step ? 'is-done' : ''} aria-current={index === step ? 'step' : undefined}>
                <span className="onb-step-dot">{index < step ? <Check size={12} strokeWidth={3} aria-hidden="true" /> : index + 1}</span>
                <span className="onb-step-name">{title}</span>
              </li>)}
            </ol>
          </header>

          <div className="onb-body" ref={body}>
            {step < last ? <>
              <p className="onb-step-title">Passo {step + 1} de {last + 1}: {current.title}</p>
              <p className="onb-hint">{current.hint}</p>
              <div className="onb-grid">{current.fields.map(renderField)}</div>
            </> : <>
              <p className="onb-step-title">Passo {last + 1} de {last + 1}: Revisão</p>
              <p className="onb-hint">{copy.review}. Você poderá editar tudo depois, pelo painel.</p>
              <div className="onb-review">
                {steps.map((item, index) => <section key={item.id}>
                  <div className="onb-review-head"><strong>{item.title}</strong><Button type="button" variant="link" onClick={() => setStep(index)}>Editar</Button></div>
                  <dl>
                    {item.fields.filter((field) => field.type !== 'image').map((field) => <div key={field.name}><dt>{field.label}</dt><dd>{label(field)}</dd></div>)}
                  </dl>
                  {item.fields.some((field) => field.type === 'image') && <div className="onb-review-images">
                    {item.fields.filter((field) => field.type === 'image').map((field) => {
                      const src = String(getValues(field.name) ?? '');
                      return <figure key={field.name}>{src ? <img src={src} alt={field.label} /> : <span>—</span>}<figcaption>{field.label}</figcaption></figure>;
                    })}
                  </div>}
                </section>)}
              </div>
            </>}
            {error && <p className="onb-error onb-error-box" role="alert">{error}</p>}
          </div>

          <footer className="onb-foot">
            <Button type="button" variant="link" className="onb-leave" onClick={() => void logout()}>Sair da conta</Button>
            <div className="onb-nav">
              {step > 0 && <Button type="button" variant="outline" disabled={state === 'sending'} onClick={() => setStep(step - 1)}>Voltar</Button>}
              {step < last
                ? <Button type="button" className="onb-primary" disabled={uploading > 0} onClick={() => void next()}>{uploading > 0 ? 'Enviando imagem…' : 'Continuar →'}</Button>
                : <Button type="button" className="onb-primary" disabled={state === 'sending' || uploading > 0} onClick={() => void finish()}>{state === 'sending' ? 'Enviando…' : review ? 'Enviar cadastro ↗' : 'Concluir cadastro ↗'}</Button>}
            </div>
          </footer>
        </>}
      </DialogContent>
    </Dialog>
  );
}
