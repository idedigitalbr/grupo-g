import { useState, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import PublicLayout from './PublicLayout';
import { photoUrl, tips } from './TipsPage';
import { assetUrl, useLegacyData, type LegacyCoupon, type LegacyProduct, type LegacyStore } from './useLegacyData';
import { LoadMoreButton, useListLimit } from './LoadMore';
import PromoGrid from '../components/PromoGrid';
import { EXTRA_PROMOS } from '../data/storeDemo';
import { CouponValidity } from '../components/CouponValidity';
import './store-profile.css';

/* ---------- Ícones de linha e preenchidos (SVG local) ---------- */

function Ico({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <svg
      className={className}
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

const ArrowRightIcon = () => <Ico><path d="M4 12h15" /><path d="m13 6 6 6-6 6" /></Ico>;
const ChevronLeftIcon = () => <Ico><path d="m15 18-6-6 6-6" /></Ico>;
const ChevronRightIcon = () => <Ico><path d="m9 18 6-6-6-6" /></Ico>;
const ChevronDownIcon = () => <Ico><path d="m6 9 6 6 6-6" /></Ico>;
const SearchIcon = () => <Ico><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></Ico>;
const PinIcon = () => <Ico><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></Ico>;
const NearMeIcon = () => <Ico><path d="m3 11 19-9-9 19-2-8-8-2Z" /></Ico>;
const ExternalLinkIcon = () => <Ico><path d="M14 5h5v5" /><path d="M10 14 19 5" /><path d="M19 14v5H5V5h5" /></Ico>;
const ClockIcon = () => <Ico><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Ico>;
const PhoneIcon = () => <Ico><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92Z" /></Ico>;
const MailIcon = () => <Ico><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></Ico>;
const DesignIcon = () => <Ico><path d="m14.5 5.5 4 4" /><path d="M5 19l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L9 18l-4 1Z" /><path d="m7 7-3 3 4 4" /><path d="m14 14 3 3 3-3-3-3" /></Ico>;
const LayersIcon = () => <Ico><path d="m12 3 9 5-9 5-9-5z" /><path d="m3 13 9 5 9-5" /><path d="m3 17 9 5 9-5" /></Ico>;
const ShieldCheckIcon = () => <Ico><path d="M12 3 5 6v6c0 4.5 3 8.3 7 9.5 4-1.2 7-5 7-9.5V6l-7-3Z" /><path d="m9.5 12 2 2 3.5-4" /></Ico>;
const SupportIcon = () => <Ico><path d="M4 13a8 8 0 0 1 16 0" /><rect x="3" y="12" width="3.5" height="6" rx="1.5" /><rect x="17.5" y="12" width="3.5" height="6" rx="1.5" /><path d="M18 18a4 4 0 0 1-4 4h-2" /></Ico>;
const CopyIcon = () => <Ico><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></Ico>;
const BoltIcon = () => <Ico><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" /></Ico>;
const ApartmentIcon = () => <Ico><rect x="4" y="3" width="16" height="18" rx="1.5" /><path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2" /><path d="M10 21v-3h4v3" /></Ico>;

const StarFilledIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
    <path d="M12 2.6l2.85 5.77 6.37.93-4.61 4.49 1.09 6.35L12 17.14l-5.7 3 1.09-6.35-4.61-4.49 6.37-.93z" />
  </svg>
);

const VerifiedBadgeIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
    <path d="M12 2l2.39 1.75 2.94-.32 1.15 2.73 2.55 1.5-.32 2.94L22 13l-1.29 2.4.32 2.94-2.55 1.5-1.15 2.73-2.94-.32L12 24l-2.39-1.75-2.94.32-1.15-2.73-2.55-1.5.32-2.94L2 13l1.29-2.4-.32-2.94 2.55-1.5 1.15-2.73 2.94.32L12 2Zm-1.2 13.7 5.2-5.2-1.4-1.4-3.8 3.8-1.6-1.6-1.4 1.4 3 3Z" />
  </svg>
);

const WhatsAppIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 6.46 17.5 2 12.04 2ZM17.45 15.79C17.22 16.44 16.12 17.02 15.58 17.1C15.1 17.17 14.48 17.2 13.81 16.99C13.4 16.86 12.87 16.68 12.2 16.39C9.37 15.17 7.52 12.31 7.38 12.12C7.24 11.93 6.23 10.59 6.23 9.21C6.23 7.83 6.95 7.15 7.21 6.87C7.47 6.59 7.77 6.52 7.96 6.52C8.15 6.52 8.34 6.52 8.5 6.53C8.67 6.54 8.9 6.46 9.13 7.01C9.37 7.58 9.93 8.96 10 9.1C10.07 9.24 10.12 9.41 10.02 9.6C9.92 9.79 9.87 9.91 9.73 10.07C9.59 10.23 9.43 10.43 9.31 10.55C9.17 10.69 9.02 10.84 9.19 11.13C9.36 11.42 9.94 12.37 10.8 13.14C11.91 14.13 12.84 14.44 13.13 14.58C13.42 14.72 13.59 14.7 13.76 14.51C13.93 14.32 14.49 13.66 14.68 13.37C14.87 13.08 15.06 13.13 15.32 13.23C15.58 13.33 16.98 14.01 17.27 14.15C17.56 14.29 17.75 14.36 17.82 14.48C17.89 14.6 17.89 15.14 17.45 15.79Z" />
  </svg>
);

const CouponTicketSvg = () => (
  <svg className="gps-promo-ticket" viewBox="0 0 100 100" fill="none" aria-hidden="true" focusable="false">
    <g transform="rotate(-18 50 50)">
      <path d="M12 28C12 24.6863 14.6863 22 18 22H82C85.3137 22 88 24.6863 88 28V40C83.5817 40 80 43.5817 80 48C80 52.4183 83.5817 56 88 56V72C88 75.3137 85.3137 78 82 78H18C14.6863 78 12 75.3137 12 72V56C16.4183 56 20 52.4183 20 48C20 43.5817 16.4183 40 12 40V28Z" fill="currentColor" />
      <circle cx="40" cy="41" r="4.5" fill="#1C1915" />
      <circle cx="60" cy="57" r="4.5" fill="#1C1915" />
      <path d="M58 38L42 60" stroke="#1C1915" strokeWidth="5" strokeLinecap="round" />
    </g>
  </svg>
);

/* ---------- Dados e helpers ---------- */

const TABS = [
  { slug: 'vitrine', label: 'Vitrine' },
  { slug: 'produtos', label: 'Produtos' },
  { slug: 'servicos', label: 'Serviços' },
  { slug: 'cupons', label: 'Cupons & Cashback' },
  { slug: 'dicas', label: 'Dicas' },
  { slug: 'sobre', label: 'Sobre' },
] as const;

type StoreTab = (typeof TABS)[number]['slug'];


const HIGHLIGHTS = [
  {
    id: 'feat-arq',
    title: 'Projeto Arquitetônico',
    subtitle: 'Residencial e comercial',
    category: 'Serviço',
    description: 'Estudo preliminar, projeto executivo e acompanhamento técnico para sua obra.',
    image: 'assets/img/stitch/photo-06.webp',
  },
  {
    id: 'feat-plan',
    title: 'Planejados Sob Medida',
    subtitle: 'Cozinhas, salas e quartos',
    category: 'Planejados',
    description: 'Marcenaria personalizada conforme medidas e acabamentos do ambiente.',
    image: 'assets/img/stitch/photo-07.webp',
  },
  {
    id: 'feat-ref',
    title: 'Reforma Completa',
    subtitle: 'Residencial e corporativa',
    category: 'Reformas',
    description: 'Execução integrada do projeto às chaves com equipe multidisciplinar.',
    image: 'assets/img/stitch/photo-08.webp',
  },
  {
    id: 'feat-rev',
    title: 'Revestimentos Premium',
    subtitle: 'Pisos, porcelanatos e mais',
    category: 'Acabamentos',
    description: 'Seleção de superfícies, pedras naturais e acabamentos de alto padrão.',
    image: 'assets/img/stitch/photo-14.webp',
  },
] as const;

const SERVICE_CATEGORIES: string[] = ['Serviço', 'Reformas'];

