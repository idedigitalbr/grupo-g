import { useParams } from 'react-router-dom';
import PublicLayout from './PublicLayout';
import { photoUrl, tips } from './TipsPage';
import { assetUrl, useLegacyData, type LegacyProduct, type LegacySnapshot } from './useLegacyData';

function ProductCard({ item, data }: { item: LegacyProduct; data: LegacySnapshot }) {
  const selected = data.quoteSelection.includes(item.id);
  const compared = data.compareItems.includes(item.id);
  return <article className="photo-card pg-product"><a className="pg-product-photo" href={`#/produto/${item.id}`}><img src={assetUrl(item.img)} alt={`Referência ilustrativa de ${item.name}`} /></a><div className="photo-card-body"><div className="eyebrow">{item.category}</div><h3><a href={`#/produto/${item.id}`}>{item.name}</a></h3><p className="muted-line">{data.stores.find((store) => store.id === item.store)?.name || 'Loja'}</p><div className="pg-card-price">Sob consulta</div><div className="pg-card-actions"><a className="pill-btn pill-outline" href={`#/produto/${item.id}`}>Ver detalhes</a><button className={`pg-icon-button${selected ? ' selected' : ''}`} type="button" data-action="pg-add" data-id={item.id} aria-label={`${selected ? 'Remover' : 'Adicionar'} ${item.name} ${selected ? 'da' : 'à'} seleção`} aria-pressed={selected}>{selected ? '✓' : '+'}</button><button className={`pg-icon-button${compared ? ' selected' : ''}`} type="button" data-action="pg-compare" data-id={item.id} aria-label={`${compared ? 'Remover' : 'Adicionar'} ${item.name} ${compared ? 'da' : 'à'} comparação`} aria-pressed={compared}>⚖</button></div></div></article>;
}

function TipsCards({ limit }: { limit: number }) {
  return <div className="grid-cards-3">{tips.slice(0, limit).map((tip) => <article className="photo-card" key={tip.id}><a href={`#/dicas/${tip.id}`} className="pg-product-photo"><img loading="lazy" src={photoUrl(tip.photo)} alt="Referência visual de arquitetura" /></a><div className="photo-card-body"><div className="eyebrow">GUIA G+</div><h3>{tip.title}</h3><p className="section-copy">{tip.text.slice(0, 92)}…</p><a className="text-link" href={`#/dicas/${tip.id}`}>Ler artigo ↗</a></div></article>)}</div>;
}

function SectionTitle({ kicker, title, copy }: { kicker: string; title: string; copy?: string }) {
  return <div className="section-heading"><div><span className="section-kicker">{kicker}</span><h2 className="display-title">{title}</h2>{copy && <p className="section-copy">{copy}</p>}</div></div>;
}

