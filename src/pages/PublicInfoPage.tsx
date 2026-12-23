import PublicLayout from './PublicLayout';
import { appHref } from '@/lib/routes';

const pages = {
  termos: {
    title: 'Termos de uso',
    copy: 'Este protótipo apresenta uma simulação das experiências e regras do ecossistema G+. Os termos oficiais, responsabilidades, elegibilidade, regras de campanhas e condições de uso precisam de aprovação jurídica e publicação pelo Grupo G+.',
  },
  privacidade: {
    title: 'Privacidade e dados',
    copy: 'O G+ deve operar com transparência, finalidade definida, consentimento quando aplicável, controle de acesso e proteção de dados pessoais. Os briefings dos clientes e mensagens privadas não são públicos. Esta tela é uma estrutura demonstrativa; a política oficial deve ser aprovada pelo controlador dos dados.',
  },
  marca: {
    title: 'IDE Digital · Parceiro de desenvolvimento',
    copy: 'A proposta comercial prevê uma página própria para a contratada e divulgação de seus serviços na landing page como contrapartida. Esta página demonstra esse espaço institucional, sujeito à definição de formato, direitos e conteúdo final.',
  },
};

export default function PublicInfoPage({ type }: { type: keyof typeof pages }) {
  const page = pages[type];
  return <PublicLayout><main className="public-page"><div className="container-narrow">
    <div className="breadcrumb"><a href={appHref('/')}>Início</a> / {page.title}</div>
    
    <h1 className="display-title">{page.title}</h1>
    <p className="static-copy">{page.copy}</p>
    {type === 'marca' && <div className="ide-promo"><span className="logo-mark">IDE</span><div><strong>IDE Digital</strong><p>Estratégia, produto, design e tecnologia para transformar ideias em experiências digitais.</p></div></div>}
    <div className="detail-side-note mt-8">Conteúdo de demonstração. Validar redação, dados institucionais, identidade e autorizações antes da publicação.</div>
  </div></main></PublicLayout>;
}