/* Itens demonstrativos para a aba Produtos & Serviços abrir com a lista cheia (18 + "Ver mais") */
const DEMO_CATALOG = [
  { title: 'Mesa de Jantar Lâmina Natural', category: 'Mobiliário', photo: '05', description: 'Tampo em lâmina de madeira e base escultural.' },
  { title: 'Sofá Modular Linho', category: 'Mobiliário', photo: '04', description: 'Módulos combináveis com tecido de toque natural.' },
  { title: 'Poltrona Leitura Couro', category: 'Mobiliário', photo: '03', description: 'Estrutura em madeira maciça e couro curtido.' },
  { title: 'Aparador Ripado', category: 'Mobiliário', photo: '18', description: 'Peça em madeira com portas ripadas e puxador embutido.' },
  { title: 'Cozinha Planejada Gourmet', category: 'Planejados', photo: '07', description: 'Ilha central, torre quente e ferragens com amortecimento.' },
  { title: 'Closet Sob Medida', category: 'Planejados', photo: '12', description: 'Módulos abertos, gaveteiros e iluminação em LED.' },
  { title: 'Painel de TV Ripado', category: 'Planejados', photo: '10', description: 'Painel com nichos, rack suspenso e passagem de fiação.' },
  { title: 'Home Office Planejado', category: 'Planejados', photo: '11', description: 'Bancada, prateleiras e gaveteiro sob medida.' },
  { title: 'Porcelanato Grande Formato', category: 'Acabamentos', photo: '14', description: 'Placas de grande formato com poucas juntas.' },
  { title: 'Mármore Branco Polido', category: 'Acabamentos', photo: '15', description: 'Pedra natural para bancadas, pisos e painéis.' },
  { title: 'Revestimento 3D Parede', category: 'Acabamentos', photo: '13', description: 'Textura em relevo para paredes de destaque.' },
  { title: 'Piso Vinílico Amadeirado', category: 'Acabamentos', photo: '19', description: 'Instalação rápida, conforto térmico e acústico.' },
  { title: 'Consultoria de Interiores', category: 'Serviço', photo: '09', description: 'Visita técnica, moodboard e lista de compras.' },
  { title: 'Projeto Luminotécnico', category: 'Serviço', photo: '01', description: 'Estudo de cenas de luz e especificação de luminárias.' },
  { title: 'Projeto de Paisagismo', category: 'Serviço', photo: '02', description: 'Jardins, varandas e áreas externas com espécies adequadas.' },
  { title: 'Reforma de Banheiro', category: 'Reformas', photo: '08', description: 'Troca de revestimentos, louças e metais com equipe própria.' },
  { title: 'Reforma de Cozinha', category: 'Reformas', photo: '06', description: 'Demolição, instalações e montagem dos planejados.' },
  { title: 'Retrofit de Apartamento', category: 'Reformas', photo: '00', description: 'Atualização completa de instalações e acabamentos.' },
  { title: 'Luminária Pendente Design', category: 'Decoração', photo: '17', description: 'Pendente em metal escovado para mesas e bancadas.' },
  { title: 'Cortina e Persiana Sob Medida', category: 'Decoração', photo: '16', description: 'Tecidos e sistemas de acionamento manual ou motorizado.' },
  { title: 'Banqueta Alta Estofada', category: 'Mobiliário', photo: '02', description: 'Assento confortável para bancadas e ilhas.' },
  { title: 'Cama Box Casal Premium', category: 'Mobiliário', photo: '13', description: 'Cabeceira estofada e base com baú.' },
  { title: 'Estante Modular Metal', category: 'Mobiliário', photo: '19', description: 'Prateleiras reguláveis em metal e madeira.' },
  { title: 'Lavanderia Planejada', category: 'Planejados', photo: '08', description: 'Armários aéreos, tanque embutido e varal retrátil.' },
  { title: 'Tapete Artesanal Lã', category: 'Decoração', photo: '05', description: 'Tecelagem manual em fios naturais.' },
  { title: 'Quadro Decorativo Grande', category: 'Decoração', photo: '15', description: 'Moldura em madeira e impressão fine art.' },
  { title: 'Projeto de Interiores Completo', category: 'Serviço', photo: '11', description: 'Layout, marcenaria, iluminação e decoração.' },
  { title: 'Projeto Executivo de Arquitetura', category: 'Serviço', photo: '20', description: 'Plantas, cortes, detalhamentos e compatibilização.' },
  { title: 'Acompanhamento de Obra', category: 'Serviço', photo: '00', description: 'Visitas técnicas e relatório de andamento.' },
  { title: 'Aprovação na Prefeitura', category: 'Serviço', photo: '09', description: 'Documentação e protocolo de projetos legais.' },
  { title: 'Personal Organizer', category: 'Serviço', photo: '12', description: 'Organização de closets, cozinhas e mudanças.' },
  { title: 'Medição e Levantamento', category: 'Serviço', photo: '11', description: 'Levantamento técnico do imóvel com planta digital.' },
  { title: 'Instalação de Planejados', category: 'Serviço', photo: '07', description: 'Montagem com equipe treinada e garantia.' },
  { title: 'Reforma de Fachada', category: 'Reformas', photo: '17', description: 'Revestimentos, pintura e iluminação externa.' },
  { title: 'Reforma de Área Gourmet', category: 'Reformas', photo: '05', description: 'Churrasqueira, bancadas e revestimentos.' },
  { title: 'Pintura e Textura', category: 'Reformas', photo: '13', description: 'Preparo de paredes, pintura e efeitos decorativos.' },
  { title: 'Gesso e Forro Rebaixado', category: 'Reformas', photo: '01', description: 'Sancas, cortineiros e iluminação embutida.' },
  { title: 'Instalação Elétrica Completa', category: 'Reformas', photo: '19', description: 'Quadros, circuitos e pontos conforme projeto.' },
  { title: 'Impermeabilização de Lajes', category: 'Reformas', photo: '14', description: 'Mantas e sistemas conforme indicação técnica.' },
] as const;

