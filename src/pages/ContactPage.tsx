import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import PublicLayout from './PublicLayout';
import GSelect from '../components/GSelect';

export default function ContactPage({ ready }: { ready: boolean }) {
  return <PublicLayout><main className="public-page"><div className="container-wide">
    <div className="pg-heading"><div className="section-kicker">G+ MARKETPLACE</div><h1 className="display-title">Fale com nossa equipe.</h1><p className="section-copy">Envie uma solicitação de suporte ou relacionamento.</p></div>
    <div className="pg-product-detail">
      <form className="panel pg-product-info" data-pg-form="contact">
        <div><Label htmlFor="contact-name">Nome *</Label><Input id="contact-name" name="name" required /></div>
        <div><Label htmlFor="contact-email">E-mail *</Label><Input id="contact-email" name="email" type="email" required /></div>
        <div><Label htmlFor="contact-subject">Assunto</Label><GSelect id="contact-subject" name="subject" options={['Dúvida geral', 'Suporte', 'Quero associar minha loja', 'Cadastro profissional', 'Privacidade'].map((item) => ({ value: item, label: item }))} /></div>
        <div><Label htmlFor="contact-message">Mensagem *</Label><Textarea id="contact-message" name="message" placeholder="Como podemos ajudar?" rows={5} required /></div>
        <label className="pg-consent"><input type="checkbox" required /> Autorizo o tratamento dos dados para responder a esta solicitação.</label>
        <Button type="submit" disabled={!ready}>{ready ? 'Registrar mensagem' : 'Preparando formulário…'}</Button>
      </form>
      <aside className="pg-map-aside"><h2>Canais oficiais</h2><p>Belém, Pará. Contatos oficiais ainda aguardam validação.</p><Button asChild><a href="#/ajuda">Central de ajuda</a></Button><div className="pg-side-rule" /><p>Este formulário é local; nenhuma mensagem é enviada externamente.</p></aside>
    </div>
  </div></main></PublicLayout>;
}
