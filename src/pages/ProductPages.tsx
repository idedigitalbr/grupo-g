import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useParams } from 'react-router-dom';
import PublicLayout from './PublicLayout';
import { assetUrl, useLegacyData, type LegacyProduct, type LegacySnapshot } from './useLegacyData';

export function ProductCard({ product, data }: { product: LegacyProduct; data: LegacySnapshot }) {
  const selected = data.quoteSelection.includes(product.id);
  const compared = data.compareItems.includes(product.id);
  return <article className="photo-card pg-product"><a className="pg-product-photo" href={`#/produto/${product.id}`}><img src={assetUrl(product.img)} alt={`Referência ilustrativa de ${product.name}`} /></a><div className="photo-card-body"><div className="eyebrow">{product.category}</div><h3><a href={`#/produto/${product.id}`}>{product.name}</a></h3><p className="muted-line">{data.stores.find((store) => store.id === product.store)?.name || 'Loja'}</p><div className="pg-card-price">Sob consulta</div><div className="pg-card-actions"><Button asChild variant="outline"><a href={`#/produto/${product.id}`}>Ver detalhes</a></Button><button className={`pg-icon-button${selected ? ' selected' : ''}`} type="button" data-action="pg-add" data-id={product.id} aria-label={`${selected ? 'Remover' : 'Adicionar'} ${product.name} ${selected ? 'da' : 'à'} seleção`} aria-pressed={selected}>{selected ? '✓' : '+'}</button><button className={`pg-icon-button${compared ? ' selected' : ''}`} type="button" data-action="pg-compare" data-id={product.id} aria-label={`${compared ? 'Remover' : 'Adicionar'} ${product.name} ${compared ? 'da' : 'à'} comparação`} aria-pressed={compared}>⚖</button></div></div></article>;
}

function PageHead({ title, copy }: { title: string; copy: string }) {
  return <div className="pg-heading"><div className="section-kicker">G+ MARKETPLACE</div><h1 className="display-title">{title}</h1><p className="section-copy">{copy}</p></div>;
}

export function ProductDetailPage({ ready }: { ready: boolean }) {
  const { id } = useParams();
  const data = useLegacyData(ready);
  const product = data?.products.find((item) => item.id === id);
  const store = data?.stores.find((item) => item.id === product?.store);
  const selected = data?.quoteSelection.includes(id || '') ?? false;
  const gallery = product ? [product.img, 'assets/img/stitch/photo-18.webp', store?.img || product.img] : [];
  const imageIndex = data?.productGallery[id || ''] || 0;
  return <PublicLayout><main className="public-page"><div className="container-wide">
    {!data ? <p role="status">Carregando produto…</p> : !product ? <><PageHead title="Item indisponível" copy="Este item não está publicado." /><Button asChild variant="outline"><a href="#/catalogo">Voltar ao catálogo</a></Button></> : <>
      <div className="breadcrumb"><a href="#/catalogo">Catálogo</a> / <a href={`#/lojas/${product.store}`}>{store?.name || 'Loja'}</a> / {product.name}</div>
      <div className="pg-product-detail"><div><div className="pg-gallery-main"><img src={assetUrl(gallery[imageIndex] || gallery[0])} alt={`Imagem ilustrativa de ${product.name}`} /></div><div className="pg-thumbs">{gallery.map((image, index) => <button className={index === imageIndex ? 'selected' : ''} type="button" key={`${image}-${index}`} data-action="pg-product-image" data-id={product.id} data-index={index} aria-label={`Imagem ${index + 1}`}><img src={assetUrl(image)} alt={`Miniatura ${index + 1}`} /></button>)}</div></div>
        <div className="panel pg-product-info"><span className="section-kicker">{product.category} · REFERÊNCIA</span><h1 className="display-title">{product.name}</h1><p className="section-copy">{product.description || 'Consulte a disponibilidade e as características com a loja.'}</p><div className="pg-card-price">Valor sob consulta</div><p>{store?.name} · {store?.city}</p><Button className="w-full" type="button" data-action="pg-add" data-id={product.id} aria-pressed={selected}>{selected ? 'Remover da seleção' : 'Adicionar à seleção de orçamento'} +</Button><Button variant="outline" className="w-full mt-3" type="button" data-action="request-store-contact" data-id={product.store}>Solicitar contato</Button><Button asChild variant="outline"><a href={`#/lojas/${product.store}`}>Visitar loja</a></Button><p className="detail-side-note mt-4">Imagem e descrição demonstrativas. Sem preço ou disponibilidade confirmados; contratação direta com a loja.</p></div>
      </div><section className="mt-8"><span className="section-kicker">VEJA TAMBÉM</span><h2 className="display-title">Outras soluções</h2><div className="grid-cards-4">{data.products.filter((item) => item.id !== product.id).slice(0, 4).map((item) => <ProductCard key={item.id} product={item} data={data} />)}</div></section>
    </>}
  </div></main></PublicLayout>;
}