const GOOGLE_REVIEWS = [  {
    initials: 'MS',
    name: 'Mariana Silva',
    meta: 'Avaliação verificada no Google',
    time: '3 semanas atrás',
    quote: '“Excelente atendimento, projeto arquitetônico incrível e entrega rigorosamente no prazo. Recomendo!”',
  },
  {
    initials: 'RL',
    name: 'Rafael Lima',
    meta: 'Local Guide · 17 avaliações',
    time: '4 semanas atrás',
    quote: '“Móveis planejados sob medida com acabamento impecável e ótimo acompanhamento de toda a obra.”',
  },
  {
    initials: 'PV',
    name: 'Priscilla Vasconcelos',
    meta: 'Avaliação verificada no Google',
    time: '2 meses atrás',
    quote: '“Ótima variedade de revestimentos, orçamento transparente e equipe muito atenciosa do início ao fim.”',
  },
  {
    initials: 'CD',
    name: 'Camila Duarte',
    meta: 'Local Guide · 5 avaliações',
    time: '1 mês atrás',
    quote: '“Atendimento rápido e prazo de entrega cumprido.”',
  },
  {
    initials: 'EP',
    name: 'Eduardo Paiva',
    meta: 'Avaliação verificada no Google',
    time: '2 meses atrás',
    quote: '“Produtos de ótima qualidade e equipe que entende do assunto.”',
  },
  {
    initials: 'FR',
    name: 'Fernanda Rocha',
    meta: 'Avaliação verificada no Google',
    time: '3 meses atrás',
    quote: '“Fiz a reforma toda aqui e o resultado ficou ótimo.”',
  },
  {
    initials: 'GN',
    name: 'Gustavo Nunes',
    meta: 'Local Guide · 8 avaliações',
    time: '4 meses atrás',
    quote: '“Orçamento claro, sem surpresas no final.”',
  },
  {
    initials: 'HM',
    name: 'Helena Martins',
    meta: 'Avaliação verificada no Google',
    time: '5 meses atrás',
    quote: '“Vendedores atenciosos e showroom muito bem organizado.”',
  },
  {
    initials: 'IB',
    name: 'Igor Barbosa',
    meta: 'Avaliação verificada no Google',
    time: '6 meses atrás',
    quote: '“Ajudaram a escolher o acabamento ideal para o projeto.”',
  },
  {
    initials: 'JC',
    name: 'Juliana Costa',
    meta: 'Local Guide · 11 avaliações',
    time: '7 meses atrás',
    quote: '“Entrega bem embalada e instalação sem problemas.”',
  },
  {
    initials: 'LM',
    name: 'Leandro Moura',
    meta: 'Avaliação verificada no Google',
    time: '8 meses atrás',
    quote: '“Voltarei com certeza nos próximos projetos.”',
  },
  {
    initials: 'PA',
    name: 'Patrícia Azevedo',
    meta: 'Avaliação verificada no Google',
    time: '1 mês atrás',
    quote: '“Preço justo e boa variedade de modelos.”',
  },
  {
    initials: 'RS',
    name: 'Renato Siqueira',
    meta: 'Local Guide · 14 avaliações',
    time: '2 meses atrás',
    quote: '“Pós-venda eficiente, resolveram tudo na hora.”',
  },
  {
    initials: 'ST',
    name: 'Sabrina Teixeira',
    meta: 'Avaliação verificada no Google',
    time: '3 meses atrás',
    quote: '“Atendimento atencioso do início ao fim.”',
  },
  {
    initials: 'TA',
    name: 'Thiago Almeida',
    meta: 'Avaliação verificada no Google',
    time: '4 meses atrás',
    quote: '“Material conforme o combinado e sem atrasos.”',
  },
  {
    initials: 'VP',
    name: 'Vanessa Prado',
    meta: 'Local Guide · 17 avaliações',
    time: '5 meses atrás',
    quote: '“Equipe técnica muito preparada para tirar dúvidas.”',
  },
  {
    initials: 'WL',
    name: 'Wagner Lopes',
    meta: 'Avaliação verificada no Google',
    time: '6 meses atrás',
    quote: '“Loja bonita, organizada e com bom estacionamento.”',
  },
  {
    initials: 'YC',
    name: 'Yasmin Cardoso',
    meta: 'Avaliação verificada no Google',
    time: '7 meses atrás',
    quote: '“Recomendo para quem busca qualidade e confiança.”',
  },
  {
    initials: 'BF',
    name: 'Bruno Ferraz',
    meta: 'Local Guide · 20 avaliações',
    time: '8 meses atrás',
    quote: '“Me atenderam super bem mesmo sem hora marcada.”',
  },
  {
    initials: 'DS',
    name: 'Débora Santana',
    meta: 'Avaliação verificada no Google',
    time: '1 mês atrás',
    quote: '“Ótima experiência de compra, tudo dentro do esperado.”',
  },
] as const;

const DEMO_COUPONS = [
  {
    id: 'demo-boas-vindas',
    tag: 'Boas-Vindas',
    title: '5% OFF em Serviços',
    rule: 'Aplicável na primeira cotação de projeto arquitetônico ou consultoria de interiores.',
    validity: '31/12/2026',
    code: 'GPLUS5OFF',
  },
  {
    id: 'demo-sob-medida',
    tag: 'Planejados',
    title: '10% OFF Sob Medida',
    rule: 'Condição especial em ambientes planejados fechados através do atendimento G+.',
    validity: '31/01/2027',
    code: 'SOBMEDIDA10',
  },
  {
    id: 'demo-projeto',
    tag: 'Projeto',
    title: 'Condição especial em Projeto',
    rule: 'Consultoria inicial de layout e especificação de materiais para obras residenciais.',
    validity: '28/02/2027',
    code: 'PROJETOGPLUS',
  },
  {
    id: 'demo-entrega',
    tag: 'Logística',
    title: 'Entrega Regional Assistida',
    rule: 'Agendamento programado para pedidos em Belém, Ananindeua e região metropolitana.',
    validity: '31/03/2027',
    code: 'ENTREGAGPLUS',
  },
];

/* Data relativa a hoje (dd/mm/aaaa), para mostrar cupons perto de vencer na demonstração. */
function dateFromToday(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString('pt-BR');
}

const EXTRA_COUPON_SEEDS: [string, string, string][] = [
  ['Relâmpago', '15% OFF em Porcelanatos', 'Linha de grandes formatos em estoque, retirada ou entrega agendada.'],
  ['Últimos dias', 'Frete grátis na região', 'Pedidos acima de R$ 2.000 com entrega em Belém e Ananindeua.'],
  ['Iluminação', '12% OFF em Luminárias', 'Pendentes, perfis de LED e arandelas selecionados pela curadoria.'],
  ['Metais', '8% OFF em Metais Sanitários', 'Torneiras, misturadores e duchas das linhas premium.'],
  ['Revestimentos', 'Amostra grátis de revestimento', 'Até 3 amostras por projeto para aprovação com o cliente.'],
  ['Arquitetos', 'Condição RT para arquitetos', 'Benefício exclusivo para profissionais cadastrados na rede G+.'],
  ['Marcenaria', '7% OFF em Painéis Ripados', 'Painéis em MDF e madeira natural com instalação inclusa.'],
  ['Pisos', '10% OFF em Pisos Vinílicos', 'Réguas e mantas vinílicas com assentamento por equipe parceira.'],
  ['Banheiro', 'Kit Banheiro com 9% OFF', 'Louças, metais e acessórios comprados no mesmo pedido.'],
  ['Cozinha', 'Cuba gourmet com 6% OFF', 'Cubas em inox e granito para bancadas planejadas.'],
  ['Área externa', '11% OFF em Deck e Pergolado', 'Materiais para áreas externas, varandas e piscinas.'],
  ['Pintura', '5% OFF em Tintas Premium', 'Tintas acrílicas e texturas em cores da paleta da estação.'],
  ['Primeira compra', 'R$ 150 OFF na primeira compra', 'Válido para compras acima de R$ 1.500 em qualquer categoria.'],
  ['Projeto', 'Visita técnica gratuita', 'Medição e orientação técnica para obras na região metropolitana.'],
  ['Têxteis', '10% OFF em Cortinas e Persianas', 'Tecidos, persianas rolô e motorização sob medida.'],
  ['Decoração', '8% OFF em Objetos de Decor', 'Vasos, quadros e peças assinadas da vitrine.'],
  ['Clube G+', 'Cashback em dobro no fim de semana', 'Compras de sexta a domingo acumulam cashback em dobro.'],
  ['Atacado', '14% OFF para obras grandes', 'Pedidos para obras acima de 200 m² com o mesmo cronograma.'],
  ['Mármore', '9% OFF em Pedras Naturais', 'Mármores, granitos e quartzitos para bancadas e escadas.'],
  ['Aniversário', 'Mês do cliente: 6% OFF', 'Desconto extra para clientes no mês do aniversário.'],
];

const ALL_DEMO_COUPONS = [
  ...DEMO_COUPONS,
  ...EXTRA_COUPON_SEEDS.map(([tag, title, rule], index) => ({
    id: `demo-extra-${index + 1}`,
    tag,
    title,
    rule,
    /* os dois primeiros vencem em poucos dias, para mostrar o aviso */
    validity: index === 0 ? dateFromToday(2) : index === 1 ? dateFromToday(5) : `${String(((index * 3) % 27) + 1).padStart(2, '0')}/${String((index % 12) + 1).padStart(2, '0')}/2027`,
    code: title.normalize('NFD').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 12),
  })),
];

type StoreUnit = {
  id: string;
  tag: string;
  title: string;
  rating: string;
  shortRate: string;
  address: string;
  status: string;
  pin: { cx: number; cy: number };
};

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function storeBadge(name: string): { initials: string; sub: string } {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => w && !['de', 'da', 'do', 'das', 'dos', 'e', '&'].includes(w.toLowerCase()));
  const initials = words.length >= 2
    ? `${words[0][0]}${words[1][0]}`.toUpperCase()
    : name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase() || 'G+';
  const sub = (words[0] || name).slice(0, 9).toUpperCase();
  return { initials, sub };
}

