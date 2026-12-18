import { useParams } from 'react-router-dom';
import PublicLayout from './PublicLayout';

export const tips = [
  { id: 'acabamentos', title: 'Como escolher o acabamento ideal para sua cozinha', photo: '07', text: 'Compare resistência, limpeza e manutenção. Leve amostras ao ambiente, observe a luz natural e consulte um profissional para especificar o material adequado.' },
  { id: 'arquiteto', title: 'Checklist antes de contratar um arquiteto', photo: '09', text: 'Defina seu objetivo, orçamento de referência e prazos. Analise portfólios, confirme o registro aplicável, combine entregáveis e formalize o contrato diretamente com o profissional.' },
  { id: 'ferragens', title: 'Ferragens, lâminas e manutenção da marcenaria', photo: '18', text: 'Consulte fichas técnicas, garantias e recomendações de uso. Avalie as condições de umidade e a frequência de utilização de cada peça.' },
  { id: 'impermeabilizacao', title: 'Cuidados antes de assentar revestimentos', photo: '14', text: 'A preparação da base deve seguir o projeto e as instruções do fabricante. Procure orientação técnica sobre impermeabilização, juntas e materiais compatíveis.' },
  { id: 'proporcao', title: 'Proporções e circulação na sala de jantar', photo: '05', text: 'Considere dimensões reais do espaço, circulação e necessidades das pessoas. Faça um estudo de layout antes de escolher o mobiliário.' },
];

export const photoUrl = (number: string) => `${import.meta.env.BASE_URL}assets/img/stitch/photo-${number}.webp`;

export default function TipsPage() {
  const { id } = useParams();
  const tip = tips.find((item) => item.id === id);
  return <PublicLayout><main className="public-page"><div className="container-wide">
    {!id ? <>
      <div className="pg-heading"><div className="section-kicker">G+ MARKETPLACE</div><h1 className="display-title">Inspiração e conhecimento.</h1><p className="section-copy">Conteúdo editorial para apoiar suas decisões.</p></div>
      <h2 className="sr-only">Artigos de inspiração e conhecimento</h2>
      <div className="grid-cards-3">{tips.map((item) => <article className="photo-card" key={item.id}>
        <a href={`#/dicas/${item.id}`} className="pg-product-photo"><img loading="lazy" src={photoUrl(item.photo)} alt="Referência visual de arquitetura" /></a>
        <div className="photo-card-body"><div className="eyebrow">GUIA G+</div><h3>{item.title}</h3><p className="section-copy">{item.text.slice(0, 92)}…</p><a className="text-link" href={`#/dicas/${item.id}`}>Ler artigo ↗</a></div>
      </article>)}</div>
    </> : tip ? <article className="pg-article">
      <a className="text-link" href="#/dicas">← Todas as dicas</a><h1 className="display-title">{tip.title}</h1>
      <img src={photoUrl(tip.photo)} alt="Ilustração do artigo" /><p>{tip.text}</p>
      <p className="detail-side-note">Conteúdo editorial ilustrativo; consulte um profissional para orientações específicas.</p>
      <a className="pill-btn pill-primary" href="#/profissionais">Encontrar profissionais</a>
    </article> : <div className="pg-heading"><h1 className="display-title">Artigo não encontrado</h1><a className="text-link" href="#/dicas">Voltar às dicas</a></div>}
  </div></main></PublicLayout>;
}
