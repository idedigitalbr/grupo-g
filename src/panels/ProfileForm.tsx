import { zodResolver } from '@hookform/resolvers/zod';
import type { ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import GSelect from '../components/GSelect';
import type { Engine } from './engine';

export type ProfileField = {
  name: string;
  label: string;
  value?: string;
  placeholder?: string;
  type?: 'text' | 'email' | 'tel' | 'textarea' | 'number' | 'date' | 'url';
  help?: string;
  options?: string[];
  required?: boolean;
};

export function profileSchema(fields: ProfileField[]) {
  return z.object(Object.fromEntries(fields.map((field) => {
    let schema = z.string().trim();
    if (field.required) schema = schema.min(1, `Preencha ${field.label.toLowerCase()}.`);
    if (field.type === 'email') return [field.name, schema.regex(/^$|^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Informe um e-mail válido.')];
    return [field.name, schema];
  })));
}

/** Formulário de dados dos painéis, salvo em `profileOverrides[type]`. */
export default function ProfileForm({ engine, type, fields, submitLabel, onSave, className = '', header, footer }: { engine: Engine; type: string; fields: ProfileField[]; submitLabel: string; onSave?: (data: Record<string, string>) => void; className?: string; header?: ReactNode; footer?: ReactNode }) {
  const saved = onSave ? {} as Record<string, string> : engine.state.profileOverrides?.[type] ?? {};
  const defaults = Object.fromEntries(fields.map((field) => [field.name, saved[field.name] ?? field.value ?? field.options?.[0] ?? '']));
  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<Record<string, string>>({ resolver: zodResolver(profileSchema(fields)), defaultValues: defaults });

  const onSubmit = handleSubmit((data) => {
    if (onSave) {
      onSave(data);
      reset(defaults);
      return;
    }
    engine.state.profileOverrides = { ...engine.state.profileOverrides, [type]: data };
    engine.addAudit(`Atualizou ${type}`, 'Perfil e configurações');
    engine.commit();
    engine.toast('Informações atualizadas nesta demonstração.');
  });

  return (
    <form className={`panel space-y-4 ${className}`.trim()} onSubmit={onSubmit} noValidate={!footer}>
      {header}
      {fields.map((field) => {
        const id = `${type}-${field.name}`;
        const error = errors[field.name]?.message;
        return (
          <div key={field.name}>
            <label className="field-label" htmlFor={id}>{field.label}{field.required ? ' *' : ''}</label>
            {field.options ? (
              <Controller control={control} name={field.name} render={({ field: control_ }) => <GSelect id={id} value={control_.value} onChange={control_.onChange} options={field.options!.map((item) => ({ value: item, label: item }))} />} />
            ) : field.type === 'textarea' ? (
              <textarea className="input-control" id={id} rows={4} placeholder={field.placeholder} {...register(field.name)} />
            ) : (
              <input className="input-control" id={id} type={field.type ?? 'text'} placeholder={field.placeholder} aria-invalid={error ? true : undefined} {...register(field.name)} />
            )}
            {field.help && <p className="form-help">{field.help}</p>}
            {error && <p className="form-help" role="alert">{error}</p>}
          </div>
        );
      })}
      {footer}
      <button className="pill-btn pill-primary" type="submit">{submitLabel}</button>
    </form>
  );
}