export function ComparePage({ ready }: { ready: boolean }) {
  const data = useLegacyData(ready);
  const items = data?.compareItems.map((id) => data.products.find((product) => product.id === id)).filter((item): item is LegacyProduct => Boolean(item)) || [];
  return <PublicLayout><main className="public-page"><div className="container-wide"><PageHead title="Compare suas referências." copy="Compare categorias e fornecedores antes de solicitar condições." />
    {!data ? <p role="status">Carregando comparação…</p> : items.length ? <div className="grid-cards-4">{items.map((item) => <div key={item.id}><ProductCard product={item} data={data} /><Button variant="outline" className="w-full mt-2" type="button" data-action="pg-compare" data-id={item.id}>Remover {item.name} da comparação</Button></div>)}</div> : <div className="empty-panel"><strong>Nenhum item para comparar</strong><p>Selecione até quatro itens no catálogo.</p></div>}
    <div className="mt-6"><Button asChild><a href="#/catalogo">Explorar catálogo</a></Button></div>
  </div></main></PublicLayout>;
}

export function SelectionPage({ ready }: { ready: boolean }) {
  const data = useLegacyData(ready);
  const items = data?.quoteSelection.map((id) => data.products.find((product) => product.id === id)).filter((item): item is LegacyProduct => Boolean(item)) || [];
  return <PublicLayout><main className="public-page"><div className="container-wide"><PageHead title="Minha seleção de orçamento." copy="Organize as referências e encaminhe um pedido às lojas selecionadas." />
    {!data ? <p role="status">Carregando seleção…</p> : items.length ? <div className="pg-product-detail"><div className="panel">{items.map((item) => <div className="pg-selection-row" key={item.id}><img src={assetUrl(item.img)} alt="" /><div><a href={`#/produto/${item.id}`}><strong>{item.name}</strong></a><p>{data.stores.find((store) => store.id === item.store)?.name || 'Loja'} · Sob consulta</p></div><button className="pg-icon-button" type="button" data-action="pg-add" data-id={item.id} aria-label={`Remover ${item.name}`}>×</button></div>)}</div>
      <form className="panel pg-product-info" data-pg-form="quote"><h2 className="panel-title">Solicitar condições</h2><div><Label htmlFor="quote-name">Seu nome *</Label><Input id="quote-name" name="name" placeholder="Nome completo" required /></div><div><Label htmlFor="quote-contact">Contato *</Label><Input id="quote-contact" name="contact" placeholder="Seu e-mail ou telefone" required /></div><div><Label htmlFor="quote-message">Descrição do projeto *</Label><Textarea id="quote-message" name="message" rows={4} placeholder="Conte o que precisa" required /></div><label className="pg-consent"><input type="checkbox" name="consent" required /> Autorizo compartilhar meus dados com as lojas selecionadas.</label><Button type="submit" className="w-full">Enviar solicitações de orçamento</Button><p className="detail-side-note">Sem checkout, cobrança ou pagamento. O pedido gera leads demonstrativos para as lojas.</p></form>
    </div> : <div className="empty-panel"><strong>Sua seleção está vazia</strong><p>Adicione itens do catálogo para pedir um orçamento conjunto.</p></div>}
    <div className="mt-6"><Button asChild><a href="#/catalogo">Continuar explorando</a></Button></div>
  </div></main></PublicLayout>;
}
