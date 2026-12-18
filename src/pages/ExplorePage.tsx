import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { LoadMoreButton, useLoadMore } from './LoadMore';
import PublicLayout from './PublicLayout';
import { assetUrl, useLegacyData, type LegacyProfessional, type LegacyStore } from './useLegacyData';

export function StoreCard({ item, favorite }: { item: LegacyStore; favorite: boolean }) {
  const confirmed = item.status.startsWith('Vínculo');
  return <article className="photo-card store-card"><div className="store-image"><img src={assetUrl(item.img)} alt="Referência ilustrativa de ambiente" /><span className={`image-chip${confirmed ? '' : ' is-dark'}`}>{confirmed ? 'Vínculo confirmado' : 'Cadastro histórico'}</span><button className="favorite-btn" type="button" data-action="favorite" data-id={item.id} aria-label={`${favorite ? 'Remover dos favoritos' : 'Favoritar'} ${item.name}`} aria-pressed={favorite}>♥</button></div>
    <div className="photo-card-body"><div className="eyebrow">{item.segment}</div><h3>{item.name}</h3><p className="pro-card-meta">{item.city}</p><div className="card-foot"><span>{item.instagram}</span><a href={`#/lojas/${item.id}`}>Visitar ↗</a></div></div>
  </article>;
}

export function ProfessionalCard({ item }: { item: LegacyProfessional }) {
  return <article className="photo-card"><div className="professional-cover"><img src={assetUrl(item.cover)} alt={`Projeto de ${item.name}`} /><span className="image-chip">Perfil em destaque</span></div>
    <div className="photo-card-body"><div className="pro-card-top"><img src={assetUrl(item.img)} className="mini-profile" alt={item.name} /><div className="min-w-0"><h3>{item.name}</h3><div className="pro-card-role">{item.role}</div></div></div><p className="pro-card-spec">{item.specialty}</p><div className="pro-card-meta"><span>{item.place}</span><span className="pro-card-rating">★ {item.score}</span></div><div className="card-foot"><span>{item.projects} projetos</span><a href={`#/profissionais/${item.id}`}>Ver perfil ↗</a></div></div>
  </article>;
}

