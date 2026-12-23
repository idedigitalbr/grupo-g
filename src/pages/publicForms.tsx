import { Checkbox } from '@/components/ui/checkbox';
/* eslint-disable @typescript-eslint/no-explicit-any -- registros de demonstração, sem esquema fixo até o backend existir */
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, type FieldErrors } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import GSelect from '../components/GSelect';
import type { Engine } from '../panels/engine';

/* Formulários públicos: contato e pedido de orçamento. Nada é enviado para fora do navegador. */

const required = (message: string) => z.string().trim().min(1, message);
const consent = z.boolean().refine(Boolean, 'Marque a autorização para continuar.');

export const contactSchema = z.object({
  name: required('Informe seu nome.'),
  email: z.string().trim().regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Informe um e-mail válido.'),
  subject: z.string(),
  message: required('Escreva sua mensagem.'),
  consent,
});

export const quoteSchema = z.object({
  name: required('Informe seu nome.'),
  contact: required('Informe um e-mail ou telefone.'),
  message: required('Descreva o que precisa.'),
  consent,
});

const SUBJECTS = ['Dúvida geral', 'Suporte', 'Quero associar minha loja', 'Cadastro profissional', 'Privacidade'];

export function registerSupport(engine: Engine, data: Omit<z.infer<typeof contactSchema>, 'consent'>) {
  const state = engine.state as any;
  state.supportRequests = state.supportRequests || [];
  state.supportRequests.unshift({ ...data, id: `SUP-${Date.now()}`, status: 'Recebida' });
  engine.addAudit('Solicitação de suporte registrada', 'Suporte');
}

/** Um pedido (e um lead) para cada loja dos itens selecionados. */
export function registerQuote(engine: Engine, data: { name: string; contact: string; message: string }, items: { id: string; name: string; store: string }[]) {
  const state = engine.state as any;
  const stores = [...new Set(items.map((item) => item.store))];
  state.quoteRequests = state.quoteRequests || [];
  stores.forEach((store, index) => {
    const own = items.filter((item) => item.store === store);
    const id = `ORC-${Date.now()}-${index}`;
    const detail = `${own.map((item) => item.name).join(', ')} — ${data.message}`;
    /* com a API ligada, o servidor cria o lead da loja a partir deste pedido (nome, contato e texto vão junto) */
    state.quoteRequests.unshift({ id, store, items: own.map((item) => item.id), date: new Date().toLocaleDateString('pt-BR'), name: data.name, contact: data.contact, detail });
    state.leads.unshift({ id, name: data.name, contact: data.contact, detail, value: '—', stage: 'Novo contato', store });
    engine.addAudit(`Solicitação ${id}`, 'Orçamentos');
  });
  state.quoteSelection = [];
  return stores.length;
}

function Problem({ errors, name }: { errors: FieldErrors; name: string }) {
  const message = errors[name]?.message as string | undefined;
  return message ? <p className="form-help" role="alert">{message}</p> : null;
}

export function ContactForm({ engine }: { engine: Engine | null }) {
  const { register, control, handleSubmit, reset, formState: { errors } } = useForm({ resolver: zodResolver(contactSchema), defaultValues: { name: '', email: '', subject: SUBJECTS[0], message: '', consent: false } });
  const submit = handleSubmit(({ name, email, subject, message }) => {
    if (!engine) return;
    registerSupport(engine, { name, email, subject, message });
    engine.commit();
    reset();
    engine.toast('Mensagem registrada localmente. Nenhum envio externo.');
  });
  return (
    <form className="panel pg-product-info" onSubmit={submit} noValidate>
      <div><Label htmlFor="contact-name">Nome *</Label><Input id="contact-name" {...register('name')} /><Problem errors={errors} name="name" /></div>
      <div><Label htmlFor="contact-email">E-mail *</Label><Input id="contact-email" type="email" {...register('email')} /><Problem errors={errors} name="email" /></div>
      <div><Label htmlFor="contact-subject">Assunto</Label><Controller control={control} name="subject" render={({ field }) => <GSelect id="contact-subject" value={field.value} onChange={field.onChange} options={SUBJECTS.map((item) => ({ value: item, label: item }))} />} /></div>
      <div><Label htmlFor="contact-message">Mensagem *</Label><Textarea id="contact-message" placeholder="Como podemos ajudar?" rows={5} {...register('message')} /><Problem errors={errors} name="message" /></div>
      <label className="pg-consent"><Controller control={control} name="consent" render={({ field }) => <Checkbox checked={field.value} onCheckedChange={(value) => field.onChange(value === true)} />} /> Autorizo o tratamento dos dados para responder a esta solicitação.</label>
      <Problem errors={errors} name="consent" />
      <Button type="submit" disabled={!engine}>{engine ? 'Registrar mensagem' : 'Preparando formulário…'}</Button>
    </form>
  );
}

export function QuoteForm({ engine, items }: { engine: Engine | null; items: { id: string; name: string; store: string }[] }) {
  const navigate = useNavigate();
  const { register, control, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(quoteSchema), defaultValues: { name: '', contact: '', message: '', consent: false } });
  const submit = handleSubmit((data) => {
    if (!engine) return;
    if (!items.length) { engine.toast('Selecione itens e autorize o compartilhamento.', 'error'); return; }
    const stores = registerQuote(engine, data, items);
    engine.commit();
    engine.toast(`Solicitações registradas para ${stores} loja(s).`);
    navigate('/painel/cliente/orcamentos');
  });
  return (
    <form className="panel pg-product-info" onSubmit={submit} noValidate>
      <h2 className="panel-title">Solicitar condições</h2>
      <div><Label htmlFor="quote-name">Seu nome *</Label><Input id="quote-name" placeholder="Nome completo" {...register('name')} /><Problem errors={errors} name="name" /></div>
      <div><Label htmlFor="quote-contact">Contato *</Label><Input id="quote-contact" placeholder="Seu e-mail ou telefone" {...register('contact')} /><Problem errors={errors} name="contact" /></div>
      <div><Label htmlFor="quote-message">Descrição do projeto *</Label><Textarea id="quote-message" rows={4} placeholder="Conte o que precisa" {...register('message')} /><Problem errors={errors} name="message" /></div>
      <label className="pg-consent"><Controller control={control} name="consent" render={({ field }) => <Checkbox checked={field.value} onCheckedChange={(value) => field.onChange(value === true)} />} /> Autorizo compartilhar meus dados com as lojas selecionadas.</label>
      <Problem errors={errors} name="consent" />
      <Button type="submit" className="w-full">Enviar solicitações de orçamento</Button>
      <p className="detail-side-note">Sem checkout, cobrança ou pagamento. O pedido gera leads demonstrativos para as lojas.</p>
    </form>
  );
}
