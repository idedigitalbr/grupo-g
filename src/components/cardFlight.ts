/* "Voo" do card do diretório até o topo do perfil: guarda onde ele estava e anima até o lugar novo.
   Roda mesmo com as animações do Windows desligadas: o movimento foi pedido pelo dono do site.
   A largura e a altura são animadas de verdade (não é zoom), então o conteúdo vai se reorganizando. */

type Box = { id: string; at: number; rect: DOMRect; photo: number; title: string };

const DURATION = 750;
const EASING = 'cubic-bezier(.22, 1, .36, 1)';
let origin: Box | null = null;

export function rememberCard(card: HTMLElement, id: string) {
  const photo = card.querySelector<HTMLElement>('.gpd-pro-media');
  const title = card.querySelector<HTMLElement>('.gpd-pro-name');
  origin = {
    id,
    at: Date.now(),
    rect: card.getBoundingClientRect(),
    photo: photo?.offsetWidth ?? 0,
    title: title ? getComputedStyle(title).fontSize : '',
  };
}

export function flyIn(card: HTMLElement | null, id: string) {
  const from = origin;
  if (!card || !from || from.id !== id || Date.now() - from.at > 2000) return;
  origin = null;
  if (typeof card.animate !== 'function') return;

  window.scrollTo({ top: 0, behavior: 'instant' });
  const to = card.getBoundingClientRect();
  const timing = { duration: DURATION, easing: EASING };

  card.animate([
    { transform: `translate(${from.rect.left - to.left}px, ${from.rect.top - to.top}px)`, width: `${from.rect.width}px`, height: `${from.rect.height}px`, boxShadow: '0 30px 70px rgba(0,0,0,.45)' },
    { transform: 'none', width: `${to.width}px`, height: `${to.height}px`, boxShadow: '0 18px 40px rgba(14,13,11,.22)' },
  ], timing);

  const photo = card.querySelector<HTMLElement>('.gpd-pro-media');
  if (photo && from.photo && window.innerWidth > 640) photo.animate([{ width: `${from.photo}px` }, { width: `${photo.offsetWidth}px` }], timing);
  const title = card.querySelector<HTMLElement>('.gpd-pro-name');
  if (title && from.title) title.animate([{ fontSize: from.title }, { fontSize: getComputedStyle(title).fontSize }], timing);

  card.closest('main')?.classList.add('gpa-arriving');
}
