import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm, type Resolver } from 'react-hook-form';
import { z } from 'zod';
import { ApiError, ApiUnavailableError } from '../api';
import { saveOwnProfessional, type OwnProfessional } from '../api/ownProfile';
import GSelect from '../components/GSelect';
import { appHref } from '@/lib/routes';
import { toast } from './demoEngine';
import ImagePicker from './ImagePicker';
import { PROFESSIONAL_ROLES, PROFESSIONAL_SPECIALTIES, UFS } from './onboardingConfig';
import './profile-editor.css';

/** Um serviço por linha: "Título — descrição curta" (o traço e a descrição são opcionais). */
const servicesOf = (text: string): { title: string; note: string }[] =>
  text.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
    const [title, ...rest] = line.split(/\s+[—–-]\s+/);
    return { title: title.trim().slice(0, 80), note: rest.join(' — ').trim().slice(0, 200) };
  });
const servicesText = (list: unknown): string => (Array.isArray(list) ? list : []).map((item: { title?: string; note?: string }) => (item.note ? `${item.title} — ${item.note}` : item.title)).join('\n');

const schema = z.object({
  name: z.string().trim().min(2, 'Informe o nome.').max(80, 'O nome passou de 80 caracteres.'),
  role: z.string().min(1, 'Escolha a formação.'),
  specialty: z.string().trim().min(2, 'Informe ao menos uma especialidade.').max(140, 'Passou de 140 caracteres.'),
  description: z.string().trim().min(40, 'O texto sobre você precisa ter pelo menos 40 caracteres.').max(600, 'O texto passou de 600 caracteres.'),
  about: z.string().trim().max(1500, 'A história passou de 1500 caracteres.'),
  servicesText: z.string().max(2400, 'A lista de serviços ficou longa demais.').refine((v) => servicesOf(v).length <= 12, 'No máximo 12 serviços.'),
  city: z.string().trim().min(2, 'Informe a cidade.').max(60),
  uf: z.string().min(2, 'Escolha o estado.'),
  phone: z.string().trim().refine((v) => v === '' || (v.replace(/\D/g, '').length >= 10 && v.replace(/\D/g, '').length <= 13), 'Informe o telefone com DDD.'),
  contactEmail: z.string().trim().regex(/^$|^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Informe um e-mail válido.'),
  instagram: z.string().trim().regex(/^$|^@?[\w.]{1,30}$/, 'Instagram inválido (ex.: @meuperfil).'),
  cau: z.string().trim().min(2, 'Informe o registro profissional.').max(60),
  img: z.string().min(1, 'Envie a sua foto.'),
  cover: z.string().min(1, 'Envie a foto de capa.'),
});
type Values = z.infer<typeof schema>;

const splitPlace = (place: string): { city: string; uf: string } => {
  const [city = '', uf = ''] = String(place ?? '').split(' · ');
  return { city: city.trim(), uf: (UFS as string[]).includes(uf.trim()) ? uf.trim() : '' };
};
const parts = (value: string) => value.split(/\s*[,·]\s*/).map((item) => item.trim()).filter(Boolean);

/** Editor do perfil público do arquiteto: grava no banco e o diretório e o perfil público mudam na hora. */
export default function ProfessionalProfileEditor({ own }: { own: OwnProfessional }) {
  const { record } = own;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const defaults: Values = {
    name: record.name ?? '', role: record.role ?? PROFESSIONAL_ROLES[0], specialty: record.specialty ?? '', description: record.description ?? '',
    about: record.about ?? '', servicesText: servicesText(record.services),
    ...splitPlace(record.place), phone: record.phone ?? '', contactEmail: record.contactEmail ?? '', instagram: record.instagram ?? '',
    cau: record.cau ?? '', img: record.img ?? '', cover: record.cover ?? '',
  };
  const { register, control, handleSubmit, watch, setValue, reset, formState: { errors, isDirty } } = useForm<Values>({ resolver: zodResolver(schema) as unknown as Resolver<Values>, defaultValues: defaults, mode: 'onTouched' });
  const specialty = watch('specialty');
  const roles = (PROFESSIONAL_ROLES as string[]).includes(defaults.role) ? PROFESSIONAL_ROLES : [defaults.role, ...PROFESSIONAL_ROLES];

  const toggle = (item: string) => {
    const list = parts(specialty);
    setValue('specialty', (list.includes(item) ? list.filter((value) => value !== item) : [...list, item]).join(', '), { shouldDirty: true, shouldValidate: true });
  };

  const onSubmit = handleSubmit(async (values) => {
    setError('');
    setSaving(true);
    try {
      await saveOwnProfessional(own.slug, {
        name: values.name, role: values.role, specialty: parts(values.specialty).join(', '), description: values.description,
        about: values.about, services: servicesOf(values.servicesText),
        place: `${values.city} · ${values.uf}`, phone: values.phone, contactEmail: values.contactEmail, instagram: values.instagram,
        cau: values.cau, img: values.img, cover: values.cover,
      });
      reset(values);
      toast('Perfil salvo. A mudança já aparece no diretório e no seu perfil público.');
    } catch (failure) {
      const message = failure instanceof ApiUnavailableError ? 'Sem conexão com o servidor. Tente de novo em instantes.' : failure instanceof ApiError ? failure.message : 'Não foi possível salvar agora.';
      setError(message);
      toast(message, 'error');
    } finally {
      setSaving(false);
    }
  });

  const field = (name: keyof Values, label: string, props: { type?: string; placeholder?: string; half?: boolean } = {}) => (
    <div className={`pe-field${props.half ? ' is-half' : ''}`}>
      <Label htmlFor={`pe-${name}`}>{label}</Label>
      <Input id={`pe-${name}`} type={props.type ?? 'text'} placeholder={props.placeholder} aria-invalid={errors[name] ? true : undefined} {...register(name)} />
      {errors[name] && <p className="form-help onb-error" role="alert">{errors[name]?.message}</p>}
    </div>
  );

  return (
    <form className="panel pe-form" onSubmit={onSubmit} noValidate data-testid="professional-profile-editor">
      <div className="pe-images">
        <Controller control={control} name="img" render={({ field: f }) => <ImagePicker id="pe-img" label="Sua foto" value={f.value} help="Aparece no diretório e no topo do perfil." onChange={(url) => f.onChange(url)} />} />
        <Controller control={control} name="cover" render={({ field: f }) => <ImagePicker id="pe-cover" label="Foto de capa" value={f.value} help="Imagem larga, no fundo do topo do perfil." onChange={(url) => f.onChange(url)} />} />
      </div>
      {(errors.img || errors.cover) && <p className="form-help onb-error" role="alert">{errors.img?.message ?? errors.cover?.message}</p>}

      <div className="pe-grid">
        {field('name', 'Nome')}
        <div className="pe-field">
          <Label htmlFor="pe-role">Formação</Label>
          <Controller control={control} name="role" render={({ field: f }) => <GSelect id="pe-role" value={f.value} onChange={f.onChange} options={roles.map((item) => ({ value: item, label: item }))} />} />
        </div>
        {field('cau', 'Registro profissional (CAU, CREA…)', { placeholder: 'CAU A123456-7' })}
        {field('instagram', 'Instagram', { placeholder: '@seuusuario' })}
        <div className="pe-field is-wide">
          <Label htmlFor="pe-specialty">Especialidades</Label>
          <Input id="pe-specialty" placeholder="Interiores, Residencial" aria-invalid={errors.specialty ? true : undefined} {...register('specialty')} />
          <div className="pe-chips" role="group" aria-label="Sugestões de especialidade">
            {PROFESSIONAL_SPECIALTIES.map((item) => <button type="button" key={item} className={`pe-chip${parts(specialty).includes(item) ? ' on' : ''}`} aria-pressed={parts(specialty).includes(item)} onClick={() => toggle(item)}>{item}</button>)}
          </div>
          {errors.specialty && <p className="form-help onb-error" role="alert">{errors.specialty.message}</p>}
        </div>
        <div className="pe-field is-wide">
          <Label htmlFor="pe-description">Sobre você</Label>
          <Textarea id="pe-description" rows={5} aria-invalid={errors.description ? true : undefined} {...register('description')} />
          {errors.description && <p className="form-help onb-error" role="alert">{errors.description.message}</p>}
        </div>
        <div className="pe-field is-wide">
          <Label htmlFor="pe-about">Sua história e forma de trabalhar</Label>
          <Textarea id="pe-about" rows={6} placeholder="Conte como você trabalha, o que valoriza e como é o atendimento." aria-invalid={errors.about ? true : undefined} {...register('about')} />
          {errors.about && <p className="form-help onb-error" role="alert">{errors.about.message}</p>}
        </div>
        <div className="pe-field is-wide">
          <Label htmlFor="pe-services">Serviços (um por linha)</Label>
          <Textarea id="pe-services" rows={6} placeholder="Projeto de interiores — layout, materiais e iluminação" aria-invalid={errors.servicesText ? true : undefined} {...register('servicesText')} />
          <p className="form-help">Use “Título — descrição curta”. Até 12 serviços; aparecem na aba Serviços do seu perfil.</p>
          {errors.servicesText && <p className="form-help onb-error" role="alert">{errors.servicesText.message}</p>}
        </div>
        {field('city', 'Cidade', { half: true })}
        <div className="pe-field is-half">
          <Label htmlFor="pe-uf">Estado</Label>
          <Controller control={control} name="uf" render={({ field: f }) => <GSelect id="pe-uf" value={f.value} onChange={f.onChange} options={[{ value: '', label: 'Escolha' }, ...UFS.map((item) => ({ value: item, label: item }))]} />} />
          {errors.uf && <p className="form-help onb-error" role="alert">{errors.uf.message}</p>}
        </div>
        {field('phone', 'Telefone / WhatsApp', { type: 'tel', placeholder: '(91) 99999-0000', half: true })}
        {field('contactEmail', 'E-mail de contato', { type: 'email', half: true })}
      </div>

      {error && <p className="form-help onb-error-box onb-error" role="alert">{error}</p>}
      <div className="pe-actions">
        <Button type="submit" disabled={saving || !isDirty}>{saving ? 'Salvando…' : 'Salvar perfil'}</Button>
        <Button asChild variant="outline"><a href={appHref(`/profissionais/${own.slug}`)}>Ver meu perfil público</a></Button>
        {!isDirty && !saving && <span className="form-help">Nenhuma alteração para salvar.</span>}
      </div>
    </form>
  );
}
