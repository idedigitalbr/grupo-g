import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { LoadMoreButton, useLoadMore } from './LoadMore';
import PublicLayout from './PublicLayout';
import { assetUrl, useDemoData } from './useDemoData';
import GSelect from '../components/GSelect';
import CategoryBadge from '../components/CategoryBadge';
import PromoGrid from '../components/PromoGrid';
import { appHref } from '@/lib/routes';

export default function CatalogPage({ ready }: { ready: boolean }) {
  const location = useLocation();
  const initial = new URLSearchParams(location.search);
  const [query, setQuery] = useState(initial.get('q') || '');
  const [category, setCategory] = useState(initial.get('categoria') || '');
  const [storeId, setStoreId] = useState('');
  const data = useDemoData(ready);
  const items = data?.products ?? [];
  const stores = data?.stores ?? [];
  const visible = items.filter((item) => {
    const storeName = stores.find((store) => store.id === item.store)?.name ?? '';
    return `${item.name} ${item.category} ${storeName}`.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR'))
      && (!category || item.category === category) && (!storeId || item.store === storeId);
  });
  const pager = useLoadMore(visible, `${query}|${category}|${storeId}`);

  return <PublicLayout><main className="public-page"><div className="container-wide">
    <div className="pg-heading"><h1 className="display-title">Encontre a solução ideal.</h1><p className="section-copy">Explore produtos, serviços e referências. Solicite condições diretamente às lojas.</p></div>
    {!data ? <p role="status">Carregando catálogo demonstrativo…</p> : <div className="pg-catalog-layout">
      <aside className="filter-box filter-box-split"><h2>Filtrar resultados</h2>
        <div className="filter-box-scroll">
        <Label htmlFor="react-catalog-query">Buscar</Label><Input id="react-catalog-query" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Produto ou loja" />
        <Label htmlFor="react-catalog-category">Categoria</Label><GSelect id="react-catalog-category" options={[{ value: '', label: 'Todas' }, ...[...new Set(items.map((item) => item.category))].map((item) => ({ value: item, label: item }))]} value={category} onChange={setCategory} />
        <Label htmlFor="react-catalog-store">Loja</Label><GSelect id="react-catalog-store" options={[{ value: '', label: 'Todas as lojas' }, ...stores.map((store) => ({ value: String(store.id), label: store.name }))]} value={storeId} onChange={setStoreId} />
        </div>
        <div className="filter-box-foot"><Button variant="outline" className="w-full" type="button" onClick={() => { setQuery(''); setCategory(''); setStoreId(''); }}>Limpar filtros</Button></div>
      </aside>
      <div><div className="results-toolbar"><span className="sr-only">{visible.length} {visible.length === 1 ? 'solução' : 'soluções'}</span><div className="flex flex-wrap gap-2 ml-auto"><Button asChild variant="outline"><a href={appHref('/comparar')}>Comparar ({data.compareItems.length})</a></Button><Button asChild><a href={appHref('/selecao')}>Minha seleção ({data.quoteSelection.length})</a></Button></div></div>
        <PromoGrid placement="catalogo" className="grid-cards-3">{pager.shown.map((item) => {
          const selected = data.quoteSelection.includes(item.id);
          const compared = data.compareItems.includes(item.id);
          const storeName = stores.find((store) => store.id === item.store)?.name ?? 'Loja';
          return <article className="photo-card pg-product" key={item.id}>
            <a className="pg-product-photo" href={appHref(`/produto/${item.id}`)}><img src={assetUrl(item.img)} alt={`Referência ilustrativa de ${item.name}`} /></a>
            <div className="photo-card-body"><CategoryBadge>{item.category}</CategoryBadge><h3><a href={appHref(`/produto/${item.id}`)}>{item.name}</a></h3><p className="muted-line">{storeName}</p>
              <div className="pg-card-actions"><Button asChild variant="outline"><a href={appHref(`/produto/${item.id}`)}>Ver detalhes</a></Button><Button variant="bare" className={`pg-icon-button${selected ? ' selected' : ''}`} type="button" data-action="pg-add" data-id={item.id} aria-pressed={selected} aria-label={`${selected ? 'Remover' : 'Adicionar'} ${item.name} ${selected ? 'da' : 'à'} seleção`}>{selected ? '✓' : '+'}</Button><Button variant="bare" className={`pg-icon-button${compared ? ' selected' : ''}`} type="button" data-action="pg-compare" data-id={item.id} aria-pressed={compared} aria-label={`${compared ? 'Remover' : 'Adicionar'} ${item.name} ${compared ? 'da' : 'à'} comparação`}>⚖</Button></div>
            </div>
          </article>;
        })}</PromoGrid>
        {pager.hasMore && <LoadMoreButton onClick={pager.more} />}
        {visible.length === 0 && <p className="empty-panel">Nenhuma solução encontrada. Experimente outros filtros.</p>}
        {query && <div className="pg-search-alternatives">Também procure por <a href={appHref(`/lojas?q=${encodeURIComponent(query)}`)}>lojas</a> e <a href={appHref(`/profissionais?q=${encodeURIComponent(query)}`)}>profissionais</a>.</div>}
      </div>
    </div>}
  </div></main></PublicLayout>;
}