export default function ExplorePage({ ready, kind }: { ready: boolean; kind: 'lojas' | 'profissionais' }) {
  const params = new URLSearchParams(useLocation().search);
  const [query, setQuery] = useState(params.get('q') || '');
  const [category, setCategory] = useState('');
  const [city, setCity] = useState('');
  const [sort, setSort] = useState('relevance');
  const [map, setMap] = useState(params.get('mapa') === '1');
  const data = useLegacyData(ready);
  const isStore = kind === 'lojas';
  const source = isStore ? data?.stores ?? [] : data?.professionals ?? [];
  const categoryOf = (item: LegacyStore | LegacyProfessional) => 'segment' in item ? item.segment : item.specialty;
  const cityOf = (item: LegacyStore | LegacyProfessional) => 'city' in item ? item.city : item.place;
  const categories = [...new Set(source.map(categoryOf))];
  const visible = source.filter((item) => `${item.name} ${categoryOf(item)} ${cityOf(item)} ${'rep' in item ? item.rep : item.role}`.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR')) && (!category || categoryOf(item) === category) && (!city || cityOf(item).includes(city)));
  if (sort === 'name') visible.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  if (sort === 'rating') visible.sort((a, b) => Number(String(b.score || 0).replace(',', '.')) - Number(String(a.score || 0).replace(',', '.')));
  const pager = useLoadMore(visible, `${kind}|${query}|${category}|${city}|${sort}`);
  const clear = () => { setQuery(''); setCategory(''); setCity(''); };

  return <PublicLayout><main className="public-page"><div className="container-wide">
    <div className="breadcrumb"><a href="#/">Início</a> / Explorar</div><div className="explore-heading"><div><span className="section-kicker">{isStore ? 'G+ BUSINESS' : 'DESCOBERTA G+'}</span><h1 className="display-title">{isStore ? 'Lojas e soluções' : 'Profissionais G+'}</h1><p className="section-copy">{isStore ? 'Explore as lojas listadas na base histórica, confira o status do vínculo e conheça seus segmentos.' : 'Encontre arquitetos e designers por especialidade, estilo e localização.'}</p></div><div className="segmented"><a className={!isStore ? 'selected' : ''} href="#/profissionais">Profissionais</a><a className={isStore ? 'selected' : ''} href="#/lojas">Lojas</a></div></div>
    {!data ? <p role="status">Carregando diretório demonstrativo…</p> : <div className="explore-layout">
      <aside className="explore-aside"><div className="filter-box"><div className="filter-box-head"><h3>Filtros</h3><button className="filter-clear-btn" type="button" onClick={clear}>Limpar</button></div>
        <label className="field-label" htmlFor="react-explore-search">Buscar</label><div className="search-input"><input id="react-explore-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nome ou especialidade" /></div>
        <label className="field-label mt-4" htmlFor="react-explore-category">{isStore ? 'Segmento' : 'Especialidade'}</label><select className="input-control" id="react-explore-category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">Todas as categorias</option>{categories.map((item) => <option key={item}>{item}</option>)}</select>
        <label className="field-label mt-4" htmlFor="react-explore-city">Localização</label><select className="input-control" id="react-explore-city" value={city} onChange={(event) => setCity(event.target.value)}><option value="">Belém e região</option><option>Belém</option><option>Ananindeua</option></select><div className="filter-note mt-4">Filtros demonstrativos. Os dados oficiais serão validados pelo G+.</div></div>
        <div className="explore-connect-card"><span className="section-kicker">G+ CONNECT</span><h3>Sua rede começa aqui.</h3><p>Crie seu projeto e convide os profissionais que fazem sentido para você.</p><a href="#/cliente/projetos/novo" className="pill-btn pill-primary w-full">Criar projeto ↗</a></div>
      </aside>
      <div><div className="results-toolbar"><span className="sr-only"><strong>{visible.length}</strong> {isStore ? 'lojas encontradas' : 'profissionais encontrados'}</span><div className="flex items-center gap-2 ml-auto"><label className="sr-only" htmlFor="react-explore-sort">Ordenar resultados</label><select className="input-control compact-select" id="react-explore-sort" value={sort} onChange={(event) => setSort(event.target.value)}><option value="relevance">Mais relevantes</option><option value="name">Nome A–Z</option>{!isStore && <option value="rating">Melhor avaliados</option>}</select><div className="view-toggle-group"><button type="button" className={`view-toggle-btn${!map ? ' active' : ''}`} aria-label="Visualizar em grade" aria-pressed={!map} onClick={() => setMap(false)}>▦</button><button type="button" className={`view-toggle-btn${map ? ' active' : ''}`} aria-label="Visualizar no mapa" aria-pressed={map} onClick={() => setMap(true)}>⌖</button></div></div></div>
        {map ? <div className="map-explore-layout"><div className="map-illustration map-live"><div className="map-water" />{visible.slice(0, 16).map((item, index) => <a className="map-pin-link" key={item.id} style={{ left: `${12 + (index * 19) % 76}%`, top: `${14 + (index * 23) % 70}%` }} href={`#/${kind}/${item.id}`} title={item.name} aria-label={`Abrir ${item.name}`}><span>{index + 1}</span></a>)}<div className="map-disclaimer">Mapa ilustrativo · posições aproximadas, sem geocodificação oficial</div></div><div className="map-result-list">{visible.map((item, index) => <a className="map-result-row" key={item.id} href={`#/${kind}/${item.id}`}><span>{index + 1}</span><div><strong>{item.name}</strong><small>{categoryOf(item)} · {cityOf(item)}</small></div>↗</a>)}</div></div> : <div className="grid-cards-3">{pager.shown.map((item) => 'segment' in item ? <StoreCard key={item.id} item={item} favorite={data.favorites.includes(item.id)} /> : <ProfessionalCard key={item.id} item={item} />)}</div>}
        {!map && pager.hasMore && <LoadMoreButton onClick={pager.more} />}
        {visible.length === 0 && <div className="empty-panel mt-4"><strong>Nenhum resultado encontrado</strong><p>Tente outro termo de busca ou limpe os filtros.</p><button type="button" className="pill-btn pill-outline" onClick={clear}>Limpar filtros</button></div>}
        <div className="results-foot">Exibindo os registros demonstrativos disponíveis no protótipo.</div>
      </div>
    </div>}
  </div></main></PublicLayout>;
}