function unitsForStore(store: LegacyStore): StoreUnit[] {
  return [
    {
      id: 'umarizal',
      tag: `${store.name} (Matriz)`,
      title: 'Umarizal',
      rating: '4,9 (215)',
      shortRate: '★ 4,9',
      address: 'Av. Senador Lemos, 1215, Belém – PA',
      status: 'Aberto • 08h às 18h',
      pin: { cx: 123, cy: 68 },
    },
    {
      id: 'ananindeua',
      tag: store.name,
      title: 'Ananindeua – Centro',
      rating: '4,8 (124)',
      shortRate: '★ 4,8',
      address: 'Rod. BR-316, Km 6, Ananindeua – PA',
      status: 'Aberto • 08h às 18h',
      pin: { cx: 176, cy: 52 },
    },
    {
      id: 'batista-campos',
      tag: store.name,
      title: 'Batista Campos',
      rating: '4,9 (99)',
      shortRate: '★ 4,9',
      address: 'Tv. Padre Eutíquio, 1980, Belém – PA',
      status: 'Aberto • 09h às 18h',
      pin: { cx: 92, cy: 86 },
    },
  ];
}

function couponCodeOf(coupon: LegacyCoupon): string {
  const withCode = coupon as LegacyCoupon & { code?: string };
  return withCode.code || coupon.id;
}

/* ---------- Sidebar Escura ---------- */

