import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import PublicLayout from './PublicLayout';
import { assetUrl, useLegacyData } from './useLegacyData';
import { photoUrl, tips } from './TipsPage';
import './home-hero.css';

const heroVideo = assetUrl('assets/video/hero-topo-gmais.mp4');
const heroPoster = assetUrl('assets/video/hero-topo-gmais-poster.webp');

const slides = [
  { title: ['Seu projeto,', 'novas possibilidades.'], text: 'Encontre lojas, arquitetos e soluções para transformar seus espaços.', photo: '00', to: '/catalogo', label: 'Explorar soluções' },
  { title: ['Design que transforma.', ''], text: 'Descubra materiais, mobiliário e acabamentos para cada ambiente.', photo: '05', to: '/lojas', label: 'Conhecer lojas' },
  { title: ['Encontre quem projeta.', ''], text: 'Converse com profissionais e inicie seu briefing em poucos passos.', photo: '07', to: '/profissionais', label: 'Ver profissionais' },
];

const categories = [
  ['Mobiliário', '02'], ['Revestimentos', '14'], ['Iluminação', '08'], ['Marcenaria', '07'],
  ['Arquitetura', '00'], ['Paisagismo', '05'], ['Reformas', '06'], ['Decoração', '15'],
] as const;

export default function HomePage({ ready }: { ready: boolean }) {
  const data = useLegacyData(ready);
  const navigate = useNavigate();
  const [slide, setSlide] = useState(0);
  const [query, setQuery] = useState('');
  const current = slides[slide % slides.length];
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const reduceMotion = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      video.pause();
      return;
    }
    const playVideo = () => {
      video.muted = true;
      try {
        const request = video.play();
        if (request) void request.catch(() => {});
      } catch {
        /* se o navegador bloquear, o poster continua visível */
      }
    };
    playVideo();
    video.addEventListener('canplay', playVideo);
    return () => video.removeEventListener('canplay', playVideo);
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    navigate(`/catalogo?q=${encodeURIComponent(query.trim())}`);
  };

  const products = (data?.products ?? []).slice(0, 4);
  const stores = (data?.stores ?? []).filter((store) => store.status.startsWith('Vínculo')).slice(0, 3);
  const professionals = data?.professionals ?? [];
  const banners = (data?.banners ?? []).filter((banner) => banner.status === 'Publicado').slice(0, 3);

  return <PublicLayout><main className="pg-home">
    <section className="pg-hero" style={{ ['--hero-image' as string]: `url('${heroPoster}')` }}>
      <video
        ref={videoRef}
        className="pg-hero-video"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        poster={heroPoster}
        aria-hidden="true"
        tabIndex={-1}
      >
        <source src={heroVideo} type="video/mp4" />
      </video>
      <div className="container-wide pg-hero-inner">
        <div className="pg-kicker"><span /> ARQUITETURA · DESIGN · NEGÓCIOS</div>
        <h1>{current.title[0]}<br /><em>{current.title[1]}</em></h1>
        <p>{current.text}</p>
        <div className="pg-hero-actions">
          <a className="pill-btn pill-primary" href={`#${current.to}`}>{current.label} ↗</a>
          <a className="pill-btn pill-outline" href="#/cliente/projetos/novo">Meu projeto G+</a>
        </div>
        <form className="pg-hero-search" onSubmit={submit} role="search">
          <label className="sr-only" htmlFor="react-home-search">Buscar no marketplace</label>
          <span aria-hidden="true">⌕</span>
          <input id="react-home-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Busque por produto, loja ou profissional" required />
          <button className="pill-btn pill-primary" type="submit">Buscar ↗</button>
        </form>
      </div>
      <div className="pg-carousel-controls">
        <button className="pg-icon-button" type="button" aria-label="Banner anterior" onClick={() => setSlide((slide - 1 + slides.length) % slides.length)}>‹</button>
        {slides.map((item, index) => <button className={`pg-dot${index === slide ? ' on' : ''}`} type="button" key={item.photo} aria-label={`Banner ${index + 1}`} aria-pressed={index === slide} onClick={() => setSlide(index)} />)}
        <button className="pg-icon-button" type="button" aria-label="Próximo banner" onClick={() => setSlide((slide + 1) % slides.length)}>›</button>
      </div>
    </section>

    <section className="pg-category-section"><div className="container-wide">
      <div className="pg-quick">
        <a href="#/lojas">Lojas e showrooms</a>
        <a href="#/profissionais">Arquitetos</a>
        <a href="#/cliente/projetos/novo">Criar projeto</a>
        <a href="#/beneficios">Vantagens G+</a>
      </div>
      <div className="section-heading"><div><div className="section-kicker">EXPLORE</div><h2 className="section-title">Navegue por categoria</h2></div><a className="text-link" href="#/catalogo">Ver todos ↗</a></div>
      <div className="pg-categories">{categories.map(([name, photo]) => <a href={`#/catalogo?categoria=${encodeURIComponent(name)}`} key={name}>
        <img src={photoUrl(photo)} alt="" /><span>{name}</span>
      </a>)}</div>
    </div></section>

    <section className="section-pad section-soft"><div className="container-wide">
      <div className="section-heading"><div><div className="section-kicker">CURADORIA G+</div><h2 className="section-title">Soluções para seu próximo projeto</h2><p className="section-copy">Produtos e serviços ilustrativos. Condições sob consulta.</p></div><a className="text-link" href="#/catalogo">Ver todos ↗</a></div>
      {!data ? <p role="status">Carregando vitrine demonstrativa…</p> : <div className="grid-cards-4">{products.map((item) => {
        const storeName = data.stores.find((store) => store.id === item.store)?.name ?? 'Loja';
        return <article className="photo-card pg-product" key={item.id}>
          <a className="pg-product-photo" href={`#/produto/${item.id}`}><img src={assetUrl(item.img)} alt={`Referência ilustrativa de ${item.name}`} /></a>
          <div className="photo-card-body"><div className="eyebrow">{item.category}</div><h3><a href={`#/produto/${item.id}`}>{item.name}</a></h3><p className="muted-line">{storeName}</p><div className="pg-card-price">Sob consulta</div><a className="text-link" href={`#/produto/${item.id}`}>Ver detalhes ↗</a></div>
        </article>;
      })}</div>}
    </div></section>

    <section className="section-pad"><div className="container-wide">
      <div className="section-heading"><div><div className="section-kicker">LOJAS E SHOWROOMS</div><h2 className="section-title">Encontre referências perto de você.</h2><p className="section-copy">Conheça as lojas da base histórica e consulte as condições diretamente.</p></div><a className="text-link" href="#/lojas">Ver todas ↗</a></div>
      <div className="pg-discovery">
        <div className="grid-cards-3">{stores.map((store) => <article className="photo-card store-card" key={store.id}>
          <div className="store-image"><img src={assetUrl(store.img)} alt="Referência ilustrativa de ambiente" /><span className="image-chip">Vínculo confirmado</span></div>
          <div className="photo-card-body"><div className="eyebrow">{store.segment}</div><h3>{store.name}</h3><p className="pro-card-meta">{store.city}</p><div className="card-foot"><span>{store.instagram}</span><a href={`#/lojas/${store.id}`}>Visitar ↗</a></div></div>
        </article>)}</div>
        <aside className="pg-map-aside"><h3>Explore a rede em Belém</h3><p>Veja a distribuição ilustrativa das lojas e abra os perfis.</p><a className="pill-btn pill-primary" href="#/lojas?mapa=1">Explorar no mapa</a></aside>
      </div>
    </div></section>

    <section className="section-pad section-soft"><div className="container-wide">
      <div className="section-heading"><div><div className="section-kicker">PROFISSIONAIS</div><h2 className="section-title">Arquitetos para tirar seu projeto do papel.</h2></div><a className="text-link" href="#/profissionais">Ver todos ↗</a></div>
      <div className="grid-cards-3">{professionals.slice(0, 3).map((person) => <article className="photo-card" key={person.id}>
        <a className="professional-cover" href={`#/profissionais/${person.id}`}><img src={assetUrl(person.cover)} alt={`Projeto de ${person.name}`} /><span className="image-chip">Perfil em destaque</span></a>
        <div className="photo-card-body"><div className="pro-card-top"><img className="mini-profile" src={assetUrl(person.img)} alt="" /><div><h3>{person.name}</h3><p className="muted-line">{person.role}</p></div></div><p className="pro-card-meta">{person.specialty} · {person.place}</p><div className="card-foot"><span>★ {person.score}</span><a href={`#/profissionais/${person.id}`}>Ver perfil ↗</a></div></div>
      </article>)}</div>
    </div></section>

    {banners.length > 0 && <section className="section-pad"><div className="container-wide">
      <div className="section-heading"><div><div className="section-kicker">DESTAQUES</div><h2 className="section-title">Campanhas e vantagens G+</h2></div><a className="text-link" href="#/campanhas">Ver campanhas ↗</a></div>
      <div className="grid-cards-3">{banners.map((banner) => <a className="home-banner-card" href="#/campanhas" key={banner.title} style={{ backgroundImage: `linear-gradient(90deg,rgba(14,13,11,.88),rgba(14,13,11,.12)),url('${assetUrl(banner.image)}')` }}>
        <span>{banner.placement}</span><strong>{banner.title}</strong><small>{banner.subtitle}</small>
      </a>)}</div>
    </div></section>}

    <section className="feature-banner"><div className="container-wide feature-banner-inner">
      <div><span className="section-kicker">G+ CONNECT</span><h2>Mais do que encontrar.<br /><em>É fazer parte.</em></h2><p>Relacionamentos, experiências e novas oportunidades.</p><a className="pill-btn pill-primary" href="#/connect">Conheça o G+ Connect</a></div>
      <div className="feature-photo"><img src={photoUrl('20')} alt="Encontro de profissionais" /></div>
    </div></section>

    <section className="section-pad"><div className="container-wide">
      <div className="section-heading"><div><div className="section-kicker">INSPIRAÇÃO</div><h2 className="section-title">Dicas para sua obra e reforma</h2></div><a className="text-link" href="#/dicas">Ver todas ↗</a></div>
      <div className="grid-cards-3">{tips.slice(0, 3).map((tip) => <article className="photo-card" key={tip.id}>
        <a href={`#/dicas/${tip.id}`} className="pg-product-photo"><img loading="lazy" src={photoUrl(tip.photo)} alt="Referência visual de arquitetura" /></a>
        <div className="photo-card-body"><div className="eyebrow">GUIA G+</div><h3>{tip.title}</h3><p className="section-copy">{tip.text.slice(0, 92)}…</p><a className="text-link" href={`#/dicas/${tip.id}`}>Ler artigo ↗</a></div>
      </article>)}</div>
    </div></section>

    <section className="cta-section"><div className="container-wide cta-inner">
      <div><span className="section-kicker">FAÇA PARTE</span><h2>Boas conexões começam aqui.</h2><p>Encontre seu espaço no ecossistema G+.</p></div>
      <div className="flex flex-wrap gap-3"><a className="pill-btn pill-primary" href="#/cadastro">Criar conta</a><button className="pill-btn pill-outline" type="button" data-action="role-menu">Acessar painéis</button></div>
    </div></section>
  </main></PublicLayout>;
}
