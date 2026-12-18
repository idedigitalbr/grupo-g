import PublicLayout from './PublicLayout';
import GSelect from '../components/GSelect';

export default function ContactPage({ ready }: { ready: boolean }) {
  return <PublicLayout><main className="public-page"><div className="container-wide">
    <div className="pg-heading"><div className="section-kicker">G+ MARKETPLACE</div><h1 className="display-title">Fale com nossa equipe.</h1><p className="section-copy">Envie uma solicitação de suporte ou relacionamento.</p></div>
    <div className="pg-product-detail">
      <form className="panel pg-product-info" data-pg-form="contact">
        <div><label className="field-label" htmlFor="contact-name">Nome *</label><input className="input-control" id="contact-name" name="name" required /></div>
        <div><label className="field-label" htmlFor="contact-email">E-mail *</label><input className="input-control" id="contact-email" name="email" type="email" required /></div>
        <div><label className="field-label" htmlFor="contact-subject">Assunto</label><GSelect id="contact-subject" name="subject" options={['Dúvida geral', 'Suporte', 'Quero associar minha loja', 'Cadastro profissional', 'Privacidade'].map((item) => ({ value: item, label: item }))} /></div>
        <div><label className="field-label" htmlFor="contact-message">Mensagem *</label><textarea className="input-control" id="contact-message" name="message" placeholder="Como podemos ajudar?" rows={5} required /></div>
        <label className="pg-consent"><input type="checkbox" required /> Autorizo o tratamento dos dados para responder a esta solicitação.</label>
        <button type="submit" className="pill-btn pill-primary" disabled={!ready}>{ready ? 'Registrar mensagem' : 'Preparando formulário…'}</button>
      </form>
      <aside className="pg-map-aside"><h2>Canais oficiais</h2><p>Belém, Pará. Contatos oficiais ainda aguardam validação.</p><a className="pill-btn pill-primary" href="#/ajuda">Central de ajuda</a><div className="pg-side-rule" /><p>Este formulário é local; nenhuma mensagem é enviada externamente.</p></aside>
    </div>
  </div></main></PublicLayout>;
}
