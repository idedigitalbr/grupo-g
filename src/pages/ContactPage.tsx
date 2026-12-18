import { Button } from '@/components/ui/button';
import PublicLayout from './PublicLayout';
import { useEngine } from '@/panels/engine';
import { ContactForm } from './publicForms';

export default function ContactPage({ ready }: { ready: boolean }) {
  const engine = useEngine(ready);
  return <PublicLayout><main className="public-page"><div className="container-wide">
    <div className="pg-heading"><div className="section-kicker">G+ MARKETPLACE</div><h1 className="display-title">Fale com nossa equipe.</h1><p className="section-copy">Envie uma solicitação de suporte ou relacionamento.</p></div>
    <div className="pg-product-detail">
      <ContactForm engine={engine} />
      <aside className="pg-map-aside"><h2>Canais oficiais</h2><p>Belém, Pará. Contatos oficiais ainda aguardam validação.</p><Button asChild><a href="#/ajuda">Central de ajuda</a></Button><div className="pg-side-rule" /><p>Este formulário é local; nenhuma mensagem é enviada externamente.</p></aside>
    </div>
  </div></main></PublicLayout>;
}