export default function ProfilePage({ ready, kind }: { ready: boolean; kind: 'lojas' | 'profissionais' }) {
  const { id, tab = 'vitrine' } = useParams();
  const data = useLegacyData(ready);
  const isStore = kind === 'lojas';
  const store = isStore ? data?.stores.find((item) => item.id === id) : undefined;
  const professional = !isStore ? data?.professionals.find((item) => item.id === id) : undefined;
  const entity = store || professional;
  const title = entity?.name || '';
  const home = `/${kind}/${id}`;
  const tabs = [['vitrine', 'Vitrine'], ['produtos', isStore ? 'Produtos e serviços' : 'Serviços'], ...(!isStore ? [['portfolio', 'Portfólio']] : []), ['cupons', 'Cupons e vantagens'], ['dicas', 'Dicas'], ['sobre', 'Sobre']];
  const products = data?.products.filter((item) => item.store === id) || [];
  const coupons = data?.coupons.filter((item) => item.store === id && item.status === 'Ativo') || [];
  const portfolio = !isStore && id === 'marina-cavalcante' ? data?.portfolioProjects || [] : [];
  const favorite = data?.favorites.includes(id || '') || false;
  const cover = store?.img || professional?.cover || '';
  const images = [...new Set([cover, ...portfolio.map((item) => item.image), 'assets/img/stitch/photo-05.webp', 'assets/img/stitch/photo-06.webp', 'assets/img/stitch/photo-07.webp', 'assets/img/stitch/photo-15.webp', 'assets/img/stitch/photo-08.webp'])].slice(0, 5);

  const services = <div className="grid-cards-2">{['Projeto arquitetônico', 'Design de interiores', 'Consultoria online', 'Projeto luminotécnico'].map((name, index) => <article className="photo-card" key={name}><div className="pg-product-photo"><img src={photoUrl(['00', '05', '09', '08'][index])} alt={`Referência de ${name}`} /></div><div className="photo-card-body"><h3>{name}</h3><p className="muted-line">Serviço ilustrativo · Sob consulta</p><button className="pill-btn pill-outline mt-3" type="button" data-action="request-professional" data-id={id}>Solicitar orçamento</button></div></article>)}</div>;
  const productList = isStore ? (products.length && data ? <div className="grid-cards-2">{products.map((item) => <ProductCard key={item.id} item={item} data={data} />)}</div> : <div className="empty-panel"><strong>Catálogo em preparação</strong><p>A loja poderá cadastrar seus produtos e serviços pelo painel.</p></div>) : services;
  const mosaic = <div className="pg-mosaic">{images.map((image, index) => <button className="pg-mosaic-item" type="button" data-action="pg-lightbox" data-src={assetUrl(image)} aria-label={`Ampliar imagem ${index + 1}`} key={image}><img src={assetUrl(image)} alt={`Referência ilustrativa ${index + 1}`} /></button>)}</div>;

  let content;
  if (tab === 'produtos') content = <><SectionTitle kicker="CATÁLOGO" title={isStore ? 'Produtos e serviços' : 'Serviços oferecidos'} copy="Condições e disponibilidade sob consulta." />{productList}</>;
  else if (tab === 'portfolio') content = <><SectionTitle kicker="PORTFÓLIO" title="Projetos e referências" copy="Seleção demonstrativa de trabalhos." />{portfolio.length ? <div className="grid-cards-3">{portfolio.slice(0, 6).map((item) => <article className="photo-card" key={item.id}><div className="pg-product-photo"><img src={assetUrl(item.image)} alt={item.title} /></div><div className="photo-card-body"><div className="eyebrow">{item.category} · {item.year}</div><h3>{item.title}</h3><p className="muted-line">{item.description}</p></div></article>)}</div> : mosaic}</>;
  else if (tab === 'cupons') content = <><SectionTitle kicker="VANTAGENS" title="Cupons e campanhas" copy="Regras e elegibilidade precisam ser confirmadas." /><div className="grid-cards-2">{coupons.length ? coupons.map((coupon) => <article className="pg-offer" key={coupon.id}><div className="section-kicker">CUPOM DEMONSTRATIVO</div><h3>{coupon.name}</h3><p>{coupon.rule}</p><small>Validade: {coupon.validity}</small><button className="pill-btn pill-outline mt-3" type="button" data-action="pg-copy-coupon" data-id={coupon.id}>Ver código</button></article>) : <div className="empty-panel"><strong>Nenhum cupom publicado</strong><p>Consulte o clube de benefícios para outras vantagens.</p></div>}</div><div className="panel mt-4"><h3 className="panel-title">Cashback e carteiras ampliadas</h3><p className="section-copy">Evolução prevista, sem saldo financeiro ou resgate habilitado neste protótipo.</p><a className="pill-btn pill-outline" href="#/beneficios">Clube de benefícios</a></div></>;
  else if (tab === 'dicas') content = <><SectionTitle kicker="INSPIRAÇÃO" title="Dicas e conteúdo" copy="Guias editoriais G+; não são autoria da loja ou profissional." /><TipsCards limit={5} /></>;
  else if (tab === 'sobre') content = <><SectionTitle kicker="INSTITUCIONAL" title={`Sobre ${title}`} copy="Dados e imagens demonstrativos." /><div className="panel"><p className="section-copy">{entity?.description || professional?.specialty || 'Perfil demonstrativo.'}</p><p className="section-copy mt-4">Informações oficiais, contatos, registro e materiais precisam de validação antes da publicação.</p></div></>;
  else content = <><SectionTitle kicker="APRESENTAÇÃO" title={isStore ? 'Sobre a loja' : 'Sobre o profissional'} /><div className="panel"><p className="section-copy">{entity?.description || 'Perfil demonstrativo com atuação em arquitetura, interiores e soluções sob consulta.'}</p></div><div className="mt-8"><SectionTitle kicker="CATÁLOGO" title={isStore ? 'Produtos e serviços' : 'Serviços e projetos'} />{productList}</div><div className="mt-8"><SectionTitle kicker="INSPIRAÇÃO" title="Dicas para seu projeto" /><TipsCards limit={2} /></div></>;

  return <PublicLayout><main className="public-page"><div className="container-wide">
    {!data ? <p role="status">Carregando perfil…</p> : !entity ? <div className="pg-heading"><h1 className="display-title">Perfil não encontrado</h1><p className="section-copy">Volte ao diretório.</p><a className="pill-btn pill-outline" href={`#/${kind}`}>Voltar</a></div> : <>
      <div className="breadcrumb"><a href="#/">Início</a> / <a href={`#/${kind}`}>{isStore ? 'Lojas' : 'Profissionais'}</a> / {title}</div>
      <div className="pg-profile-shell"><div>{mosaic}<div className="pg-profile-intro"><div className="pg-profile-identity">{professional && <img className="pg-profile-avatar" src={assetUrl(professional.img)} alt={`Retrato de ${title}`} />}<div><span className="chip chip-yellow">{store ? (store.status.startsWith('Vínculo') ? 'Loja confirmada G+' : 'Loja participante G+') : 'Profissional da rede G+'}</span><h1>{title}</h1><p className="pg-profile-meta-line">{store ? `${store.segment} · ${store.city}` : `${professional?.role} · ${professional?.place}`}</p></div></div><div className="pg-profile-rating"><div className="pg-profile-rating-stars" aria-hidden="true">★★★★★</div><small>{store ? store.status : `${professional?.score} · Perfil demonstrativo`}</small></div></div>
        <nav className="pg-profile-pills" aria-label="Seções do perfil">{tabs.map(([slug, label]) => <a className={tab === slug ? 'selected' : ''} href={`#${home}${slug === 'vitrine' ? '' : `/${slug}`}`} key={slug}>{label}</a>)}</nav><div className="pg-profile-content">{content}</div></div>
        <aside className="pg-contact-card"><span className="section-kicker">{isStore ? 'CONVERSE COM A LOJA' : 'VAMOS CONVERSAR?'}</span><h3>Seu projeto começa com uma conversa.</h3><p>{isStore ? 'Envie uma solicitação com o que você precisa. O atendimento e a negociação acontecem diretamente com a loja.' : 'Envie uma solicitação com o que você precisa. A negociação acontece diretamente entre vocês.'}</p><div className="pg-contact-actions"><button className="pill-btn pill-primary w-full" type="button" data-action={isStore ? 'request-store-contact' : 'request-professional'} data-id={id}>{isStore ? 'Solicitar contato' : 'Solicitar orçamento'} ↗</button><button className="pill-btn pill-outline w-full" type="button" data-action="favorite" data-id={id} aria-pressed={favorite}>♡ {favorite ? 'Salvo nos favoritos' : 'Salvar nos favoritos'}</button></div><div className="pg-contact-facts"><div className="pg-contact-fact">{store?.city || professional?.place}</div><div className="pg-contact-fact">{store?.status || 'Perfil demonstrativo'}</div><div className="pg-contact-fact">{store?.instagram || 'Contato mediante solicitação'}</div></div><div className="pg-side-map-box"><strong>{isStore ? 'Localização da loja' : 'Região de atendimento'}</strong><div className="empty-panel">Mapa ilustrativo · Belém e região</div><small>{isStore ? 'Endereço exato e vínculo aguardam confirmação.' : 'Registro profissional e portfólio sujeitos à validação.'}</small></div></aside>
      </div>
    </>}
  </div></main></PublicLayout>;
}
