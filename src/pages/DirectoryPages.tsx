import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import ProfessionalCard from '../components/ProfessionalCard';
import PromoGrid from '../components/PromoGrid';
import VerifiedSeal from '../components/VerifiedSeal';
import PublicLayout from './PublicLayout';
import { assetUrl, useDemoData, type ProfessionalRecord, type StoreRecord } from './useDemoData';
import { LIST_PAGE_SIZE, LoadMoreButton } from './LoadMore';
import GSelect, { type GSelectMega, type GSelectOption } from '../components/GSelect';
import './directory.css';
import './store-card.css';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PanelRight } from 'lucide-react';
import { reviewsLabel, storeRatingOf } from '../lib/storeRating';
import { isPlaceholder } from '../lib/placeholder';
import { appHref } from '@/lib/routes';
import { isApiConfigured } from '../api/config';

/* ---------- Ícones de linha (SVG local) ---------- */

function Ico({ children, className }: { children: ReactNode; className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>;
}

const SearchIcon = ({ className }: { className?: string }) => <Ico className={className}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></Ico>;
const PinIcon = ({ className }: { className?: string }) => <Ico className={className}><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></Ico>;
const StarIcon = ({ className }: { className?: string }) => <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3-5.8 3 1.1-6.5L2.6 9.4l6.5-.9z" /></svg>;
const GridIcon = ({ className }: { className?: string }) => <Ico className={className}><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></Ico>;
const FunnelIcon = ({ className }: { className?: string }) => <Ico className={className}><path d="M3 5h18l-7 8v6l-4 2v-8z" /></Ico>;
const ArrowRightIcon = ({ className }: { className?: string }) => <Ico className={className}><path d="M4 12h15" /><path d="m13 6 6 6-6 6" /></Ico>;
const SofaIcon = ({ className }: { className?: string }) => <Ico className={className}><path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3" /><path d="M3 11a2 2 0 0 1 2 2v3h14v-3a2 2 0 0 1 2-2" /><path d="M5 19v-3M19 19v-3" /></Ico>;
const TileIcon = ({ className }: { className?: string }) => <Ico className={className}><rect x="3" y="3" width="8" height="8" rx="1" /><rect x="13" y="3" width="8" height="8" rx="1" /><rect x="3" y="13" width="8" height="8" rx="1" /><rect x="13" y="13" width="8" height="8" rx="1" /></Ico>;
const StoneIcon = ({ className }: { className?: string }) => <Ico className={className}><path d="m12 3 9 6-9 12L3 9z" /><path d="M3 9h18M12 3v18M7.5 9 12 21l4.5-12" /></Ico>;
const LampIcon = ({ className }: { className?: string }) => <Ico className={className}><path d="M12 2v4" /><path d="M7 11a5 5 0 0 1 10 0Z" /><path d="M12 11v8" /><path d="M9 21h6" /></Ico>;
const BulbIcon = ({ className }: { className?: string }) => <Ico className={className}><path d="M9 18h6" /><path d="M10 21h4" /><path d="M12 3a6 6 0 0 0-3.8 10.6c.7.6 1.1 1.5 1.1 2.4h5.4c0-.9.4-1.8 1.1-2.4A6 6 0 0 0 12 3Z" /></Ico>;
const HomeIcon = ({ className }: { className?: string }) => <Ico className={className}><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9" /><path d="M10 20v-6h4v6" /></Ico>;
const BuildingIcon = ({ className }: { className?: string }) => <Ico className={className}><rect x="4" y="3" width="16" height="18" rx="1.5" /><path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2" /><path d="M10 21v-3h4v3" /></Ico>;
const HatIcon = ({ className }: { className?: string }) => <Ico className={className}><path d="M4 16a8 8 0 0 1 16 0" /><path d="M2 16h20v3H2z" /><path d="M9 9V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" /></Ico>;
const PlantIcon = ({ className }: { className?: string }) => <Ico className={className}><path d="M12 21v-8" /><path d="M12 13c0-4 3-7 7-7 0 4-3 7-7 7Z" /><path d="M12 13c0-4-3-7-7-7 0 4 3 7 7 7Z" /><path d="M8 21h8" /></Ico>;
const LayersIcon = ({ className }: { className?: string }) => <Ico className={className}><path d="m12 3 9 5-9 5-9-5z" /><path d="m3 13 9 5 9-5" /><path d="m3 17 9 5 9-5" /></Ico>;
const UserPlusIcon = ({ className }: { className?: string }) => <Ico className={className}><circle cx="10" cy="8" r="4" /><path d="M3 21v-1.5A5.5 5.5 0 0 1 8.5 14H11" /><path d="M18 8v6M15 11h6" /></Ico>;
const MonitorIcon = ({ className }: { className?: string }) => <Ico className={className}><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8M12 17v4" /></Ico>;
const SparkleIcon = ({ className }: { className?: string }) => <Ico className={className}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" /></Ico>;
const DiamondIcon = ({ className }: { className?: string }) => <Ico className={className}><path d="m12 3 9 6-9 12L3 9z" /><path d="M3 9h18" /></Ico>;

/* ---------- Categorias e dados ---------- */

const STORE_CATEGORIES = ['Móveis e planejados', 'Revestimentos', 'Pedras e mármores', 'Decoração', 'Iluminação', 'Vidros e esquadrias', 'Construção', 'Paisagismo', 'Segmento a confirmar'] as const;
type StoreCategory = (typeof STORE_CATEGORIES)[number];
/* Lojas cujo segmento ainda não foi confirmado: entram aqui para a soma das categorias bater com o total */
const UNSORTED_CATEGORY: StoreCategory = 'Segmento a confirmar';

const PROJECT_TYPES = ['Residencial', 'Comercial', 'Interiores', 'Reforma', 'Paisagismo', 'Consultoria'] as const;
type ProjectType = (typeof PROJECT_TYPES)[number];

const STORE_TILES: { label: StoreCategory; icon: ReactNode }[] = [
  { label: 'Móveis e planejados', icon: <SofaIcon /> },
  { label: 'Revestimentos', icon: <TileIcon /> },
  { label: 'Pedras e mármores', icon: <StoneIcon /> },
  { label: 'Decoração', icon: <LampIcon /> },
  { label: 'Iluminação', icon: <BulbIcon /> },
  { label: 'Construção', icon: <HomeIcon /> },
];

const PROJECT_TILES: { label: ProjectType; icon: ReactNode }[] = [
  { label: 'Residencial', icon: <HomeIcon /> },
  { label: 'Comercial', icon: <BuildingIcon /> },
  { label: 'Interiores', icon: <SofaIcon /> },
  { label: 'Reforma', icon: <HatIcon /> },
  { label: 'Paisagismo', icon: <PlantIcon /> },
  { label: 'Consultoria', icon: <LayersIcon /> },
];

const STORE_ICONS: Record<StoreCategory, ReactNode> = {
  'Móveis e planejados': <SofaIcon />,
  Revestimentos: <TileIcon />,
  'Pedras e mármores': <StoneIcon />,
  Decoração: <LampIcon />,
  Iluminação: <BulbIcon />,
  'Vidros e esquadrias': <GridIcon />,
  Construção: <HomeIcon />,
  Paisagismo: <PlantIcon />,
  'Segmento a confirmar': <LayersIcon />,
};

/* Imagem e texto do card de destaque de cada item do mega menu */
const CATEGORY_MEDIA: Record<StoreCategory, { image: string; text: string }> = {
  'Móveis e planejados': { image: 'assets/img/stitch/photo-03.webp', text: 'Marcenaria, planejados e mobiliário assinado para cada ambiente.' },
  Revestimentos: { image: 'assets/img/stitch/photo-05.webp', text: 'Porcelanatos, cerâmicas e acabamentos para pisos e paredes.' },
  'Pedras e mármores': { image: 'assets/img/stitch/photo-07.webp', text: 'Mármores, granitos e quartzos para bancadas e superfícies nobres.' },
  Decoração: { image: 'assets/img/stitch/photo-11.webp', text: 'Tecidos, cortinas, papéis de parede e objetos que dão personalidade.' },
  Iluminação: { image: 'assets/img/stitch/photo-14.webp', text: 'Luminárias e projetos de luz para valorizar cada espaço.' },
  'Vidros e esquadrias': { image: 'assets/img/stitch/photo-16.webp', text: 'Vidros, portas e esquadrias com acabamento de alto padrão.' },
  Construção: { image: 'assets/img/stitch/photo-14.webp', text: 'Materiais, gesso, tintas e automação para tirar a obra do papel.' },
  Paisagismo: { image: 'assets/img/stitch/photo-06.webp', text: 'Jardins, áreas externas e projetos verdes para respirar melhor.' },
  'Segmento a confirmar': { image: 'assets/img/stitch/photo-19.webp', text: 'Parceiros que o G+ ainda está validando o segmento de atuação.' },
};

const TYPE_MEDIA: Record<ProjectType, { image: string; text: string }> = {
  Residencial: { image: 'assets/img/stitch/photo-02.webp', text: 'Casas e apartamentos pensados para o jeito de viver de cada família.' },
  Comercial: { image: 'assets/img/stitch/photo-06.webp', text: 'Lojas, escritórios e espaços que vendem e recebem bem.' },
  Interiores: { image: 'assets/img/stitch/photo-10.webp', text: 'Ambientes internos com conforto, função e identidade.' },
  Reforma: { image: 'assets/img/stitch/photo-15.webp', text: 'Renove sem dor de cabeça, com planejamento e acompanhamento.' },
  Paisagismo: { image: 'assets/img/stitch/photo-06.webp', text: 'Áreas verdes e externas integradas à arquitetura.' },
  Consultoria: { image: 'assets/img/stitch/photo-18.webp', text: 'Orientação profissional pontual para decidir com segurança.' },
};

const REGIONS = [
  { value: 'Belém', image: 'assets/img/stitch/photo-12.webp', text: 'Parceiros na capital paraense, prontos para atender sua obra.' },
  { value: 'Ananindeua', image: 'assets/img/stitch/photo-03.webp', text: 'Lojas e profissionais na região metropolitana de Belém.' },
];

const ATTENDANCE_OPTIONS: GSelectOption[] = [
  { value: '', label: 'Atendimento online' },
  { value: 'online', label: 'Online' },
  { value: 'presencial', label: 'Presencial' },
];

const PAGE_SIZE = LIST_PAGE_SIZE;

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function storeCategoryOf(segment: string): StoreCategory | '' {
  const s = normalize(segment);
  if (s.includes('pedra')) return 'Pedras e mármores';
  if (s.includes('revest')) return 'Revestimentos';
  if (s.includes('ilumina')) return 'Iluminação';
  if (s.includes('vidro') || s.includes('esquadria')) return 'Vidros e esquadrias';
  if (s.includes('planejad') || s.includes('marcenaria') || s.includes('move') || s.includes('mobili') || s.includes('colch')) return 'Móveis e planejados';
  if (s.includes('decor') || s.includes('utilidade') || s.includes('tecido') || s.includes('cortina') || s.includes('papel')) return 'Decoração';
  if (s.includes('paisag')) return 'Paisagismo';
  if (s.includes('constru') || s.includes('gesso') || s.includes('tinta') || s.includes('porta') || s.includes('material') || s.includes('automa')) return 'Construção';
  return '';
}

/** Categoria usada nos filtros e contadores: quem não casa com nenhuma vai para "Segmento a confirmar". */
function storeFilterCategoryOf(segment: string): StoreCategory {
  return storeCategoryOf(segment) || UNSORTED_CATEGORY;
}

function projectTypesOf(item: ProfessionalRecord): ProjectType[] {
  const t = normalize(`${item.role} ${item.specialty} ${item.description}`);
  const types: ProjectType[] = [];
  if (t.includes('residencia')) types.push('Residencial');
  if (t.includes('comercia')) types.push('Comercial');
  if (t.includes('interior')) types.push('Interiores');
  if (t.includes('reforma')) types.push('Reforma');
  if (t.includes('paisag')) types.push('Paisagismo');
  if (t.includes('consult')) types.push('Consultoria');
  return types;
}

function scoreOf(item: ProfessionalRecord): number {
  return Number(String(item.score || 0).replace(',', '.'));
}

/* ---------- Cards ---------- */

/* Monograma da loja (mesmo selo do topo da página da loja) */
function storeMonogram(name: string): { initials: string; sub: string } {
  const words = name.trim().split(/\s+/).filter((w) => w && !['de', 'da', 'do', 'das', 'dos', 'e', '&'].includes(w.toLowerCase()));
  const initials = words.length >= 2 ? `${words[0][0]}${words[1][0]}`.toUpperCase() : name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase() || 'G+';
  return { initials, sub: (words[0] || name).slice(0, 9).toUpperCase() };
}


function StoreCard({ item }: { item: StoreRecord }) {
  const confirmed = item.verified === true; /* conta real no banco (selo calculado pelo servidor) */
  const badge = storeMonogram(item.name);
  const logo = (item as { logo?: string }).logo; /* logo enviado pela loja; sem ele fica o monograma */
  const category = storeCategoryOf(item.segment);
  const segment = isPlaceholder(item.segment) ? '' : item.segment; /* sem segmento real, o card não mostra marcador */
  const tags = [category, 'Showroom', 'Atende arquitetos'].filter(Boolean);
  const rating = storeRatingOf(item.id);
  return (
    <article className="gpd-card gpd-store-card">
      <div className="gpd-card-media">
        <img src={assetUrl(item.img)} alt={`Ambiente da loja ${item.name}`} loading="lazy" />
        <div className="gpd-store-head">
          <span className="gpd-store-logo" aria-hidden="true">
            {logo ? <img className="gpd-store-logo-img" src={assetUrl(logo)} alt="" loading="lazy" /> : <><b>{badge.initials}</b><i /><small>{badge.sub}</small></>}
          </span>
          <div className="gpd-store-id">
            <h3>{item.name}</h3>
            <span className="gpd-card-segment">{segment}{confirmed && <VerifiedSeal />}</span>
            {!isApiConfigured() && <span className="gpd-store-rating"><StarIcon /><strong>{rating.scoreLabel}</strong><span>({reviewsLabel(rating.reviews)})</span></span>}
          </div>
        </div>
      </div>
      <div className="gpd-card-body">
        <div className="gpd-store-tags">{tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
        <div className="gpd-store-foot">
          <span className="gpd-card-loc"><PinIcon />{item.city}</span>
          <a className="gpd-card-btn gpd-store-link" href={appHref(`/lojas/${item.id}`)} aria-label={`Visitar loja ${item.name}`}>Visitar loja <ArrowRightIcon /></a>
        </div>
      </div>
    </article>
  );
}

/* ---------- Página ---------- */

/* Barra de filtros: flutuante (cartão ao lado) ou integrada (coluna escura encostada na direita) */
const DIRECTORY_SIDEBAR_KEY = 'gplus-directory-sidebar-v1';

function readSidebarMode(): 'integrada' | 'flutuante' {
  try {
    return localStorage.getItem(DIRECTORY_SIDEBAR_KEY) === 'integrada' ? 'integrada' : 'flutuante';
  } catch {
    return 'flutuante';
  }
}

function DirectoryPage({ ready, kind }: { ready: boolean; kind: 'lojas' | 'profissionais' }) {
  const isStore = kind === 'lojas';
  const data = useDemoData(ready);
  const resultsRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState('');
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [types, setTypes] = useState<ProjectType[]>([]);
  const [region, setRegion] = useState('');
  const [minRating, setMinRating] = useState<number | null>(null);
  const [formats, setFormats] = useState<string[]>([]);
  const [attendance, setAttendance] = useState('');
  const [sort, setSort] = useState('relevance');
  const [page, setPage] = useState(1);
  const [sidebarMode, setSidebarMode] = useState(readSidebarMode);

  const source = isStore ? data?.stores ?? [] : data?.professionals ?? [];

  const filtered = useMemo(() => {
    const term = normalize(query.trim());
    return source.filter((item) => {
      const category = isStore ? storeFilterCategoryOf((item as StoreRecord).segment) : '';
      const itemTypes = isStore ? [] : projectTypesOf(item as ProfessionalRecord);
      const place = isStore ? (item as StoreRecord).city : (item as ProfessionalRecord).place;
      const haystack = normalize(isStore
        ? `${item.name} ${(item as StoreRecord).segment} ${(item as StoreRecord).city} ${(item as StoreRecord).rep} ${(item as StoreRecord).instagram}`
        : `${item.name} ${(item as ProfessionalRecord).role} ${(item as ProfessionalRecord).specialty} ${(item as ProfessionalRecord).place}`);
      if (term && !haystack.includes(term)) return false;
      if (region && !place.includes(region)) return false;
      if (isStore) {
        if (categories.length && (!category || !categories.includes(category))) return false;
      } else {
        if (types.length && !types.some((type) => itemTypes.includes(type))) return false;
        if (minRating !== null && scoreOf(item as ProfessionalRecord) < minRating) return false;
        if (formats.length && !formats.every(() => true)) return false;
      }
      return true;
    });
  }, [source, query, region, categories, types, minRating, formats, isStore]);

  const sorted = useMemo(() => {
    const items = [...filtered];
    if (sort === 'name') items.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    /* Mais populares: melhores avaliações primeiro; na igualdade, quem tem mais avaliações */
    if (sort === 'popular') {
      if (isStore) {
        items.sort((a, b) => {
          const ra = storeRatingOf(a.id);
          const rb = storeRatingOf(b.id);
          return rb.score - ra.score || rb.reviews - ra.reviews;
        });
      } else {
        items.sort((a, b) => scoreOf(b as ProfessionalRecord) - scoreOf(a as ProfessionalRecord) || (b as ProfessionalRecord).projects - (a as ProfessionalRecord).projects);
      }
    }
    return items;
  }, [filtered, sort, isStore]);

  /* "Ver mais": `page` conta quantos blocos de 18 já foram carregados */
  const paged = sorted.slice(0, page * PAGE_SIZE);
  const hasMore = sorted.length > paged.length;

  const resetPage = () => setPage(1);
  const updateQuery = (value: string) => { setQuery(value); resetPage(); };
  const toggleCategory = (category: StoreCategory) => {
    setCategories((current) => current.includes(category) ? current.filter((item) => item !== category) : [...current, category]);
    resetPage();
  };
  const toggleType = (type: ProjectType) => {
    setTypes((current) => current.includes(type) ? current.filter((item) => item !== type) : [...current, type]);
    resetPage();
  };
  const toggleFormat = (format: string) => {
    setFormats((current) => current.includes(format) ? current.filter((item) => item !== format) : [...current, format]);
    resetPage();
  };
  const clearAll = () => {
    setQuery('');
    setCategories([]);
    setTypes([]);
    setRegion('');
    setMinRating(null);
    setFormats([]);
    setAttendance('');
    resetPage();
  };
  /* "Limpar tudo" só aparece quando há algum filtro ativo */
  const hasFilters = Boolean(query.trim() || categories.length || types.length || region || minRating !== null || formats.length || attendance);

  const toggleSidebar = () => {
    const next = sidebarMode === 'integrada' ? 'flutuante' : 'integrada';
    setSidebarMode(next);
    try {
      localStorage.setItem(DIRECTORY_SIDEBAR_KEY, next);
    } catch {
      // sem armazenamento: a escolha vale só nesta visita
    }
  };
  const goToResults = () => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const countLabel = isStore
    ? (sorted.length === 1 ? 'loja e showroom encontrado' : 'lojas e showrooms encontrados')
    : (sorted.length === 1 ? 'arquiteto e escritório encontrado' : 'arquitetos e escritórios encontrados');

  const hero = isStore
    ? {
      icon: <SparkleIcon />,
      title: <>Encontre <em>lojas e showrooms</em><br className="gpd-br" /> para sua obra</>,
      subtitle: 'Descubra um portfólio completo de parceiros em arquitetura, interiores, decoração e construção, em um só lugar.',
      image: 'assets/img/stitch/photo-19.webp',
    }
    : {
      icon: <DiamondIcon />,
      title: <>Encontre <em>Arquitetos</em> para<br className="gpd-br" /> tirar seu projeto do <em>papel</em></>,
      subtitle: 'Explore profissionais e escritórios de arquitetura por especialidade, região e formato de atendimento para planejar sua construção ou reforma.',
      image: 'assets/img/stitch/photo-09.webp',
    };

  /* Opções dos dropdowns e mega menus, com contadores reais do diretório */
  const placeOf = (item: StoreRecord | ProfessionalRecord) => isStore ? (item as StoreRecord).city : (item as ProfessionalRecord).place;
  const heroVariant = 'hero-dark';
  /* "Segmento a confirmar" é um marcador interno: só aparece se ainda houver loja sem segmento. */
  const visibleCategories = STORE_CATEGORIES.filter((category) => category !== UNSORTED_CATEGORY
    || (isStore && source.some((item) => storeFilterCategoryOf((item as StoreRecord).segment) === UNSORTED_CATEGORY)));
  const categoryOptions: GSelectOption[] = [
    { value: '', label: 'Todas as categorias' },
    ...visibleCategories.map((category) => ({
      value: category,
      label: category,
      icon: STORE_ICONS[category],
      count: isStore ? source.filter((item) => storeFilterCategoryOf((item as StoreRecord).segment) === category).length : 0,
      image: assetUrl(CATEGORY_MEDIA[category].image),
      description: CATEGORY_MEDIA[category].text,
    })),
  ];
  const typeOptions: GSelectOption[] = [
    { value: '', label: 'Tipo de projeto' },
    ...PROJECT_TYPES.map((type) => ({
      value: type,
      label: type,
      icon: PROJECT_TILES.find((tile) => tile.label === type)?.icon,
      count: isStore ? 0 : source.filter((item) => projectTypesOf(item as ProfessionalRecord).includes(type)).length,
      image: assetUrl(TYPE_MEDIA[type].image),
      description: TYPE_MEDIA[type].text,
    })),
  ];
  const regionOptions: GSelectOption[] = [
    { value: '', label: 'Todas as regiões' },
    ...REGIONS.map((place) => ({
      value: place.value,
      label: place.value,
      icon: <PinIcon />,
      count: source.filter((item) => placeOf(item).includes(place.value)).length,
      image: assetUrl(place.image),
      description: place.text,
    })),
  ];
  const sideRegionOptions: GSelectOption[] = [{ value: '', label: 'Belém e região' }, ...regionOptions.slice(1).map(({ value, label }) => ({ value, label }))];
  const sortOptions: GSelectOption[] = [
    { value: 'relevance', label: 'Mais relevantes' },
    { value: 'name', label: 'Nome A–Z' },
    { value: 'popular', label: 'Mais populares (melhores avaliações)' },
  ];
  const categoryMega: GSelectMega = {
    kicker: 'Ver lojas por',
    title: 'Categorias',
    icon: <GridIcon />,
    allLabel: 'Ver todas',
    allCount: source.length,
    featureTag: 'Showrooms parceiros',
    feature: { image: assetUrl('assets/img/stitch/photo-19.webp'), title: 'Tudo para sua obra', text: 'Lojas e showrooms de arquitetura, interiores e construção em um só lugar.' },
  };
  const typeMega: GSelectMega = {
    kicker: 'Ver arquitetos por',
    title: 'Tipo de projeto',
    icon: <LayersIcon />,
    allLabel: 'Ver todos',
    allCount: source.length,
    featureTag: 'Especialidades',
    feature: { image: assetUrl('assets/img/stitch/photo-09.webp'), title: 'O profissional certo', text: 'Escolha o tipo de projeto e veja quem tem experiência no que você precisa.' },
    ctaLabel: (option) => `Ver projetos ${option.label.toLowerCase()}`,
  };
  const regionMega: GSelectMega = {
    kicker: isStore ? 'Ver lojas por' : 'Ver arquitetos por',
    title: 'Região',
    icon: <PinIcon />,
    allLabel: 'Ver todas',
    allCount: source.length,
    featureTag: 'Perto de você',
    feature: { image: assetUrl('assets/img/stitch/photo-12.webp'), title: 'Belém e região', text: 'Encontre parceiros na sua cidade para visitar, conversar e fechar negócio.' },
    ctaLabel: (option) => `Ver em ${option.label}`,
  };

  const tiles = isStore ? STORE_TILES : PROJECT_TILES;
  const activeTile = (label: string) => isStore ? categories.includes(label as StoreCategory) : types.includes(label as ProjectType);

  return (
    <PublicLayout>
      <main className="gpd-page">
        <section className="gpd-hero">
          <img className="gpd-hero-bg" src={assetUrl(hero.image)} alt="" aria-hidden="true" />
          <div className="gpd-hero-inner">
            
            <h1 className="gpd-title">{hero.title}</h1>
            <p className="gpd-subtitle">{hero.subtitle}</p>

            <form className="gpd-hero-search is-dark lg-glass" role="search" onSubmit={(event) => { event.preventDefault(); goToResults(); }}>
              <label className="gpd-hs-field gpd-hs-grow">
                <SearchIcon />
                <Input bare
                  type="search"
                  aria-label={isStore ? 'Buscar lojas, produtos ou soluções' : 'Buscar por nome ou especialidade'}
                  placeholder={isStore ? 'Buscar lojas, produtos ou soluções...' : 'Buscar por nome ou especialidade...'}
                  value={query}
                  onChange={(event) => updateQuery(event.target.value)}
                />
              </label>
              <span className="gpd-hs-divider" aria-hidden="true" />
              {isStore ? (
                <>
                  <div className="gpd-hs-select">
                    <GSelect variant={heroVariant} lead={<GridIcon />} ariaLabel="Categoria" options={categoryOptions} mega={categoryMega} value={categories.length === 1 ? categories[0] : ''} onChange={(next) => { setCategories(next ? [next as StoreCategory] : []); resetPage(); }} />
                  </div>
                  <span className="gpd-hs-divider" aria-hidden="true" />
                  <div className="gpd-hs-select">
                    <GSelect variant={heroVariant} lead={<PinIcon />} ariaLabel="Região" options={regionOptions} mega={regionMega} value={region} onChange={(next) => { setRegion(next); resetPage(); }} />
                  </div>
                </>
              ) : (
                <>
                  <div className="gpd-hs-select">
                    <GSelect variant={heroVariant} lead={<PinIcon />} ariaLabel="Região" options={regionOptions} mega={regionMega} value={region} onChange={(next) => { setRegion(next); resetPage(); }} />
                  </div>
                  <span className="gpd-hs-divider" aria-hidden="true" />
                  <div className="gpd-hs-select">
                    <GSelect variant={heroVariant} lead={<LayersIcon />} ariaLabel="Tipo de projeto" options={typeOptions} mega={typeMega} value={types.length === 1 ? types[0] : ''} onChange={(next) => { setTypes(next ? [next as ProjectType] : []); resetPage(); }} />
                  </div>
                  <span className="gpd-hs-divider" aria-hidden="true" />
                  <div className="gpd-hs-select">
                    <GSelect variant={heroVariant} lead={<MonitorIcon />} ariaLabel="Formato de atendimento" options={ATTENDANCE_OPTIONS} value={attendance} onChange={(next) => { setAttendance(next); setFormats(next ? [next] : []); resetPage(); }} />
                  </div>
                </>
              )}
            </form>
          </div>
        </section>

        {/* Categorias + resultados + barra de filtros; encostada, a barra sobe até o banner */}
        <div className={`gpd-body is-${sidebarMode}`}>
        <section className="gpd-categories is-dark" aria-label={isStore ? 'Categorias de lojas' : 'Tipos de projeto'}>
          <div className="gpd-categories-grid">
            {tiles.map((tile) => (
              <Button variant="bare"
                type="button"
                key={tile.label}
                className={`gpd-cat-card${activeTile(tile.label) ? ' is-active' : ''}`}
                aria-pressed={activeTile(tile.label)}
                onClick={() => {
                  if (isStore) toggleCategory(tile.label as StoreCategory);
                  else toggleType(tile.label as ProjectType);
                  goToResults();
                }}
              >
                <span className="gpd-cat-icon">{tile.icon}</span>
                <span>{tile.label}</span>
              </Button>
            ))}
          </div>
        </section>

        <section className="gpd-results">
          <div className="gpd-layout">
            <div className="gpd-results-main" ref={resultsRef}>
              <h2 className="sr-only">{isStore ? 'Lojas e showrooms encontrados' : 'Profissionais encontrados'}</h2>
              {!data ? (
                <div className="gpd-loading" role="status">Carregando diretório demonstrativo…</div>
              ) : (
                <>
                  <div className="gpd-toolbar">
                    <p className="gpd-count"><strong>{sorted.length}</strong> {countLabel}</p>
                    <div className="gpd-toolbar-right">
                      <GSelect variant="toolbar" ariaLabel="Ordenar resultados" options={sortOptions} value={sort} onChange={(next) => { setSort(next); resetPage(); }} />
                    </div>
                  </div>

                  {sorted.length === 0 ? (
                    <div className="gpd-empty">
                      <strong>Nenhum resultado encontrado</strong>
                      <p>Tente outro termo de busca ou limpe os filtros.</p>
                      <Button variant="bare" type="button" onClick={clearAll}>Limpar filtros</Button>
                    </div>
                  ) : (
                    <>
                      <PromoGrid placement={kind} className={`gpd-grid ${isStore ? 'is-stores' : 'is-pros'}`}>
                        {paged.map((item) => isStore
                          ? <StoreCard key={item.id} item={item as StoreRecord} />
                          : <ProfessionalCard key={item.id} item={item as ProfessionalRecord} />)}
                      </PromoGrid>
                      {hasMore && <LoadMoreButton onClick={() => setPage(page + 1)} />}
                    </>
                  )}
                </>
              )}
            </div>

            <div className="gpd-aside">
            <aside className="gpd-sidebar" aria-label="Filtros">
              <form className="gpd-filter-panel" onSubmit={(event) => { event.preventDefault(); goToResults(); }}>
                <div className="gpd-filter-head">
                  <h2 className="gpd-filter-title">{!isStore && <FunnelIcon />}{isStore ? 'Filtros' : 'Filtrar resultados'}</h2>
                  <div className="gpd-filter-actions">
                    {hasFilters && <Button variant="bare" type="button" className="gpd-clear-btn" onClick={clearAll}>Limpar tudo</Button>}
                    <Button
                      variant="bare"
                      type="button"
                      className="gpd-sidebar-toggle"
                      onClick={toggleSidebar}
                      aria-pressed={sidebarMode === 'integrada'}
                      aria-label="Barra lateral integrada"
                      title={sidebarMode === 'integrada' ? 'Soltar a barra lateral' : 'Encostar a barra lateral'}
                    >
                      <PanelRight aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                <div className="gpd-filter-scroll">
                <label className="gpd-field-label" htmlFor="gpd-side-search">Buscar</label>
                <div className="gpd-dark-input">
                  <SearchIcon />
                  <Input bare
                    id="gpd-side-search"
                    type="search"
                    aria-label={isStore ? 'Buscar lojas no diretório' : 'Buscar arquitetos no diretório'}
                    placeholder={isStore ? 'Nome da loja ou produto...' : 'Nome ou especialidade...'}
                    value={query}
                    onChange={(event) => updateQuery(event.target.value)}
                  />
                </div>

                {isStore ? (
                  <>
                    <label className="gpd-field-label" htmlFor="gpd-side-segment">Segmento</label>
                    <GSelect id="gpd-side-segment" variant="dark" options={categoryOptions} value={categories.length === 1 ? categories[0] : ''} onChange={(next) => { setCategories(next ? [next as StoreCategory] : []); resetPage(); }} />

                    <label className="gpd-field-label" htmlFor="gpd-side-region">Localização</label>
                    <GSelect id="gpd-side-region" variant="dark" options={sideRegionOptions} value={region} onChange={(next) => { setRegion(next); resetPage(); }} />

                    <div className="gpd-field-label">Categorias</div>
                    <div className="gpd-check-list">
                      {visibleCategories.map((category) => (
                        <label className="gpd-check" key={category}>
                          <Checkbox className="gpd-check-box" checked={categories.includes(category)} onCheckedChange={() => toggleCategory(category)} />
                          <span>{category}</span>
                        </label>
                      ))}
                    </div>

                    <div className="gpd-field-label">Avaliação mínima <span className="gpd-soon">em breve</span></div>
                    <div className="gpd-rating-list is-disabled" aria-disabled="true">
                      {[5, 4, 3, 2].map((value) => (
                        <div className="gpd-radio-row" key={value}>
                          <span className="gpd-radio-dot" />
                          <span className="gpd-stars" aria-hidden="true">
                            {[1, 2, 3, 4, 5].map((star) => <span key={star} className={star <= value ? '' : 'is-off'}>★</span>)}
                          </span>
                          <span>{value},0{value === 5 ? '' : ' ou mais'}</span>
                        </div>
                      ))}
                    </div>
                    <div className="gpd-filter-note">Avaliações das lojas entram no ar após a validação dos vínculos pelo G+.</div>
                  </>
                ) : (
                  <>
                    <div className="gpd-field-label">Tipo de projeto</div>
                    <div className="gpd-check-list">
                      <label className="gpd-check">
                        <Checkbox className="gpd-check-box" checked={types.length === 0} onCheckedChange={() => { setTypes([]); resetPage(); }} />
                        <span>Todos os tipos</span>
                      </label>
                      {PROJECT_TYPES.map((type) => (
                        <label className="gpd-check" key={type}>
                          <Checkbox className="gpd-check-box" checked={types.includes(type)} onCheckedChange={() => toggleType(type)} />
                          <span>{type}</span>
                        </label>
                      ))}
                    </div>

                    <label className="gpd-field-label" htmlFor="gpd-side-region">Região</label>
                    <GSelect id="gpd-side-region" variant="dark" options={regionOptions} value={region} onChange={(next) => { setRegion(next); resetPage(); }} />

                    <div className="gpd-field-label">Formato de atendimento</div>
                    <div className="gpd-check-list">
                      <label className="gpd-check">
                        <Checkbox className="gpd-check-box" checked={formats.includes('presencial')} onCheckedChange={() => { setAttendance(''); toggleFormat('presencial'); }} />
                        <span>Presencial</span>
                      </label>
                      <label className="gpd-check">
                        <Checkbox className="gpd-check-box" checked={formats.includes('online')} onCheckedChange={() => { setAttendance(''); toggleFormat('online'); }} />
                        <span>Online</span>
                      </label>
                    </div>

                    <div className="gpd-field-label">Avaliação mínima</div>
                    <RadioGroup className="gpd-rating-list" aria-label="Avaliação mínima" name={`gpd-rating-${kind}`} value={minRating === null ? '' : String(minRating)} onValueChange={(next) => { setMinRating(Number(next)); resetPage(); }}>
                      {[5, 4, 3, 2].map((value) => (
                        <label className="gpd-radio-row" key={value}>
                          <RadioGroupItem
                            value={String(value)}
                            className="gpd-radio-dot"
                            onClick={() => { if (minRating === value) { setMinRating(null); resetPage(); } }}
                          />
                          <span className="gpd-stars" aria-hidden="true">
                            {[1, 2, 3, 4, 5].map((star) => <span key={star} className={star <= value ? '' : 'is-off'}>★</span>)}
                          </span>
                          <span>{value},0{value === 5 ? '' : ' ou mais'}</span>
                        </label>
                      ))}
                    </RadioGroup>

                    <div className="gpd-filter-note">Perfis demonstrativos. Especialidades, avaliações e atendimento serão validados pelo G+.</div>
                  </>
                )}

                {!isStore && (
                  <div className="gpd-promo">
                    <span className="gpd-promo-icon"><UserPlusIcon /></span>
                    <h3>É arquiteto(a) do G+?</h3>
                    <p>Crie seu perfil, divulgue seus projetos e receba novas oportunidades.</p>
                    <a href={appHref('/cadastro')}>Cadastrar meu perfil <ArrowRightIcon /></a>
                  </div>
                )}
                </div>

                <div className="gpd-filter-foot">
                  <Button variant="bare" className="gpd-apply-btn" type="submit"><FunnelIcon />Aplicar filtros</Button>
                </div>
              </form>
            </aside>
          </div>
        </div>
        </section>
        </div>
      </main>
    </PublicLayout>
  );
}

export function StoresDirectoryPage({ ready }: { ready: boolean }) {
  return <DirectoryPage ready={ready} kind="lojas" />;
}

export function ProfessionalsDirectoryPage({ ready }: { ready: boolean }) {
  return <DirectoryPage ready={ready} kind="profissionais" />;
}