function StoreSidebar({ store }: { store: LegacyStore }) {
  const units = unitsForStore(store);
  const [selectedUnitId, setSelectedUnitId] = useState(units[0].id);
  const [unitSearch, setUnitSearch] = useState('');
  const [nearNotice, setNearNotice] = useState(false);

  const term = normalize(unitSearch.trim());
  const matchingUnits = term
    ? units.filter((u) => normalize(`${u.title} ${u.address} ${u.tag}`).includes(term))
    : units;

  const activeUnit = matchingUnits.find((u) => u.id === selectedUnitId) || matchingUnits[0] || units[0];
  const otherUnits = matchingUnits.filter((u) => u.id !== activeUnit.id);
  const mapQuery = encodeURIComponent(`${store.name} ${activeUnit.address}`);

  const handleSelectUnit = (unitId: string) => {
    setSelectedUnitId(unitId);
    setNearNotice(false);
  };

  const handleNearMe = () => {
    setUnitSearch('');
    setSelectedUnitId('umarizal');
    setNearNotice(true);
  };

  return (
    <aside className="gps-sidebar" aria-label="Informações de localização e contato">
      <div className="gps-sidebar-head">
        <p className="gps-sidebar-kicker">
          <PinIcon />
          <span>Encontre nossas unidades</span>
        </p>
        <h2>Lojas mais perto de você</h2>
      </div>

      <div className="gps-unit-controls">
        <label className="sr-only" htmlFor="gps-unit-search">Buscar unidade ou endereço</label>
        <div className="gps-unit-search">
          <SearchIcon />
          <input
            id="gps-unit-search"
            type="text"
            placeholder="Buscar unidade"
            value={unitSearch}
            onChange={(event) => {
              setUnitSearch(event.target.value);
              setNearNotice(false);
            }}
          />
        </div>
        <button type="button" className="gps-near-btn" onClick={handleNearMe}>
          <NearMeIcon />
          <span>Perto de mim</span>
        </button>
      </div>

      {nearNotice && (
        <p className="gps-unit-note" role="status">
          Unidade mais próxima selecionada: Umarizal
        </p>
      )}

      {matchingUnits.length === 0 ? (
        <div className="gps-unit-empty">
          <p>Nenhuma unidade encontrada para “{unitSearch}”.</p>
          <button type="button" onClick={() => setUnitSearch('')}>Limpar busca</button>
        </div>
      ) : (
        <>
          <button
            type="button"
            className="gps-unit-active"
            data-action="request-store-contact"
            data-id={store.id}
            aria-label={`${store.name} ${activeUnit.title} — solicitar contato`}
          >
            <img
              className="gps-unit-thumb-lg"
              src={assetUrl('assets/img/stitch/photo-17.webp')}
              alt={`Fachada ${store.name} ${activeUnit.title}`}
            />
            <div className="gps-unit-info">
              <div className="gps-unit-top">
                <span className="gps-unit-brand">{activeUnit.tag}</span>
                <span className="gps-unit-rate">★ {activeUnit.rating}</span>
              </div>
              <p className="gps-unit-district">{activeUnit.title}</p>
              <p className="gps-unit-address">
                <PinIcon />
                <span>{activeUnit.address}</span>
              </p>
              <span className="gps-open-pill">{activeUnit.status}</span>
            </div>
            <span className="gps-chevron-muted"><ChevronRightIcon /></span>
          </button>

          <div className="gps-map-wrap">
            <div className="gps-map-box" aria-label={`Mapa ilustrativo da unidade ${activeUnit.title}`}>
              <svg className="gps-map-svg" viewBox="0 0 260 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                <rect width="260" height="130" fill="#EAE6DC" />
                <g fill="#E1DDD2">
                  <rect x="26" y="10" width="22" height="14" rx="1.5" transform="rotate(8 26 10)" />
                  <rect x="58" y="14" width="24" height="15" rx="1.5" transform="rotate(8 58 14)" />
                  <rect x="92" y="18" width="22" height="14" rx="1.5" transform="rotate(8 92 18)" />
                  <rect x="148" y="20" width="24" height="14" rx="1.5" transform="rotate(8 148 20)" />
                  <rect x="182" y="24" width="22" height="14" rx="1.5" transform="rotate(8 182 24)" />
                  <rect x="20" y="54" width="24" height="15" rx="1.5" transform="rotate(8 20 54)" />
                  <rect x="52" y="60" width="24" height="14" rx="1.5" transform="rotate(8 52 60)" />
                  <rect x="86" y="64" width="20" height="14" rx="1.5" transform="rotate(8 86 64)" />
                  <rect x="140" y="72" width="22" height="15" rx="1.5" transform="rotate(8 140 72)" />
                  <rect x="12" y="96" width="24" height="16" rx="1.5" transform="rotate(8 12 96)" />
                  <rect x="46" y="102" width="22" height="15" rx="1.5" transform="rotate(8 46 102)" />
                  <rect x="80" y="106" width="24" height="14" rx="1.5" transform="rotate(8 80 106)" />
                </g>
                <path d="M162 130 L260 44 L260 130 Z" fill="#CDE5BA" />
                <path d="M196 130 L260 76 L260 130 Z" fill="#BCE0A3" opacity="0.8" />
                <path d="M180 128 Q216 96 254 88" fill="none" stroke="#E8F3DF" strokeWidth="1.2" strokeDasharray="3 2" />
                <g stroke="#FAF8F4" strokeWidth="1.4" opacity="0.9">
                  <line x1="0" y1="10" x2="260" y2="48" />
                  <line x1="0" y1="26" x2="260" y2="64" />
                  <line x1="0" y1="42" x2="260" y2="80" />
                  <line x1="0" y1="60" x2="245" y2="96" />
                  <line x1="0" y1="78" x2="215" y2="110" />
                  <line x1="0" y1="96" x2="180" y2="122" />
                  <line x1="0" y1="114" x2="145" y2="134" />
                  <line x1="16" y1="0" x2="-6" y2="130" />
                  <line x1="38" y1="0" x2="16" y2="130" />
                  <line x1="60" y1="0" x2="38" y2="130" />
                  <line x1="82" y1="0" x2="60" y2="130" />
                  <line x1="104" y1="0" x2="82" y2="130" />
                  <line x1="126" y1="0" x2="104" y2="130" />
                  <line x1="148" y1="0" x2="126" y2="130" />
                  <line x1="170" y1="0" x2="148" y2="130" />
                  <line x1="192" y1="0" x2="170" y2="130" />
                  <line x1="214" y1="0" x2="192" y2="130" />
                  <line x1="236" y1="0" x2="214" y2="130" />
                </g>
                <g stroke="#D6D0C2" strokeWidth="6" opacity="0.7">
                  <line x1="-10" y1="48" x2="270" y2="90" />
                  <line x1="138" y1="-10" x2="106" y2="140" />
                  <line x1="158" y1="135" x2="265" y2="42" />
                </g>
                <g stroke="#FFFFFF" strokeWidth="4" opacity="0.98">
                  <line x1="-10" y1="48" x2="270" y2="90" />
                  <line x1="138" y1="-10" x2="106" y2="140" />
                  <line x1="158" y1="135" x2="265" y2="42" />
                </g>
                <circle cx={activeUnit.pin.cx} cy={activeUnit.pin.cy} r="7" fill="#EAE6DC" stroke="#FFFFFF" strokeWidth="3" />
                <path
                  d={`M${activeUnit.pin.cx} ${activeUnit.pin.cy - 24}c-5.5 0-10 4.5-10 10 0 7.4 10 17 10 17s10-9.6 10-17c0-5.5-4.5-10-10-10Zm0 13.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z`}
                  fill="#75570D"
                  stroke="#FFFFFF"
                  strokeWidth="1.2"
                />
              </svg>
            </div>

            <div className="gps-map-actions">
              <a
                className="gps-map-btn"
                href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLinkIcon />
                <span>Google Maps</span>
              </a>
              <a
                className="gps-map-btn"
                href={`https://www.google.com/maps/dir/?api=1&destination=${mapQuery}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <NearMeIcon />
                <span>Como chegar</span>
              </a>
            </div>
          </div>

          <div className="gps-other-units">
            {otherUnits.map((unit) => (
              <button
                key={unit.id}
                type="button"
                className="gps-unit-row"
                onClick={() => handleSelectUnit(unit.id)}
              >
                <div className="gps-unit-row-left">
                  <img
                    className="gps-unit-thumb-sm"
                    src={assetUrl('assets/img/stitch/photo-17.webp')}
                    alt={`Unidade ${unit.title}`}
                  />
                  <div className="min-w-0">
                    <p className="gps-unit-row-brand">{store.name}</p>
                    <p className="gps-unit-row-name">{unit.title}</p>
                  </div>
                </div>
                <div className="gps-unit-row-right">
                  <span className="gps-unit-rate">{unit.shortRate}</span>
                  <span className="gps-chevron-muted"><ChevronDownIcon /></span>
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      <div className="gps-contact-list">
        <button type="button" className="gps-contact-item" data-action="request-store-contact" data-id={store.id}>
          <div className="gps-contact-left">
            <span className="gps-contact-circle"><ClockIcon /></span>
            <div className="min-w-0">
              <p className="gps-contact-title">Horário de Atendimento</p>
              <p className="gps-contact-val is-multiline">Seg a Sex: 08h às 18h<br />Sáb: 08h às 13h</p>
            </div>
          </div>
          <span className="gps-chevron-muted"><ChevronRightIcon /></span>
        </button>

        <button type="button" className="gps-contact-item" data-action="request-store-contact" data-id={store.id}>
          <div className="gps-contact-left">
            <span className="gps-contact-circle is-whatsapp"><WhatsAppIcon /></span>
            <div className="min-w-0">
              <p className="gps-contact-title">WhatsApp</p>
              <p className="gps-contact-val">(91) 99123-4567</p>
            </div>
          </div>
          <span className="gps-chevron-muted"><ChevronRightIcon /></span>
        </button>

        <button type="button" className="gps-contact-item" data-action="request-store-contact" data-id={store.id}>
          <div className="gps-contact-left">
            <span className="gps-contact-circle"><PhoneIcon /></span>
            <div className="min-w-0">
              <p className="gps-contact-title">Telefone</p>
              <p className="gps-contact-val">(91) 3344-7788</p>
            </div>
          </div>
          <span className="gps-chevron-muted"><ChevronRightIcon /></span>
        </button>

        <button type="button" className="gps-contact-item" data-action="request-store-contact" data-id={store.id}>
          <div className="gps-contact-left">
            <span className="gps-contact-circle"><MailIcon /></span>
            <div className="min-w-0">
              <p className="gps-contact-title">E-mail</p>
              <p className="gps-contact-val">{`contato@${store.id}.com.br`}</p>
            </div>
          </div>
          <span className="gps-chevron-muted"><ChevronRightIcon /></span>
        </button>
      </div>

      <a className="gps-verified-card" href={`#/lojas/${store.id}/sobre`}>
        <div className="gps-verified-left">
          <VerifiedBadgeIcon className="gps-verified-badge" />
          <div className="min-w-0">
            <h3>Loja Verificada</h3>
            <p>Empresa verificada pelo G+, com dados e endereço confirmados.</p>
          </div>
        </div>
        <span className="gps-chevron-muted"><ChevronRightIcon /></span>
      </a>
    </aside>
  );
}

/* ---------- Página principal ---------- */

export default function StoreProfilePage({ ready }: { ready: boolean }) {
  const { id = '', tab = 'vitrine' } = useParams();
  const data = useLegacyData(ready);
  const [slideIndex, setSlideIndex] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const catalogLimit = useListLimit(`${id}|${tab}|${selectedCategory}`);
  const tipsLimit = useListLimit(id);
  const couponsLimit = useListLimit(id);
  const promosLimit = useListLimit(id);
  const reviewsLimit = useListLimit(id);
  const [copiedCode, setCopiedCode] = useState('');
  const [cashbackActive, setCashbackActive] = useState(false);

  const activeTab: StoreTab = TABS.some((item) => item.slug === tab) ? (tab as StoreTab) : 'vitrine';
  const store = data?.stores.find((item) => item.id === id);

  if (!ready || !data) {
    return (
      <PublicLayout>
        <main className="gps-page">
          <div className="gps-container gps-fallback">
            <p role="status">Carregando vitrine da loja…</p>
          </div>
        </main>
      </PublicLayout>
    );
  }

  if (!store) {
    return (
      <PublicLayout>
        <main className="gps-page">
          <div className="gps-container gps-fallback">
            <h1>Loja não encontrada</h1>
            <p>Volte ao diretório para escolher outra loja ou showroom do Grupo G+.</p>
            <a className="gps-btn-gold" href="#/lojas">Ver todas as lojas</a>
          </div>
        </main>
      </PublicLayout>
    );
  }

  const badge = storeBadge(store.name);
  const displaySegment = store.segment && store.segment !== 'A confirmar' ? store.segment : 'Arquitetura e Construção';
  const storeProducts = data.products.filter((item) => item.store === store.id);
  const storeCoupons = data.coupons.filter((item) => item.store === store.id);
  const primaryCouponCode = storeCoupons[0] ? couponCodeOf(storeCoupons[0]) : 'GPLUS5OFF';

  const slides = [
    {
      image: 'assets/img/stitch/photo-00.webp',
      alt: `Projeto arquitetônico em destaque na loja ${store.name}`,
      line1: 'Projetos que valorizam',
      line2Prefix: 'seu ',
      line2Accent: 'Espaço.',
    },
    {
      image: store.img || 'assets/img/stitch/photo-05.webp',
      alt: `Ambiente assinado em curadoria ${store.name}`,
      line1: 'Ambientes pensados',
      line2Prefix: 'para ',
      line2Accent: 'Inspirar.',
    },
    {
      image: 'assets/img/stitch/photo-19.webp',
      alt: `Showroom e materiais da loja ${store.name}`,
      line1: 'Curadoria e acabamento',
      line2Prefix: 'de alto ',
      line2Accent: 'Padrão.',
    },
  ];
  const currentSlide = slides[slideIndex % slides.length];

  const handleCopyCoupon = (code: string) => {
    setCopiedCode(code);
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(code).catch(() => undefined);
      }
    } catch {
      // Ignora em contextos sem permissão de clipboard
    }
  };

  /* Destaques da aba Vitrine: 4 cards alinhados ao print */
  type FeaturedCardItem = {
    id: string;
    title: string;
    subtitle: string;
    image: string;
    productId?: string;
  };
  const baseHighlights: FeaturedCardItem[] = HIGHLIGHTS.map((h) => ({
    id: h.id,
    title: h.title,
    subtitle: h.subtitle,
    image: h.image,
  }));
  const productHighlights: FeaturedCardItem[] = storeProducts.slice(0, 3).map((item) => ({
    id: item.id,
    title: item.name,
    subtitle: item.category,
    image: item.img,
    productId: item.id,
  }));
  const featuredCards: FeaturedCardItem[] = [
    ...productHighlights,
    ...baseHighlights.slice(0, Math.max(0, 3 - productHighlights.length)),
    storeProducts[3]
      ? {
          id: storeProducts[3].id,
          title: storeProducts[3].name,
          subtitle: storeProducts[3].category,
          image: storeProducts[3].img,
          productId: storeProducts[3].id,
        }
      : baseHighlights[3],
  ];

  /* Itens da aba Produtos & Serviços */
  type CatalogRow = {
    id: string;
    title: string;
    category: string;
    description: string;
    image: string;
    realProduct?: LegacyProduct;
  };
  const catalogAll: CatalogRow[] = [
    ...storeProducts.map((item) => ({
      id: item.id,
      title: item.name,
      category: item.category,
      description: item.description || `${item.category} com atendimento sob consulta pela loja ${store.name}.`,
      image: item.img,
      realProduct: item,
    })),
    ...HIGHLIGHTS.map((item) => ({
      id: `${store.id}-${item.id}`,
      title: item.title,
      category: item.category,
      description: item.description,
      image: item.image,
    })),
    ...DEMO_CATALOG.map((item, index) => ({
      id: `${store.id}-demo-${index}`,
      title: item.title,
      category: item.category,
      description: `${item.description} Atendimento sob consulta pela loja ${store.name}.`,
      image: `assets/img/stitch/photo-${item.photo}.webp`,
    })),
  ];
  /* Aba Produtos mostra peças e materiais; aba Serviços mostra projetos, reformas e consultorias */
  const isCatalogTab = activeTab === 'produtos' || activeTab === 'servicos';
  const allCatalogItems = catalogAll.filter((item) => SERVICE_CATEGORIES.includes(item.category) === (activeTab === 'servicos'));
  const categoryOptions = ['Todos', ...Array.from(new Set(allCatalogItems.map((item) => item.category)))];
  const activeCategory = categoryOptions.includes(selectedCategory) ? selectedCategory : 'Todos';
  const visibleCatalogItems = activeCategory === 'Todos'
    ? allCatalogItems
    : allCatalogItems.filter((item) => item.category === activeCategory);
  const catalogPager = {
    shown: visibleCatalogItems.slice(0, catalogLimit.limit),
    hasMore: visibleCatalogItems.length > catalogLimit.limit,
    more: catalogLimit.more,
  };

  /* Cupons da aba Cupons & Cashback */
  const couponCards = [
    ...storeCoupons.map((coupon) => ({
      id: coupon.id,
      tag: coupon.status,
      title: coupon.name,
      rule: coupon.rule,
      validity: coupon.validity,
      code: couponCodeOf(coupon),
    })),
    ...ALL_DEMO_COUPONS,
  ];
  const shownCoupons = couponCards.slice(0, couponsLimit.limit);

  const tabHref = (slug: StoreTab) => (slug === 'vitrine' ? `#/lojas/${store.id}` : `#/lojas/${store.id}/${slug}`);

  return (
    <PublicLayout>
      <main className="gps-page">
        {/* HERO CAROUSEL */}
        <section id="topo" className="gps-hero" aria-label={`Vitrine de ${store.name}`}>
          <img
            className="gps-hero-bg"
            src={assetUrl(currentSlide.image)}
            alt={currentSlide.alt}
          />
          <div className="gps-hero-scrim" aria-hidden="true" />

          <button
            type="button"
            className="gps-hero-arrow gps-hero-arrow-prev"
            aria-label="Slide anterior"
            onClick={() => setSlideIndex((prev) => (prev + slides.length - 1) % slides.length)}
          >
            <ChevronLeftIcon />
          </button>

          <button
            type="button"
            className="gps-hero-arrow gps-hero-arrow-next"
            aria-label="Próximo slide"
            onClick={() => setSlideIndex((prev) => (prev + 1) % slides.length)}
          >
            <ChevronRightIcon />
          </button>

          <div className="gps-container gps-hero-inner">
            <div className="gps-hero-identity">
              <div className="gps-store-badge" aria-hidden="true">
                <span className="gps-store-badge-mono">{badge.initials}</span>
                <span className="gps-store-badge-bar" />
                <span className="gps-store-badge-sub">{badge.sub}</span>
              </div>

              <div>
                <h1 className="gps-store-name">{store.name}</h1>
                <div className="gps-store-meta">
                  <span>{displaySegment}</span>
                  <VerifiedBadgeIcon className="gps-verified-ico" />
                </div>
                <div className="gps-store-rating">
                  <StarFilledIcon className="gps-star-ico" />
                  <strong>4,9</strong>
                  <span>(438 avaliações)</span>
                </div>
              </div>
            </div>

            <p className="gps-hero-headline">
              {currentSlide.line1}
              <span className="gps-hero-headline-accent">
                {currentSlide.line2Prefix}
                <span className="gps-hero-headline-script">{currentSlide.line2Accent}</span>
              </span>
            </p>

            <div>
              <button
                type="button"
                className="gps-btn-gold"
                data-action="request-store-contact"
                data-id={store.id}
              >
                <span>Solicitar cotação</span>
                <ArrowRightIcon />
              </button>
            </div>
          </div>

          <div className="gps-hero-dots" role="group" aria-label="Selecionar slide">
            {slides.map((_, index) => (
              <button
                key={index}
                type="button"
                className={`gps-hero-dot${slideIndex === index ? ' is-active' : ''}`}
                aria-label={`Ir para o slide ${index + 1}`}
                aria-pressed={slideIndex === index}
                onClick={() => setSlideIndex(index)}
              />
            ))}
          </div>
        </section>

        {/* BARRA DE 5 ABAS */}
        <div className="gps-tabs-bar">
          <div className="gps-container">
            <nav className="gps-tabs-nav" aria-label="Seções da loja">
              {TABS.map((item) => (
                <a
                  key={item.slug}
                  href={tabHref(item.slug)}
                  aria-current={activeTab === item.slug ? 'page' : undefined}
                  className={`gps-tab-link${activeTab === item.slug ? ' is-active' : ''}`}
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>
        </div>

        {/* CONTEÚDO PRINCIPAL EM 2 COLUNAS */}
        <div className="gps-container gps-main-grid">
          {isCatalogTab && (
            <div className="gps-filter-chips" role="group" aria-label="Filtrar por categoria">
              {categoryOptions.map((category) => {
                const count = category === 'Todos'
                  ? allCatalogItems.length
                  : allCatalogItems.filter((item) => item.category === category).length;
                const active = activeCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={active}
                    className={`gps-chip-btn${active ? ' is-active' : ''}`}
                    onClick={() => setSelectedCategory(category)}
                  >
                    <span>{category}</span>
                    <span className="gps-chip-count" aria-hidden="true">{count}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="gps-main-col">
            {activeTab === 'vitrine' && (
              <>
                {/* 1. Banner secundário + 4 diferenciais */}
                <section className="gps-feature-card" aria-label={`Diferenciais ${store.name}`}>
                  <div className="gps-feature-banner">
                    <img
                      src={assetUrl('assets/img/stitch/photo-05.webp')}
                      alt="Sala de jantar contemporânea com painel ripado em madeira e iluminação acolhedora"
                    />
                    <div className="gps-feature-scrim" aria-hidden="true" />
                    <div className="gps-feature-copy">
                      <h2>
                        Soluções completas para construir ou reformar <span>com qualidade.</span>
                      </h2>
                      <button
                        type="button"
                        className="gps-btn-gold"
                        data-action="request-store-contact"
                        data-id={store.id}
                      >
                        <span>Solicitar cotação</span>
                        <ArrowRightIcon />
                      </button>
                    </div>
                  </div>

                  <div className="gps-props-strip">
                    <div className="gps-prop-item">
                      <DesignIcon />
                      <span>Projetos<br />Personalizados</span>
                    </div>
                    <div className="gps-prop-item">
                      <LayersIcon />
                      <span>Execução<br />Completa</span>
                    </div>
                    <div className="gps-prop-item">
                      <ShieldCheckIcon />
                      <span>Qualidade<br />Garantida</span>
                    </div>
                    <div className="gps-prop-item">
                      <SupportIcon />
                      <span>Suporte<br />Especializado</span>
                    </div>
                  </div>
                </section>

                {/* 2. Produtos e Serviços em Destaque */}
                <section aria-labelledby="gps-destaque-heading">
                  <div className="gps-section-head">
                    <h2 id="gps-destaque-heading">Produtos e Serviços em Destaque</h2>
                    <a className="gps-link-all" href={`#/lojas/${store.id}/produtos`}>
                      <span>Ver todos</span>
                      <ArrowRightIcon />
                    </a>
                  </div>

                  <div className="gps-featured-grid">
                    {featuredCards.map((card, index) => {
                      const isFourth = index === 3;
                      return (
                        <article className="gps-service-card" key={card.id}>
                          {card.productId ? (
                            <a className="gps-service-photo" href={`#/produto/${card.productId}`}>
                              <img src={assetUrl(card.image)} alt={`Referência ilustrativa de ${card.title}`} />
                            </a>
                          ) : (
                            <div className="gps-service-photo">
                              <img src={assetUrl(card.image)} alt={card.title} />
                            </div>
                          )}

                          <div className="gps-service-body">
                            <h3>
                              {card.productId ? <a href={`#/produto/${card.productId}`}>{card.title}</a> : card.title}
                            </h3>
                            <p>{card.subtitle}</p>
                            <div className="gps-service-foot">
                              {isFourth ? (
                                <a
                                  className="gps-btn-dark"
                                  href={card.productId ? `#/produto/${card.productId}` : `#/lojas/${store.id}/produtos`}
                                >
                                  <span>Ver opções</span>
                                  <ArrowRightIcon />
                                </a>
                              ) : (
                                <button
                                  type="button"
                                  className="gps-btn-soft"
                                  data-action="request-store-contact"
                                  data-id={store.id}
                                >
                                  <span>Solicitar orçamento</span>
                                  <ArrowRightIcon />
                                </button>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>

                {/* 3. Cupons & Cashback */}
                <section aria-label="Cupons e Cashback">
                <PromoGrid placement="loja-perfil" className="gps-promos-grid">
                  <div className="gps-promo-card">
                    <div className="gps-promo-copy">
                      <span className="gps-promo-title">Cupom de Boas-Vindas</span>
                      <strong className="gps-promo-value">5% OFF</strong>
                      <span className="gps-promo-sub">em serviços selecionados</span>
                      <button
                        type="button"
                        className="gps-promo-btn"
                        onClick={() => handleCopyCoupon(primaryCouponCode)}
                      >
                        {copiedCode === primaryCouponCode ? `Copiado: ${primaryCouponCode}` : 'Pegar cupom'}
                      </button>
                    </div>
                    <CouponTicketSvg />
                  </div>

                  <div className="gps-promo-card">
                    <div className="gps-promo-copy">
                      <span className="gps-promo-title">Cashback</span>
                      <strong className="gps-promo-value">até 10%</strong>
                      <span className="gps-promo-sub">em compras da loja</span>
                      <a className="gps-btn-dark-muted" href={`#/lojas/${store.id}/cupons`}>
                        Saiba mais
                      </a>
                    </div>
                    <img
                      className="gps-promo-coins"
                      src={assetUrl('assets/img/stitch/photo-16.webp')}
                      alt="Moedas douradas de cashback"
                    />
                  </div>

                  {/* cupom de boas-vindas e cashback contam entre os 18 */}
                  {EXTRA_PROMOS.slice(0, promosLimit.limit - 2).map(([title, value, sub]) => {
                    const code = `${title}-GPLUS`.normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase();
                    return (
                      <div className="gps-promo-card" key={title}>
                        <div className="gps-promo-copy">
                          <span className="gps-promo-title">{title}</span>
                          <strong className="gps-promo-value">{value}</strong>
                          <span className="gps-promo-sub">{sub}</span>
                          <button type="button" className="gps-promo-btn" onClick={() => handleCopyCoupon(code)}>
                            {copiedCode === code ? `Copiado: ${code}` : 'Pegar cupom'}
                          </button>
                        </div>
                        <CouponTicketSvg />
                      </div>
                    );
                  })}
                </PromoGrid>
                </section>
                {EXTRA_PROMOS.length + 2 > promosLimit.limit && <LoadMoreButton onClick={promosLimit.more} />}

                {/* 4. Avaliações no Google */}
                <section className="gps-reviews" aria-labelledby="gps-avaliacoes-heading">
                  <div className="gps-reviews-head">
                    <p className="gps-reviews-kicker">Avaliações no Google</p>
                    <h2 id="gps-avaliacoes-heading">O que nossos clientes dizem no Google.</h2>
                    <div className="gps-reviews-summary">
                      <div className="gps-stars-row" aria-hidden="true">
                        <StarFilledIcon /><StarFilledIcon /><StarFilledIcon /><StarFilledIcon /><StarFilledIcon />
                      </div>
                      <span className="gps-reviews-score">Classificação 4,9 de 5,0 estrelas</span>
                      <span className="gps-reviews-count">438 avaliações no Google</span>
                    </div>
                  </div>

                  <div className="gps-reviews-grid">
                    {GOOGLE_REVIEWS.slice(0, reviewsLimit.limit).map((review) => (
                      <article className="gps-review-card" key={review.name}>
                        <div className="gps-review-author">
                          <div className="gps-review-avatar" aria-hidden="true">{review.initials}</div>
                          <div className="min-w-0">
                            <h3>{review.name}</h3>
                            <p>{review.meta}</p>
                          </div>
                        </div>
                        <div className="gps-review-stars-line">
                          <div className="gps-stars-row" aria-label="5 de 5 estrelas">
                            <StarFilledIcon /><StarFilledIcon /><StarFilledIcon /><StarFilledIcon /><StarFilledIcon />
                          </div>
                          <span className="gps-review-time">{review.time}</span>
                        </div>
                        <p className="gps-review-quote">{review.quote}</p>
                      </article>
                    ))}
                  </div>
                  {GOOGLE_REVIEWS.length > reviewsLimit.limit && <LoadMoreButton onClick={reviewsLimit.more} />}

                  <div className="gps-reviews-cta">
                    <button
                      type="button"
                      className="gps-btn-whatsapp"
                      data-action="request-store-contact"
                      data-id={store.id}
                    >
                      <WhatsAppIcon />
                      <span>Pedir orçamento</span>
                    </button>
                  </div>
                </section>
              </>
            )}

            {isCatalogTab && (
              <section className="gps-tab-panel" aria-labelledby="gps-produtos-heading">
                <h2 id="gps-produtos-heading" className="sr-only">Produtos e serviços</h2>

                <PromoGrid placement="loja-perfil" className="gps-catalog-grid">
                  {catalogPager.shown.map((item) => {
                    const real = item.realProduct;
                    const selected = real ? data.quoteSelection.includes(real.id) : false;
                    const compared = real ? data.compareItems.includes(real.id) : false;
                    return (
                      <article className="gps-catalog-card" key={item.id}>
                        {real ? (
                          <a className="gps-catalog-photo" href={`#/produto/${real.id}`}>
                            <img src={assetUrl(item.image)} alt={`Referência ilustrativa de ${item.title}`} />
                          </a>
                        ) : (
                          <div className="gps-catalog-photo">
                            <img src={assetUrl(item.image)} alt={item.title} />
                          </div>
                        )}

                        <div className="gps-catalog-body">
                          <span className="gps-catalog-eyebrow">{item.category} · Sob consulta</span>
                          <h3>{real ? <a href={`#/produto/${real.id}`}>{item.title}</a> : item.title}</h3>
                          <p className="gps-catalog-desc">{item.description}</p>
                          <div className="gps-catalog-actions">
                            {real ? (
                              <>
                                <a className="gps-btn-gold" href={`#/produto/${real.id}`}>Ver detalhes</a>
                                <button
                                  type="button"
                                  className={`gps-mini-icon-btn${selected ? ' is-selected' : ''}`}
                                  data-action="pg-add"
                                  data-id={real.id}
                                  aria-label={`${selected ? 'Remover' : 'Adicionar'} ${real.name} ${selected ? 'da' : 'à'} seleção`}
                                  aria-pressed={selected}
                                >
                                  {selected ? '✓' : '+'}
                                </button>
                                <button
                                  type="button"
                                  className={`gps-mini-icon-btn${compared ? ' is-selected' : ''}`}
                                  data-action="pg-compare"
                                  data-id={real.id}
                                  aria-label={`${compared ? 'Remover' : 'Adicionar'} ${real.name} ${compared ? 'da' : 'à'} comparação`}
                                  aria-pressed={compared}
                                >
                                  ⇄
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className="gps-btn-soft"
                                data-action="request-store-contact"
                                data-id={store.id}
                              >
                                <span>Solicitar orçamento</span>
                                <ArrowRightIcon />
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </PromoGrid>

                {catalogPager.hasMore && <LoadMoreButton onClick={catalogPager.more} />}
              </section>
            )}

            {activeTab === 'cupons' && (
              <section className="gps-tab-panel" aria-labelledby="gps-cupons-heading">
                <div className="gps-cashback-hero">
                  <div>
                    <span className="gps-cashback-tag">
                      <BoltIcon />
                      <span>Benefício Oficial Grupo G+</span>
                    </span>
                    <h2>
                      Cashback de <span>até 10%</span> nas suas obras e planejados
                    </h2>
                    <p>
                      Solicite projetos, marcenaria sob medida ou revestimentos com a loja {store.name} pelo ecossistema G+ e acumule créditos demonstrativos para novos acabamentos.
                    </p>
                    <div className="gps-cashback-foot">
                      <button
                        type="button"
                        className="gps-btn-gold"
                        onClick={() => setCashbackActive((prev) => !prev)}
                      >
                        <span>{cashbackActive ? 'Cashback G+ ativado ✓' : 'Ativar Cashback G+'}</span>
                      </button>
                      <small>Simulação demonstrativa · confirme elegibilidade na loja</small>
                    </div>
                  </div>
                  <img
                    className="gps-cashback-img"
                    src={assetUrl('assets/img/stitch/photo-16.webp')}
                    alt={`Cashback Grupo G+ em ${store.name}`}
                  />
                </div>

                <h2 id="gps-cupons-heading" className="sr-only">Cupons de Desconto Ativos</h2>

                <PromoGrid placement="loja-perfil" className="gps-coupon-grid">
                  {shownCoupons.map((coupon) => (
                    <article className="gps-coupon-card" key={coupon.id}>
                      <div>
                        <div className="gps-coupon-top">
                          <span className="gps-coupon-badge">{coupon.tag}</span>
                          <CouponValidity value={coupon.validity} />
                        </div>
                        <h3>{coupon.title}</h3>
                        <p>{coupon.rule}</p>
                      </div>
                      <div className="gps-coupon-foot">
                        <code className="gps-coupon-code">{coupon.code}</code>
                        <button
                          type="button"
                          className="gps-promo-btn"
                          onClick={() => handleCopyCoupon(coupon.code)}
                        >
                          <CopyIcon />
                          <span>{copiedCode === coupon.code ? 'Copiado!' : 'Copiar código'}</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </PromoGrid>
                {couponCards.length > couponsLimit.limit && <LoadMoreButton onClick={couponsLimit.more} />}
              </section>
            )}

            {activeTab === 'dicas' && (
              <section className="gps-tab-panel" aria-labelledby="gps-dicas-heading">
                <h2 id="gps-dicas-heading" className="sr-only">Dicas e conteúdos</h2>

                <PromoGrid placement="loja-perfil" className="gps-tips-list">
                  {tips.slice(0, tipsLimit.limit).map((tip) => (
                    <article className="gps-tip-card" key={tip.id}>
                      <img className="gps-tip-img" src={photoUrl(tip.photo)} alt={tip.title} />
                      <div className="gps-tip-body">
                        <span className="gps-tip-tag">Guia G+</span>
                        <h3><a href={`#/dicas/${tip.id}`}>{tip.title}</a></h3>
                        <p>{tip.text}</p>
                        <span className="gps-tip-meta">Curadoria editorial · {store.name}</span>
                      </div>
                    </article>
                  ))}
                </PromoGrid>
                {tips.length > tipsLimit.limit && <LoadMoreButton onClick={tipsLimit.more} />}
              </section>
            )}

            {activeTab === 'sobre' && (
              <section className="gps-tab-panel" aria-labelledby="gps-sobre-heading">
                <article className="gps-about-card">
                  <div className="gps-about-banner">
                    <img
                      src={assetUrl('assets/img/stitch/photo-19.webp')}
                      alt={`Showroom ${store.name} com amostras de madeira e mármores`}
                    />
                    <div className="gps-about-scrim" aria-hidden="true" />
                    <div className="gps-store-badge gps-about-brand" role="img" aria-label={`Marca ${store.name}`}>
                      <span className="gps-store-badge-mono">{badge.initials}</span>
                      <span className="gps-store-badge-bar" />
                      <span className="gps-store-badge-sub">{badge.sub}</span>
                    </div>
                    <div className="gps-about-head">
                      <span><ApartmentIcon /> {store.city}</span>
                      <h2 id="gps-sobre-heading">Nossa História e Trajetória</h2>
                    </div>
                  </div>

                  <div className="gps-about-copy">
                    <p className="gps-about-lead">
                      A <strong>{store.name}</strong> integra o ecossistema Grupo G+ conectando especificadores, arquitetos e clientes a soluções de {displaySegment.toLowerCase()} em Belém e região.
                    </p>
                    <p className="gps-about-sub">{store.description}</p>
                  </div>

                  <div className="gps-metrics-strip">
                    <div className="gps-metric-item">
                      <strong>+10 anos</strong>
                      <span>Atuação no Pará</span>
                    </div>
                    <div className="gps-metric-item">
                      <strong>+640</strong>
                      <span>Obras atendidas</span>
                    </div>
                    <div className="gps-metric-item">
                      <strong>3 unidades</strong>
                      <span>Região metropolitana</span>
                    </div>
                    <div className="gps-metric-item">
                      <strong>98,4%</strong>
                      <span>Entrega assistida</span>
                    </div>
                  </div>
                </article>

                <div className="gps-purpose-grid">
                  <article className="gps-purpose-card">
                    <div>
                      <div className="gps-purpose-head">
                        <span className="gps-purpose-icon"><DesignIcon /></span>
                        <h3>Nossa Missão</h3>
                      </div>
                      <p>
                        Atender projetos residenciais e corporativos com especificação precisa, transparência comercial e materiais selecionados para valorizar cada ambiente.
                      </p>
                    </div>
                    <div className="gps-purpose-foot">Atendimento integrado com arquitetos G+</div>
                  </article>

                  <article className="gps-purpose-card">
                    <div>
                      <div className="gps-purpose-head">
                        <span className="gps-purpose-icon"><ShieldCheckIcon /></span>
                        <h3>Nossa Visão</h3>
                      </div>
                      <p>
                        Consolidar parcerias duradouras com clientes e profissionais da construção civil no Pará, unindo showroom físico e jornada digital no G+.
                      </p>
                    </div>
                    <div className="gps-purpose-foot">Qualidade e compromisso com prazos</div>
                  </article>
                </div>

                <div className="gps-record-card">
                  <h3>Ficha cadastral no G+</h3>
                  <dl className="gps-record-grid">
                    <div className="gps-record-item">
                      <dt>Segmento</dt>
                      <dd>{store.segment}</dd>
                    </div>
                    <div className="gps-record-item">
                      <dt>Cidade</dt>
                      <dd>{store.city}</dd>
                    </div>
                    <div className="gps-record-item">
                      <dt>Representante</dt>
                      <dd>{store.rep}</dd>
                    </div>
                    <div className="gps-record-item">
                      <dt>Instagram</dt>
                      <dd>{store.instagram}</dd>
                    </div>
                    <div className="gps-record-item">
                      <dt>Status</dt>
                      <dd>{store.status}</dd>
                    </div>
                  </dl>
                </div>
              </section>
            )}
          </div>

          <StoreSidebar store={store} />
        </div>
      </main>
    </PublicLayout>
  );
}
