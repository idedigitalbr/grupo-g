import { Button } from '@/components/ui/button';
import PublicLayout from './PublicLayout';

const questions = [
  ['Como solicitar um orçamento?', 'Adicione referências à seleção ou crie um briefing em Meu Projeto G+. O contato segue diretamente com a loja ou profissional.'],
  ['O G+ recebe pagamentos?', 'Não. O escopo principal prevê negociação e pagamento diretamente entre as partes.'],
  ['Como faço parte da rede?', 'Cadastre seu perfil e acompanhe a aprovação demonstrativa pelo painel.'],
  ['Como funcionam os cupons?', 'As vantagens dependem de público, validade e regras; a validação neste ambiente é local.'],
  ['Como solicitar meus dados?', 'A área de privacidade permite registrar pedidos de acesso e atualização.'],
];

export default function HelpPage() {
  return <PublicLayout><main className="public-page"><div className="container-wide">
    <div className="pg-heading"><div className="section-kicker">G+ MARKETPLACE</div><h1 className="display-title">Como podemos ajudar?</h1><p className="section-copy">Entenda como funciona o ecossistema G+.</p></div>
    <div className="pg-faq">{questions.map(([question, answer]) => <details className="panel" key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
    <div className="mt-6"><Button asChild><a href="#/contatos">Fale conosco</a></Button></div>
  </div></main></PublicLayout>;
}
