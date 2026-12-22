import { Button } from '@/components/ui/button';
import { useParams } from 'react-router-dom';
import { LoadMoreButton, useLoadMore } from './LoadMore';
import PublicLayout from './PublicLayout';
import PromoGrid from '../components/PromoGrid';
import { TipView } from '../components/detail/DetailViews';

export const tips = [
  { id: 'acabamentos', title: 'Como escolher o acabamento ideal para sua cozinha', photo: '07', text: 'Compare resistência, limpeza e manutenção. Leve amostras ao ambiente, observe a luz natural e consulte um profissional para especificar o material adequado.' },
  { id: 'arquiteto', title: 'Checklist antes de contratar um arquiteto', photo: '09', text: 'Defina seu objetivo, orçamento de referência e prazos. Analise portfólios, confirme o registro aplicável, combine entregáveis e formalize o contrato diretamente com o profissional.' },
  { id: 'ferragens', title: 'Ferragens, lâminas e manutenção da marcenaria', photo: '18', text: 'Consulte fichas técnicas, garantias e recomendações de uso. Avalie as condições de umidade e a frequência de utilização de cada peça.' },
  { id: 'impermeabilizacao', title: 'Cuidados antes de assentar revestimentos', photo: '14', text: 'A preparação da base deve seguir o projeto e as instruções do fabricante. Procure orientação técnica sobre impermeabilização, juntas e materiais compatíveis.' },
  { id: 'proporcao', title: 'Proporções e circulação na sala de jantar', photo: '05', text: 'Considere dimensões reais do espaço, circulação e necessidades das pessoas. Faça um estudo de layout antes de escolher o mobiliário.' },
  { id: 'iluminacao', title: 'Camadas de luz para cada ambiente', photo: '01', text: 'Combine luz geral, de tarefa e de destaque. Defina a temperatura de cor conforme o uso do espaço e preveja circuitos independentes.' },
  { id: 'paisagismo', title: 'Plantas certas para varandas ensolaradas', photo: '02', text: 'Observe a incidência de sol e vento. Escolha espécies resistentes, vasos com drenagem e um plano simples de rega e manutenção.' },
  { id: 'sofa', title: 'Como escolher o sofá pelo tamanho da sala', photo: '13', text: 'Meça a parede e a circulação antes de comprar. Deixe passagem livre e prefira tecidos fáceis de limpar para uso diário.' },
  { id: 'closet', title: 'Planejando um closet funcional', photo: '12', text: 'Liste o que será guardado, separe alturas para cabides e gavetas e preveja iluminação interna e ventilação.' },
  { id: 'marmore', title: 'Mármore ou quartzo na bancada?', photo: '15', text: 'Compare porosidade, manutenção e resistência a manchas. Peça amostras e confirme a indicação de uso com o fornecedor.' },
  { id: 'banheiro', title: 'Reforma de banheiro sem dor de cabeça', photo: '08', text: 'Defina o layout, confira pontos de água e esgoto e escolha louças e metais antes de iniciar a obra.' },
  { id: 'home-office', title: 'Home office confortável em pouco espaço', photo: '11', text: 'Priorize luz natural, cadeira ergonômica e bancada na altura certa. Organize cabos e guarde documentos em nichos fechados.' },
  { id: 'piso', title: 'Pisos para áreas molhadas e secas', photo: '19', text: 'Verifique o coeficiente de atrito, a resistência à abrasão e a compatibilidade com a área de uso de cada piso.' },
  { id: 'cores', title: 'Paleta de cores para ambientes integrados', photo: '10', text: 'Escolha uma base neutra e repita duas ou três cores de destaque para criar unidade entre sala, cozinha e varanda.' },
  { id: 'painel-tv', title: 'Painel de TV: altura e distância ideais', photo: '18', text: 'Calcule a distância do sofá conforme o tamanho da tela e posicione o centro da imagem na altura dos olhos.' },
  { id: 'cozinha-ilha', title: 'Cozinha com ilha: o que considerar', photo: '06', text: 'Garanta circulação em volta da ilha, preveja pontos elétricos e defina se ela terá cooktop, cuba ou apenas apoio.' },
  { id: 'cortinas', title: 'Cortinas e persianas para cada janela', photo: '16', text: 'Avalie a entrada de luz, a privacidade desejada e a facilidade de limpeza antes de escolher o tecido e o acionamento.' },
  { id: 'orcamento-obra', title: 'Como montar o orçamento da sua obra', photo: '00', text: 'Separe projeto, mão de obra e materiais, reserve margem para imprevistos e compare propostas com o mesmo escopo.' },
  { id: 'retrofit', title: 'Retrofit: quando vale a pena', photo: '20', text: 'Avalie instalações antigas, estrutura e documentação do imóvel com um profissional antes de decidir pela renovação completa.' },
  { id: 'revestimento-parede', title: 'Revestimentos de parede que fazem diferença', photo: '13', text: 'Texturas, ripados e placas 3D valorizam paredes de destaque. Confira a base e o tipo de fixação recomendados.' },
];

export const photoUrl = (number: string) => `${import.meta.env.BASE_URL}assets/img/stitch/photo-${number}.webp`;

export default function TipsPage() {
  const { id } = useParams();
  const tip = tips.find((item) => item.id === id);
  const pager = useLoadMore(tips);
  return <PublicLayout><main className="public-page"><div className="container-wide">
    {!id ? <>
      <div className="pg-heading"><div className="section-kicker">G+ MARKETPLACE</div><h1 className="display-title">Inspiração e conhecimento.</h1><p className="section-copy">Conteúdo editorial para apoiar suas decisões.</p></div>
      <h2 className="sr-only">Artigos de inspiração e conhecimento</h2>
      <PromoGrid placement="dicas" className="grid-cards-3">{pager.shown.map((item) => <article className="photo-card" key={item.id}>
        <a href={`#/dicas/${item.id}`} className="pg-product-photo"><img loading="lazy" src={photoUrl(item.photo)} alt="Referência visual de arquitetura" /></a>
        <div className="photo-card-body"><div className="eyebrow">GUIA G+</div><h3>{item.title}</h3><p className="section-copy">{item.text.slice(0, 92)}…</p><a className="text-link" href={`#/dicas/${item.id}`}>Ler artigo ↗</a></div>
      </article>)}</PromoGrid>
      {pager.hasMore && <LoadMoreButton onClick={pager.more} />}
    </> : tip ? <>
      <a className="text-link" href="#/dicas">← Todas as dicas</a>
      <TipView level={1} id={tip.id} title={tip.title} text={tip.text} image={photoUrl(tip.photo)} related={tips.filter((item) => item.id !== tip.id).slice(0, 3).map((item) => ({ id: item.id, title: item.title, image: photoUrl(item.photo) }))} />
      <div className="mt-6"><Button asChild><a href="#/profissionais">Encontrar profissionais</a></Button></div>
    </> : <div className="pg-heading"><h1 className="display-title">Artigo não encontrado</h1><a className="text-link" href="#/dicas">Voltar às dicas</a></div>}
  </div></main></PublicLayout>;
}
