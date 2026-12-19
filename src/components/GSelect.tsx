import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Select, SelectContent, SelectItem, SelectItemText, SelectTrigger } from '@/components/ui/select';
import './gselect.css';
import { Button } from '@/components/ui/button';

/*
 * GSelect: dropdown próprio do G+ (Premium Gold) no lugar do <select> nativo.
 * - Modo simples: lista suspensa elegante.
 * - Modo mega menu (prop `mega`): painel grande com cabeçalho "Ver por…",
 *   itens com ícone e contador, card de destaque com imagem e botão,
 *   aberto como modal no centro da tela, só ao clicar. O botão "voa" até o
 *   canto do modal e vira um chip com X; o fundo fica bem escuro com blur.
 */

export type GSelectOption = {
  value: string;
  label: string;
  icon?: ReactNode;
  count?: number;
  /** Texto curto do card de destaque (mega menu). */
  description?: string;
  /** Imagem do card de destaque (mega menu). */
  image?: string;
};

export type GSelectMega = {
  /** Texto pequeno acima do título, ex.: "Ver lojas por" */
  kicker: string;
  title: string;
  icon?: ReactNode;
  /** Rótulo do link que limpa a escolha, ex.: "Ver todas" */
  allLabel: string;
  /** Total exibido no link "Ver todos" (padrão: soma dos contadores). */
  allCount?: number;
  /** Etiqueta do card de destaque, ex.: "Categorias" */
  featureTag: string;
  /** Card padrão quando nenhum item está em foco */
  feature: { image: string; title: string; text: string };
  ctaLabel?: (option: GSelectOption) => string;
};

type Variant = 'hero-light' | 'hero-dark' | 'toolbar' | 'dark' | 'field';

export type GSelectProps = {
  options: GSelectOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Para formulários não controlados: gera um input escondido. */
  name?: string;
  id?: string;
  ariaLabel?: string;
  variant?: Variant;
  /** Ícone à esquerda dentro do botão. */
  lead?: ReactNode;
  mega?: GSelectMega;
  className?: string;
};

const Chevron = () => <svg className="gs-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6" /></svg>;
const Check = () => <svg className="gs-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="m5 12 4 4 10-10" /></svg>;
const Arrow = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M4 12h15" /><path d="m13 6 6 6-6 6" /></svg>;
const SmallChevron = () => <svg className="gs-mega-go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="m9 6 6 6-6 6" /></svg>;

type Rect = { top: number; left: number; width: number; height: number; bottom: number; right: number };

