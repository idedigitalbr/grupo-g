import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ReactNode } from 'react';
import { Controller, useForm, type Resolver } from 'react-hook-form';
import { z } from 'zod';
import { Checkbox } from '@/components/ui/checkbox';
import GSelect from '../components/GSelect';
import type { Engine } from './engine';
import ImageUploadField from './ImageUploadField';

export type ProfileField = {
  name: string;
  label: string;
  value?: string;
  placeholder?: string;
  type?: 'text' | 'email' | 'tel' | 'textarea' | 'number' | 'date' | 'url' | 'checks' | 'image';
  /** No tipo image: logo (quadrado, fundo claro) ou foto (horizontal). */
  imageKind?: 'logo' | 'photo';
  /** Opções já marcadas, no tipo `checks`. */
  values?: string[];
  help?: string;
  options?: string[];
  /** Nome mostrado de cada opção, quando diferente do valor salvo. */
  optionLabels?: Record<string, string>;
  required?: boolean;
};

export function profileSchema(fields: ProfileField[]) {
  return z.object(Object.fromEntries(fields.map((field): [string, z.ZodType] => {
    if (field.type === 'checks') return [field.name, z.array(z.string())];
    let schema = z.string().trim();
    if (field.required) schema = schema.min(1, `Preencha ${field.label.toLowerCase()}.`);
    if (field.type === 'email') return [field.name, schema.regex(/^$|^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Informe um e-mail válido.')];
    return [field.name, schema];
  })));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- os campos são definidos em tempo de execução
type FormValues = Record<string, any>;

/** Formulário de dados dos painéis, salvo em `profileOverrides[type]`. */
export default function ProfileForm({ engine, type, fields, submitLabel, onSave, className = '', formClass, header, footer, actions }: { engine: Engine; type: string; fields: ProfileField[]; submitLabel?: string; onSave?: (data: FormValues) => void; className?: string; formClass?: string; header?: ReactNode; footer?: ReactNode; actions?: ReactNode }) {
  const saved = onSave ? {} as Record<string, string> : engine.state.profileOverrides?.[type] ?? {};
  const defaults: FormValues = Object.fromEntries(fields.map((field) => [field.name, field.type === 'checks' ? field.values ?? [] : saved[field.name] ?? field.value ?? field.options?.[0] ?? '']));
  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({ resolver: zodResolver(profileSchema(fields)) as unknown as Resolver<FormValues>, defaultValues: defaults });

  const onSubmit = handleSubmit((data) => {
    if (onSave) {
      onSave(data);
      reset(defaults);
      return;
    }
    engine.state.profileOverrides = { ...engine.state.profileOverrides, [type]: data as Record<string, string> };
    engine.addAudit(`Atualizou ${type}`, 'Perfil e configurações');
    engine.commit();
    engine.toast('Informações atualizadas nesta demonstração.');
  });

  return (
    <form className={formClass ?? `panel space-y-4 ${className}`.trim()} onSubmit={onSubmit} noValidate={!footer}>
      {header}
      {fields.map((field) => {
        const id = `${type}-${field.name}`;
        const error = errors[field.name]?.message as string | undefined;
        if (field.type === 'checks') {
          return (
            <fieldset key={field.name}>
              <legend className="field-label">{field.label}</legend>
              <Controller control={control} name={field.name} render={({ field: group }) => (
                <div className="check-grid">
                  {field.options?.map((item) => {
                    const selected = group.value as string[];
                    return <label key={item}><Checkbox checked={selected.includes(item)} onCheckedChange={(on) => group.onChange(on ? [...selected, item] : selected.filter((value) => value !== item))} /> {item}</label>;
                  })}
                </div>
              )} />
            </fieldset>
          );
        }
        if (field.type === 'image') {
          return (
            <Controller key={field.name} control={control} name={field.name} render={({ field: image }) => (
              <ImageUploadField id={id} label={field.label} required={field.required} kind={field.imageKind} help={field.help} value={String(image.value ?? '')} onChange={image.onChange} error={error} />
            )} />
          );
        }
        return (
          <div key={field.name}>
            <Label htmlFor={id}>{field.label}{field.required ? ' *' : ''}</Label>
            {field.options ? (
              <Controller control={control} name={field.name} render={({ field: control_ }) => <GSelect id={id} value={String(control_.value)} onChange={control_.onChange} options={field.options!.map((item) => ({ value: item, label: field.optionLabels?.[item] ?? item }))} />} />
            ) : field.type === 'textarea' ? (
              <Textarea id={id} rows={4} placeholder={field.placeholder} {...register(field.name)} />
            ) : (
              <Input id={id} type={field.type ?? 'text'} placeholder={field.placeholder} aria-invalid={error ? true : undefined} {...register(field.name)} />
            )}
            {field.help && <p className="form-help">{field.help}</p>}
            {error && <p className="form-help" role="alert">{error}</p>}
          </div>
        );
      })}
      {footer}
      {actions ?? <Button type="submit">{submitLabel}</Button>}
    </form>
  );
}
