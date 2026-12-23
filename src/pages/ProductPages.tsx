import { useEngine } from '@/panels/engine';
import { QuoteForm } from './publicForms';
import CategoryBadge from '../components/CategoryBadge';
import { Button } from '@/components/ui/button';
import { useParams } from 'react-router-dom';
import PublicLayout from './PublicLayout';
import { ProductView } from '../components/detail/DetailViews';
import { assetUrl, useDemoData, type ProductRecord, type DemoSnapshot } from './useDemoData';
import { appHref } from '@/lib/routes';

export function ProductCard({ product, data }: { product: ProductRecord; data: DemoSnapshot }) {
  const selected = data.quoteSelection.includes(product.id);
  const compared = data.compareItems.includes(product.id);
  return <article className="photo-card pg-product"><a className="pg-product-photo" href={appHref(`/produto/${product.id}`)}><img src={assetUrl(product.img)} alt={`Referência ilustrativa de ${product.name}`} /></a><div className="photo-card-body"><CategoryBadge>{product.category}</CategoryBadge><h3><a href={appHref(`/produto/${product.id}`)}>{product.name}</a></h3><p className="muted-line">{data.stores.find((store) => store.id === product.store)?.name || 'Loja'}</p><div className="pg-card-actions"><Button asChild variant="outline"><a href={appHref(`/produto/${product.id}`)}>Ver detalhes</a></Button><Button variant="bare" className={`pg-icon-button${selected ? ' selected' : ''}`} type="button" data-action="pg-add" data-id={product.id} aria-label={`${selected ? 'Remover' : 'Adicionar'} ${product.name} ${selected ? 'da' : 'à'} seleção`} aria-pressed={selected}>{selected ? '✓' : '+'}</Button><Button variant="bare" className={`pg-icon-button${compared ? ' selected' : ''}`} type="button" data-action="pg-compare" data-id={product.id} aria-label={`${compared ? 'Remover' : 'Adicionar'} ${product.name} ${compared ? 'da' : 'à'} comparação`} aria-pressed={compared}>⚖</Button></div></div></article>;
}

function PageHead({ title, copy }: { title: string; copy: string }) {
  return <div className="pg-heading"><h1 className="display-title">{title}</h1><p className="section-copy">{copy}</p></div>;
}

export function ProductDetailPage({ ready }: { ready: boolean }) {
  const { id } = useParams();
  const data = useDemoData(ready);
  const product = data?.products.find((item) => item.id === id);
  const store = data?.stores.find((item) => item.id === product?.store);
  const selected = data?.quoteSelection.includes(id || '') ?? false;
  const gallery = product ? [product.img, 'assets/img/stitch/photo-18.webp', store?.img || product.img] : [];
  return <PublicLayout><main className="public-page"><div className="container-wide">
    {!data ? <p role="status">Carregando produto…</p> : !product ? <><PageHead title="Item indisponível" copy="Este item não está publicado." /><Button asChild variant="outline"><a href={appHref('/catalogo')}>Voltar ao catálogo</a></Button></> : <>
      <div className="breadcrumb"><a href={appHref('/catalogo')}>Catálogo</a> / <a href={appHref(`/lojas/${product.store}`)}>{store?.name || 'Loja'}</a> / {product.name}</div>
      <ProductView level={1} title={product.name} eyebrow={product.category} text={product.description || 'Consulte a disponibilidade e as características com a loja.'} image={assetUrl(product.img)} storeId={product.store} storeName={store?.name} productId={product.id} selected={selected} gallery={gallery.map((image) => assetUrl(image))}
        related={<div className="grid-cards-4">{data.products.filter((item) => item.id !== product.id).slice(0, 4).map((item) => <ProductCard key={item.id} product={item} data={data} />)}</div>} />
    </>}
  </div></main></PublicLayout>;
}

export function ComparePage({ ready }: { ready: boolean }) {
  const data = useDemoData(ready);
  const items = data?.compareItems.map((id) => data.products.find((product) => product.id === id)).filter((item): item is ProductRecord => Boolean(item)) || [];
  return <PublicLayout><main className="public-page"><div className="container-wide"><PageHead title="Compare suas referências." copy="Compare categorias e fornecedores antes de solicitar condições." />
    {!data ? <p role="status">Carregando comparação…</p> : items.length ? <div className="grid-cards-4">{items.map((item) => <div key={item.id}><ProductCard product={item} data={data} /><Button variant="outline" className="w-full mt-2" type="button" data-action="pg-compare" data-id={item.id}>Remover {item.name} da comparação</Button></div>)}</div> : <div className="empty-panel"><strong>Nenhum item para comparar</strong><p>Selecione até quatro itens no catálogo.</p></div>}
    <div className="mt-6"><Button asChild><a href={appHref('/catalogo')}>Explorar catálogo</a></Button></div>
  </div></main></PublicLayout>;
}

export function SelectionPage({ ready }: { ready: boolean }) {
  const data = useDemoData(ready);
  const engine = useEngine(ready);
  const items = data?.quoteSelection.map((id) => data.products.find((product) => product.id === id)).filter((item): item is ProductRecord => Boolean(item)) || [];
  return <PublicLayout><main className="public-page"><div className="container-wide"><PageHead title="Minha seleção de orçamento." copy="Organize as referências e encaminhe um pedido às lojas selecionadas." />
    {!data ? <p role="status">Carregando seleção…</p> : items.length ? <div className="pg-product-detail"><div className="panel">{items.map((item) => <div className="pg-selection-row" key={item.id}><img src={assetUrl(item.img)} alt="" /><div><a href={appHref(`/produto/${item.id}`)}><strong>{item.name}</strong></a><p>{data.stores.find((store) => store.id === item.store)?.name || 'Loja'}</p></div><Button variant="bare" className="pg-icon-button" type="button" data-action="pg-add" data-id={item.id} aria-label={`Remover ${item.name}`}>×</Button></div>)}</div>
      <QuoteForm engine={engine} items={items} />
    </div> : <div className="empty-panel"><strong>Sua seleção está vazia</strong><p>Adicione itens do catálogo para pedir um orçamento conjunto.</p></div>}
    <div className="mt-6"><Button asChild><a href={appHref('/catalogo')}>Continuar explorando</a></Button></div>
  </div></main></PublicLayout>;
}