function GSelectMega({ options, value, defaultValue, onChange, name, id, ariaLabel, variant = 'field', lead, mega, className }: GSelectProps) {
  const autoId = useId();
  const triggerId = id ?? `gs-${autoId}`;
  const listId = `${triggerId}-list`;
  const [inner, setInner] = useState(defaultValue ?? options[0]?.value ?? '');
  const current = value ?? inner;
  const selected = options.find((option) => option.value === current) ?? options[0];

  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [active, setActive] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const chipRef = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);

  /* No mega menu o item "todos" (valor vazio) vira o link do cabeçalho. */
  const items = mega ? options.filter((option) => option.value !== '') : options;
  const allOption = mega ? options.find((option) => option.value === '') : undefined;
  const totalCount = mega?.allCount ?? (mega ? items.reduce((sum, option) => sum + (option.count ?? 0), 0) : 0);

  const measure = useCallback(() => {
    const box = triggerRef.current?.getBoundingClientRect();
    if (box) setRect({ top: box.top, left: box.left, width: box.width, height: box.height, bottom: box.bottom, right: box.right });
  }, []);

  const clearTimer = () => { if (timer.current) window.clearTimeout(timer.current); timer.current = undefined; };

  const openMenu = useCallback(() => {
    clearTimer();
    setClosing(false);
    measure();
    const index = items.findIndex((option) => option.value === current);
    setActive(index >= 0 ? index : 0);
    setOpen(true);
  }, [items, current, measure]);

  /* "Voo" do botão: do lugar original até o canto do modal (e de volta ao fechar). */
  const flyChip = (direction: 'in' | 'out') => {
    const chip = chipRef.current;
    const from = triggerRef.current?.getBoundingClientRect();
    if (!chip || !from || typeof chip.animate !== 'function') return false;
    /* Animação mantida mesmo com "reduzir movimento" do sistema, a pedido do dono (mesma regra do rodapé). */
    const to = chip.getBoundingClientRect();
    const start = { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)`, width: `${from.width}px`, height: `${from.height}px`, borderRadius: '12px' };
    const end = { transform: 'translate(0, 0)', width: `${to.width}px`, height: `${to.height}px`, borderRadius: '999px' };
    chip.animate(direction === 'in' ? [start, end] : [end, start], { duration: direction === 'in' ? 480 : 320, easing: 'cubic-bezier(.2, .85, .25, 1)', fill: 'both' });
    return true;
  };

  const closeMenu = useCallback((focusTrigger = false) => {
    clearTimer();
    const finish = () => {
      setOpen(false);
      setClosing(false);
      if (focusTrigger) triggerRef.current?.focus();
    };
    if (mega && flyChip('out')) {
      setClosing(true);
      timer.current = window.setTimeout(finish, 300);
    } else {
      finish();
    }
  }, [mega]);

  const choose = (next: string) => {
    if (value === undefined) setInner(next);
    if (next !== current) onChange?.(next);
    closeMenu(true);
  };

  /* Lista simples: reposiciona ao rolar. Mega: trava a rolagem da página. Ambos: fecha com clique fora. */
  useEffect(() => {
    if (!open) return undefined;
    let frame = 0;
    const onMove = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); };
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target) || chipRef.current?.contains(target)) return;
      closeMenu();
    };
    const root = document.documentElement;
    const previous = root.style.overflow;
    if (mega) root.style.overflow = 'hidden';
    window.addEventListener('scroll', onMove, true);
    window.addEventListener('resize', onMove);
    document.addEventListener('mousedown', onDown);
    return () => {
      cancelAnimationFrame(frame);
      if (mega) root.style.overflow = previous;
      window.removeEventListener('scroll', onMove, true);
      window.removeEventListener('resize', onMove);
      document.removeEventListener('mousedown', onDown);
    };
  }, [open, mega, measure, closeMenu]);

  useEffect(() => () => clearTimer(), []);

  /* Ao abrir o mega menu, o botão "voa" para o canto do modal. */
  useLayoutEffect(() => {
    if (open && mega) flyChip('in');
  }, [open, mega]);

  /* Mantém o item ativo visível na lista. */
  useLayoutEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }, [active, open]);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const last = items.length - 1;
    const columns = mega && typeof window !== 'undefined' && window.innerWidth > 760 ? 2 : 1;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) { event.preventDefault(); openMenu(); }
      return;
    }
    switch (event.key) {
      case 'ArrowDown': event.preventDefault(); setActive((index) => Math.min(last, index + columns)); break;
      case 'ArrowUp': event.preventDefault(); setActive((index) => Math.max(0, index - columns)); break;
      case 'ArrowRight': if (columns > 1) { event.preventDefault(); setActive((index) => Math.min(last, index + 1)); } break;
      case 'ArrowLeft': if (columns > 1) { event.preventDefault(); setActive((index) => Math.max(0, index - 1)); } break;
      case 'Home': event.preventDefault(); setActive(0); break;
      case 'End': event.preventDefault(); setActive(last); break;
      case 'Enter':
      case ' ': event.preventDefault(); if (items[active]) choose(items[active].value); break;
      case 'Escape': event.preventDefault(); closeMenu(true); break;
      case 'Tab': closeMenu(); break;
      default: break;
    }
  };

  const triggerLabel = selected?.label ?? '';
  const showIcon = selected?.icon && selected.value !== '' && variant !== 'dark' && !lead;

  const trigger = (
    <Button variant="bare"
      ref={triggerRef}
      id={triggerId}
      type="button"
      role="combobox"
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-controls={listId}
      aria-label={ariaLabel ? `${ariaLabel}: ${triggerLabel}` : undefined}
      aria-activedescendant={open && items[active] ? `${listId}-${active}` : undefined}
      className={`gs-trigger gs-${variant}${open ? ' is-open' : ''}${open && mega ? ' is-lifted' : ''}${className ? ` ${className}` : ''}`}
      onClick={() => (open ? closeMenu() : openMenu())}
      onKeyDown={onKeyDown}
    >
      {lead && <span className="gs-lead">{lead}</span>}
      {showIcon && <span className="gs-lead gs-lead-gold">{selected.icon}</span>}
      <span className="gs-value">{triggerLabel}</span>
      <Chevron />
    </Button>
  );

  let panel: ReactNode = null;
  if (open && rect && typeof document !== 'undefined') {
    if (mega) {
      const featured = items[active];
      const card = featured?.image
        ? { image: featured.image, title: featured.label, text: featured.description ?? mega.feature.text, option: featured }
        : { ...mega.feature, option: featured };
      panel = createPortal(
        <div className={`gs-modal-layer${closing ? ' is-closing' : ''}`}>
          <div className="gs-backdrop" onMouseDown={() => closeMenu(true)} aria-hidden="true" />
          <div ref={panelRef} className="gs-mega-wrap" role="dialog" aria-modal="true" aria-label={`${mega.kicker} ${mega.title}`}>
            <Button variant="bare" ref={chipRef} type="button" className="gs-mega-chip" tabIndex={-1} aria-label={`Fechar ${mega.title}`} onClick={() => closeMenu(true)}>
              {selected?.icon && selected.value !== '' && <span className="gs-mega-chip-icon">{selected.icon}</span>}
              <span className="gs-mega-chip-label">{triggerLabel}</span>
              <span className="gs-mega-chip-x" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg></span>
            </Button>
            <div className="gs-mega">
            <div className="gs-mega-body">
              <div className="gs-mega-main">
                <div className="gs-mega-head">
                  <span className="gs-mega-badge">{mega.icon}</span>
                  <span className="gs-mega-headtext"><small>{mega.kicker}</small><strong>{mega.title}</strong></span>
                  {allOption && (
                    <Button variant="bare" type="button" className={`gs-mega-all${current === '' ? ' is-selected' : ''}`} onClick={() => choose('')}>
                      {mega.allLabel}{totalCount > 0 ? ` (${totalCount})` : ''} <Arrow />
                    </Button>
                  )}
                </div>
                <ul id={listId} role="listbox" aria-label={ariaLabel} className="gs-mega-list">
                  {items.map((option, index) => (
                    <li
                      key={option.value}
                      id={`${listId}-${index}`}
                      data-index={index}
                      role="option"
                      aria-selected={option.value === current}
                      style={{ '--gs-i': index } as CSSProperties}
                      className={`gs-mega-item${index === active ? ' is-active' : ''}${option.value === current ? ' is-selected' : ''}`}
                      onMouseEnter={() => setActive(index)}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => choose(option.value)}
                    >
                      <span className="gs-mega-icon">{option.icon}</span>
                      <span className="gs-mega-label">{option.label}</span>
                      {typeof option.count === 'number' && <span className="gs-mega-count">({option.count})</span>}
                      {option.value === current ? <Check /> : <SmallChevron />}
                    </li>
                  ))}
                </ul>
              </div>
              <aside className="gs-mega-feature" aria-hidden="true">
                <div className="gs-mega-photo"><img key={card.image} src={card.image} alt="" /></div>
                <div className="gs-mega-feature-body">
                  <span className="gs-mega-tag">{mega.featureTag}</span>
                  <strong>{card.title}</strong>
                  <p>{card.text}</p>
                  {card.option && (
                    <Button variant="bare" type="button" tabIndex={-1} className="gs-mega-cta" onClick={() => choose(card.option!.value)}>
                      {mega.ctaLabel ? mega.ctaLabel(card.option) : `Explorar ${card.option.label}`} <SmallChevron />
                    </Button>
                  )}
                </div>
              </aside>
            </div>
            </div>
          </div>
        </div>,
        document.body,
      );
    }
  }

  return <>{trigger}{name && <input type="hidden" name={name} value={current} />}{panel}</>;
}

/* Valor vazio ("todas") não existe no Select do Radix: troca por um valor interno. */
const ALL = '__all';
const encode = (value: string) => (value === '' ? ALL : value);

/* Lista simples: Select do shadcn/ui (Radix) vestido com as classes do G+. */
function GSelectSimple({ options, value, defaultValue, onChange, name, id, ariaLabel, variant = 'field', lead, className }: GSelectProps) {
  const autoId = useId();
  const triggerId = id ?? `gs-${autoId}`;
  const [inner, setInner] = useState(defaultValue ?? options[0]?.value ?? '');
  const [open, setOpen] = useState(false);
  const current = value ?? inner;
  const selected = options.find((option) => option.value === current) ?? options[0];
  const dark = variant === 'dark' || variant === 'hero-dark';
  const showIcon = selected?.icon && selected.value !== '' && variant !== 'dark' && !lead;
  const label = selected?.label ?? '';

  const choose = (next: string) => {
    const real = next === ALL ? '' : next;
    if (value === undefined) setInner(real);
    if (real !== current) onChange?.(real);
  };

  return (
    <>
      <Select value={encode(current)} onValueChange={choose} open={open} onOpenChange={setOpen}>
        <SelectTrigger
          id={triggerId}
          aria-label={ariaLabel ? `${ariaLabel}: ${label}` : undefined}
          className={`gs-trigger gs-${variant}${open ? ' is-open' : ''}${className ? ` ${className}` : ''}`}
        >
          {lead && <span className="gs-lead">{lead}</span>}
          {showIcon && <span className="gs-lead gs-lead-gold">{selected.icon}</span>}
          <span className="gs-value">{label}</span>
          <Chevron />
        </SelectTrigger>
        <SelectContent className={`gs-panel${dark ? ' is-dark' : ''}`} aria-label={ariaLabel}>
          {options.map((option) => (
            <SelectItem key={option.value || '__all'} value={encode(option.value)} className={`gs-option${option.value === current ? ' is-selected' : ''}`}>
              {option.icon && <span className="gs-option-icon">{option.icon}</span>}
              <SelectItemText><span className="gs-option-label">{option.label}</span></SelectItemText>
              {typeof option.count === 'number' && <span className="gs-option-count">{option.count}</span>}
              <Check />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {name && <input type="hidden" name={name} value={current} />}
    </>
  );
}

export default function GSelect(props: GSelectProps) {
  return props.mega ? <GSelectMega {...props} /> : <GSelectSimple {...props} />;
}
