import { useMemo, useRef, useState, type ReactNode } from 'react';
import PublicLayout from './PublicLayout';
import { assetUrl, useLegacyData, type LegacyProfessional, type LegacyStore } from './useLegacyData';
import './directory.css';

/* ---------- Ícones de linha (SVG local) ---------- */

function Ico({ children, className }: { children: ReactNode; className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>;
}

const SearchIcon = ({ className }: { className?: string }) => <Ico className={className}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></Ico>;
const PinIcon = ({ className }: { className?: string }) => <Ico className={className}><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></Ico>;
const StarIcon = ({ className }: { className?: string }) => <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3-5.8 3 1.1-6.5L2.6 9.4l6.5-.9z" /></svg>;
const GridIcon = ({ className }: { className?: string }) => <Ico className={className}><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></Ico>;
const ListIcon = ({ className }: { className?: string }) => <Ico className={className}><path d="M8 6h13M8 12h13M8 18h13" /><circle cx="3.5" cy="6" r=".9" fill="currentColor" stroke="none" /><circle cx="3.5" cy="12" r=".9" fill="currentColor" stroke="none" /><circle cx="3.5" cy="18" r=".9" fill="currentColor" stroke="none" /></Ico>;
const ChevronDownIcon = ({ className }: { className?: string }) => <Ico className={className}><path d="m6 9 6 6 6-6" /></Ico>;
const ChevronLeftIcon = ({ className }: { className?: string }) => <Ico className={className}><path d="m15 18-6-6 6-6" /></Ico>;
const ChevronRightIcon = ({ className }: { className?: string }) => <Ico className={className}><path d="m9 18 6-6-6-6" /></Ico>;
const FunnelIcon = ({ className }: { className?: string }) => <Ico className={className}><path d="M3 5h18l-7 8v6l-4 2v-8z" /></Ico>;
const ArrowRightIcon = ({ className }: { className?: string }) => <Ico className={className}><path d="M4 12h15" /><path d="m13 6 6 6-6 6" /></Ico>;
const CheckIcon = ({ className }: { className?: string }) => <Ico className={className}><path d="m5 12 4 4 10-10" /></Ico>;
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

const STORE_CATEGORIES = ['Móveis e planejados', 'Revestimentos', 'Pedras e mármores', 'Decoração', 'Iluminação', 'Vidros e esquadrias', 'Construção', 'Paisagismo'] as const;
type StoreCategory = (typeof STORE_CATEGORIES)[number];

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

const PAGE_SIZE = 9;

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function storeCategoryOf(segment: string): StoreCategory | '' {
  const s = normalize(segment);
  if (s.includes('pedra')) return 'Pedras e mármores';
  if (s.includes('revest')) return 'Revestimentos';
  if (s.includes('ilumina')) return 'Iluminação';
  if (s.includes('vidro')) return 'Vidros e esquadrias';
  if (s.includes('planejad') || s.includes('move') || s.includes('mobili') || s.includes('colch')) return 'Móveis e planejados';
  if (s.includes('decor') || s.includes('tecido') || s.includes('cortina') || s.includes('papel')) return 'Decoração';
  if (s.includes('paisag')) return 'Paisagismo';
  if (s.includes('constru') || s.includes('gesso') || s.includes('tinta') || s.includes('porta') || s.includes('material') || s.includes('automa')) return 'Construção';
  return '';
}

function projectTypesOf(item: LegacyProfessional): ProjectType[] {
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

function scoreOf(item: LegacyProfessional): number {
  return Number(String(item.score || 0).replace(',', '.'));
}

/* ---------- Cards ---------- */

function StoreCard({ item }: { item: LegacyStore }) {
  const confirmed = item.status.startsWith('Vínculo');
  return (
    <article className="gpd-card gpd-store-card">
      <div className="gpd-card-media">
        <img src={assetUrl(item.img)} alt={`Ambiente da loja ${item.name}`} loading="lazy" />
        <span className={`gpd-card-chip ${confirmed ? 'is-confirmed' : 'is-neutral'}`}>{confirmed ? 'Vínculo confirmado' : 'Cadastro histórico'}</span>
      </div>
      <div className="gpd-card-body">
        <h3>{item.name}</h3>
        <span className="gpd-card-segment">{item.segment}</span>
        <span className="gpd-card-loc"><PinIcon />{item.city}</span>
        <a className="gpd-card-btn" href={`#/lojas/${item.id}`}>Visitar loja <ArrowRightIcon /></a>
      </div>
    </article>
  );
}

function ProfessionalCard({ item }: { item: LegacyProfessional }) {
  const types = projectTypesOf(item);
  const tags = types.length ? types : [item.specialty];
  return (
    <article className="gpd-card gpd-pro-card">
      <div className="gpd-card-media gpd-pro-media">
        <img src={assetUrl(item.cover)} alt={`Projeto de ${item.name}`} loading="lazy" />
        <span className="gpd-card-chip is-neutral">Exemplo de perfil</span>
        <span className="gpd-card-chip is-online">Online</span>
      </div>
      <div className="gpd-card-body">
        <div className="gpd-pro-top">
          <h3>{item.name}</h3>
          <span className="gpd-pro-rating"><StarIcon />{item.score}</span>
        </div>
        <span className="gpd-pro-role">{item.role}</span>
        <p className="gpd-pro-desc">{item.description}</p>
        <div className="gpd-pro-tags">{tags.map((tag) => <span className="gpd-pro-tag" key={tag}>{tag}</span>)}</div>
        <span className="gpd-card-loc"><PinIcon />{item.place}</span>
        <a className="gpd-card-btn gpd-pro-btn" href={`#/profissionais/${item.id}`}>Saber mais <ArrowRightIcon /></a>
      </div>
    </article>
  );
}

/* ---------- Página ---------- */

function DirectoryPage({ ready, kind }: { ready: boolean; kind: 'lojas' | 'profissionais' }) {
  const isStore = kind === 'lojas';
  const data = useLegacyData(ready);
  const resultsRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState('');
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [types, setTypes] = useState<ProjectType[]>([]);
  const [region, setRegion] = useState('');
  const [minRating, setMinRating] = useState<number | null>(null);
  const [formats, setFormats] = useState<string[]>([]);
  const [attendance, setAttendance] = useState('');
  const [sort, setSort] = useState('relevance');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [page, setPage] = useState(1);

  const source = isStore ? data?.stores ?? [] : data?.professionals ?? [];

  const filtered = useMemo(() => {
    const term = normalize(query.trim());
    return source.filter((item) => {
      const category = isStore ? storeCategoryOf((item as LegacyStore).segment) : '';
      const itemTypes = isStore ? [] : projectTypesOf(item as LegacyProfessional);
      const place = isStore ? (item as LegacyStore).city : (item as LegacyProfessional).place;
      const haystack = normalize(isStore
        ? `${item.name} ${(item as LegacyStore).segment} ${(item as LegacyStore).city} ${(item as LegacyStore).rep} ${(item as LegacyStore).instagram}`
        : `${item.name} ${(item as LegacyProfessional).role} ${(item as LegacyProfessional).specialty} ${(item as LegacyProfessional).place}`);
      if (term && !haystack.includes(term)) return false;
      if (region && !place.includes(region)) return false;
      if (isStore) {
        if (categories.length && (!category || !categories.includes(category))) return false;
      } else {
        if (types.length && !types.some((type) => itemTypes.includes(type))) return false;
        if (minRating !== null && scoreOf(item as LegacyProfessional) < minRating) return false;
        if (formats.length && !formats.every(() => true)) return false;
      }
      return true;
    });
  }, [source, query, region, categories, types, minRating, formats, isStore]);

  const sorted = useMemo(() => {
    const items = [...filtered];
    if (sort === 'name') items.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    if (sort === 'rating' && !isStore) items.sort((a, b) => scoreOf(b as LegacyProfessional) - scoreOf(a as LegacyProfessional));
    return items;
  }, [filtered, sort, isStore]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const paged = sorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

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
  const goToResults = () => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const countLabel = isStore
    ? (sorted.length === 1 ? 'loja e showroom encontrado' : 'lojas e showrooms encontrados')
    : (sorted.length === 1 ? 'arquiteto e escritório encontrado' : 'arquitetos e escritórios encontrados');

  const hero = isStore
    ? {
      kicker: 'SHOWROOMS E SOLUÇÕES',
      icon: <SparkleIcon />,
      title: <>Encontre <em>lojas e showrooms</em><br className="gpd-br" /> para sua obra</>,
      subtitle: 'Descubra um portfólio completo de parceiros em arquitetura, interiores, decoração e construção, em um só lugar.',
      image: 'assets/img/stitch/photo-19.webp',
    }
    : {
      kicker: 'DIRETÓRIO DE ARQUITETOS',
      icon: <DiamondIcon />,
      title: <>Encontre <em>Arquitetos</em> para<br className="gpd-br" /> tirar seu projeto do <em>papel</em></>,
      subtitle: 'Explore profissionais e escritórios de arquitetura por especialidade, região e formato de atendimento para planejar sua construção ou reforma.',
      image: 'assets/img/stitch/photo-09.webp',
    };

  const tiles = isStore ? STORE_TILES : PROJECT_TILES;
  const activeTile = (label: string) => isStore ? categories.includes(label as StoreCategory) : types.includes(label as ProjectType);

  return (
    <PublicLayout>
      <main className="gpd-page">
        <section className="gpd-hero">
          <img className="gpd-hero-bg" src={assetUrl(hero.image)} alt="" aria-hidden="true" />
          <div className="gpd-hero-inner">
            <span className="gpd-kicker">{hero.icon}{hero.kicker}</span>
            <h1 className="gpd-title">{hero.title}</h1>
            <p className="gpd-subtitle">{hero.subtitle}</p>

            <form className={`gpd-hero-search ${isStore ? 'is-light' : 'is-dark'}`} role="search" onSubmit={(event) => { event.preventDefault(); goToResults(); }}>
              <label className="gpd-hs-field gpd-hs-grow">
                <SearchIcon />
                <input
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
                  <label className="gpd-hs-select">
                    <span className="sr-only">Todas as categorias</span>
                    <select aria-label="Todas as categorias" value={categories.length === 1 ? categories[0] : ''} onChange={(event) => { setCategories(event.target.value ? [event.target.value as StoreCategory] : []); resetPage(); }}>
                      <option value="">Todas as categorias</option>
                      {STORE_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
                    </select>
                    <ChevronDownIcon className="gpd-chevron" />
                  </label>
                  <span className="gpd-hs-divider" aria-hidden="true" />
                  <label className="gpd-hs-select">
                    <span className="sr-only">Todas as regiões</span>
                    <select aria-label="Todas as regiões" value={region} onChange={(event) => { setRegion(event.target.value); resetPage(); }}>
                      <option value="">Todas as regiões</option>
                      <option value="Belém">Belém</option>
                      <option value="Ananindeua">Ananindeua</option>
                    </select>
                    <ChevronDownIcon className="gpd-chevron" />
                  </label>
                </>
              ) : (
                <>
                  <label className="gpd-hs-select">
                    <PinIcon className="gpd-hs-lead" />
                    <span className="sr-only">Todas as regiões</span>
                    <select aria-label="Todas as regiões" value={region} onChange={(event) => { setRegion(event.target.value); resetPage(); }}>
                      <option value="">Todas as regiões</option>
                      <option value="Belém">Belém</option>
                      <option value="Ananindeua">Ananindeua</option>
                    </select>
                    <ChevronDownIcon className="gpd-chevron" />
                  </label>
                  <span className="gpd-hs-divider" aria-hidden="true" />
                  <label className="gpd-hs-select">
                    <LayersIcon className="gpd-hs-lead" />
                    <span className="sr-only">Tipo de projeto</span>
                    <select aria-label="Tipo de projeto" value={types.length === 1 ? types[0] : ''} onChange={(event) => { setTypes(event.target.value ? [event.target.value as ProjectType] : []); resetPage(); }}>
                      <option value="">Tipo de projeto</option>
                      {PROJECT_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                    </select>
                    <ChevronDownIcon className="gpd-chevron" />
                  </label>
                  <span className="gpd-hs-divider" aria-hidden="true" />
                  <label className="gpd-hs-select">
                    <MonitorIcon className="gpd-hs-lead" />
                    <span className="sr-only">Atendimento online</span>
                    <select aria-label="Atendimento online" value={attendance} onChange={(event) => { const value = event.target.value; setAttendance(value); setFormats(value ? [value] : []); resetPage(); }}>
                      <option value="">Atendimento online</option>
                      <option value="online">Online</option>
                      <option value="presencial">Presencial</option>
                    </select>
                    <ChevronDownIcon className="gpd-chevron" />
                  </label>
                </>
              )}
            </form>
          </div>
        </section>

        <section className={`gpd-categories${isStore ? '' : ' is-dark'}`} aria-label={isStore ? 'Categorias de lojas' : 'Tipos de projeto'}>
          <div className="gpd-categories-grid">
            {tiles.map((tile) => (
              <button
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
              </button>
            ))}
          </div>
        </section>

        <section className="gpd-results" ref={resultsRef}>
          <div className="gpd-layout">
            <div className="gpd-results-main">
              <h2 className="sr-only">{isStore ? 'Lojas e showrooms encontrados' : 'Profissionais encontrados'}</h2>
              {!data ? (
                <div className="gpd-loading" role="status">Carregando diretório demonstrativo…</div>
              ) : (
                <>
                  <div className="gpd-toolbar">
                    <p className="gpd-count"><strong>{sorted.length}</strong> {countLabel}</p>
                    <div className="gpd-toolbar-right">
                      <div className="gpd-view-toggle" role="group" aria-label="Visualização dos resultados">
                        <button type="button" className={view === 'grid' ? 'is-active' : ''} aria-label="Visualização em grade" aria-pressed={view === 'grid'} onClick={() => setView('grid')}><GridIcon /></button>
                        <button type="button" className={view === 'list' ? 'is-active' : ''} aria-label="Visualização em lista" aria-pressed={view === 'list'} onClick={() => setView('list')}><ListIcon /></button>
                      </div>
                      <label className="gpd-sort">
                        <span className="sr-only">Ordenar resultados</span>
                        <select value={sort} onChange={(event) => { setSort(event.target.value); resetPage(); }}>
                          <option value="relevance">Mais relevantes</option>
                          <option value="name">Nome A–Z</option>
                          {!isStore && <option value="rating">Melhor avaliados</option>}
                        </select>
                        <ChevronDownIcon />
                      </label>
                    </div>
                  </div>

                  {sorted.length === 0 ? (
                    <div className="gpd-empty">
                      <strong>Nenhum resultado encontrado</strong>
                      <p>Tente outro termo de busca ou limpe os filtros.</p>
                      <button type="button" onClick={clearAll}>Limpar filtros</button>
                    </div>
                  ) : (
                    <>
                      <div className={`gpd-grid${view === 'list' ? ' is-list' : ''}`}>
                        {paged.map((item) => isStore
                          ? <StoreCard key={item.id} item={item as LegacyStore} />
                          : <ProfessionalCard key={item.id} item={item as LegacyProfessional} />)}
                      </div>
                      {pageCount > 1 && (
                        <nav className="gpd-pagination" aria-label="Paginação dos resultados">
                          <button type="button" className="gpd-page-arrow" aria-label="Página anterior" disabled={safePage === 1} onClick={() => setPage(Math.max(1, safePage - 1))}><ChevronLeftIcon /></button>
                          {Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => (
                            <button type="button" key={number} className={`gpd-page-btn${number === safePage ? ' is-active' : ''}`} aria-current={number === safePage ? 'page' : undefined} onClick={() => setPage(number)}>{number}</button>
                          ))}
                          <button type="button" className="gpd-page-arrow" aria-label="Próxima página" disabled={safePage === pageCount} onClick={() => setPage(Math.min(pageCount, safePage + 1))}><ChevronRightIcon /></button>
                        </nav>
                      )}
                    </>
                  )}
                </>
              )}
            </div>

            <aside className="gpd-sidebar">
              <form className="gpd-filter-panel" onSubmit={(event) => { event.preventDefault(); goToResults(); }}>
                <div className="gpd-filter-head">
                  <h2 className="gpd-filter-title">{!isStore && <FunnelIcon />}{isStore ? 'Filtros' : 'Filtrar resultados'}</h2>
                  <button type="button" onClick={clearAll}>Limpar tudo</button>
                </div>

                <label className="gpd-field-label" htmlFor="gpd-side-search">Buscar</label>
                <div className="gpd-dark-input">
                  <SearchIcon />
                  <input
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
                    <div className="gpd-dark-select">
                      <select id="gpd-side-segment" value={categories.length === 1 ? categories[0] : ''} onChange={(event) => { setCategories(event.target.value ? [event.target.value as StoreCategory] : []); resetPage(); }}>
                        <option value="">Todas as categorias</option>
                        {STORE_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
                      </select>
                      <ChevronDownIcon />
                    </div>

                    <label className="gpd-field-label" htmlFor="gpd-side-region">Localização</label>
                    <div className="gpd-dark-select">
                      <select id="gpd-side-region" value={region} onChange={(event) => { setRegion(event.target.value); resetPage(); }}>
                        <option value="">Belém e região</option>
                        <option value="Belém">Belém</option>
                        <option value="Ananindeua">Ananindeua</option>
                      </select>
                      <ChevronDownIcon />
                    </div>

                    <div className="gpd-field-label">Categorias</div>
                    <div className="gpd-check-list">
                      {STORE_CATEGORIES.map((category) => (
                        <label className="gpd-check" key={category}>
                          <input type="checkbox" checked={categories.includes(category)} onChange={() => toggleCategory(category)} />
                          <span className="gpd-check-box"><CheckIcon /></span>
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
                        <input type="checkbox" checked={types.length === 0} onChange={() => { setTypes([]); resetPage(); }} />
                        <span className="gpd-check-box"><CheckIcon /></span>
                        <span>Todos os tipos</span>
                      </label>
                      {PROJECT_TYPES.map((type) => (
                        <label className="gpd-check" key={type}>
                          <input type="checkbox" checked={types.includes(type)} onChange={() => toggleType(type)} />
                          <span className="gpd-check-box"><CheckIcon /></span>
                          <span>{type}</span>
                        </label>
                      ))}
                    </div>

                    <label className="gpd-field-label" htmlFor="gpd-side-region">Região</label>
                    <div className="gpd-dark-select">
                      <select id="gpd-side-region" value={region} onChange={(event) => { setRegion(event.target.value); resetPage(); }}>
                        <option value="">Todas as regiões</option>
                        <option value="Belém">Belém</option>
                        <option value="Ananindeua">Ananindeua</option>
                      </select>
                      <ChevronDownIcon />
                    </div>

                    <div className="gpd-field-label">Formato de atendimento</div>
                    <div className="gpd-check-list">
                      <label className="gpd-check">
                        <input type="checkbox" checked={formats.includes('presencial')} onChange={() => { setAttendance(''); toggleFormat('presencial'); }} />
                        <span className="gpd-check-box"><CheckIcon /></span>
                        <span>Presencial</span>
                      </label>
                      <label className="gpd-check">
                        <input type="checkbox" checked={formats.includes('online')} onChange={() => { setAttendance(''); toggleFormat('online'); }} />
                        <span className="gpd-check-box"><CheckIcon /></span>
                        <span>Online</span>
                      </label>
                    </div>

                    <div className="gpd-field-label">Avaliação mínima</div>
                    <div className="gpd-rating-list">
                      {[5, 4, 3, 2].map((value) => (
                        <label className="gpd-radio-row" key={value}>
                          <input
                            type="radio"
                            name={`gpd-rating-${kind}`}
                            checked={minRating === value}
                            onChange={() => { setMinRating(value); resetPage(); }}
                            onClick={() => { if (minRating === value) { setMinRating(null); resetPage(); } }}
                          />
                          <span className="gpd-radio-dot" />
                          <span className="gpd-stars" aria-hidden="true">
                            {[1, 2, 3, 4, 5].map((star) => <span key={star} className={star <= value ? '' : 'is-off'}>★</span>)}
                          </span>
                          <span>{value},0{value === 5 ? '' : ' ou mais'}</span>
                        </label>
                      ))}
                    </div>

                    <div className="gpd-filter-note">Perfis demonstrativos. Especialidades, avaliações e atendimento serão validados pelo G+.</div>
                  </>
                )}

                <button className="gpd-apply-btn" type="submit"><FunnelIcon />Aplicar filtros</button>
              </form>

              {!isStore && (
                <div className="gpd-promo">
                  <span className="gpd-promo-icon"><UserPlusIcon /></span>
                  <h3>É arquiteto(a) do G+?</h3>
                  <p>Crie seu perfil, divulgue seus projetos e receba novas oportunidades.</p>
                  <a href="#/cadastro">Cadastrar meu perfil <ArrowRightIcon /></a>
                </div>
              )}
            </aside>
          </div>

          {isStore && (
            <div className="gpd-cta" style={{ backgroundImage: `linear-gradient(90deg, #14110D 0%, #14110D 42%, rgba(20,17,13,.8) 62%, rgba(20,17,13,.35) 100%), url(${assetUrl('assets/img/stitch/photo-14.webp')})` }}>
              <h2>Sua loja no<br /><em>ecossistema G+</em></h2>
              <p>Mais visibilidade, conexões com arquitetos, geração de demandas e benefícios exclusivos.</p>
              <a className="gpd-cta-btn" href="#/cadastro">Quero ser parceiro <ArrowRightIcon /></a>
            </div>
          )}
        </section>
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
