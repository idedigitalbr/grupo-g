import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import './gselect.css';

/*
 * GSelect: dropdown próprio do G+ (Premium Gold) no lugar do <select> nativo.
 * - Modo simples: lista suspensa elegante.
 * - Modo mega menu (prop `mega`): painel grande com cabeçalho "Ver por…",
 *   itens com ícone e contador, card de destaque com imagem e botão,
 *   e fundo escuro com blur para focar no menu. Abre ao clicar e,
 *   em telas com mouse, também ao passar o mouse.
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

const canHover = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

type Rect = { top: number; left: number; width: number; height: number; bottom: number; right: number };

export default function GSelect({ options, value, defaultValue, onChange, name, id, ariaLabel, variant = 'field', lead, mega, className }: GSelectProps) {
  const autoId = useId();
  const triggerId = id ?? `gs-${autoId}`;
  const listId = `${triggerId}-list`;
  const [inner, setInner] = useState(defaultValue ?? options[0]?.value ?? '');
  const current = value ?? inner;
  const selected = options.find((option) => option.value === current) ?? options[0];

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const hoverOpened = useRef(false);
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

  const openMenu = useCallback((byHover = false) => {
    clearTimer();
    hoverOpened.current = byHover;
    measure();
    const index = items.findIndex((option) => option.value === current);
    setActive(index >= 0 ? index : 0);
    setOpen(true);
  }, [items, current, measure]);

  const closeMenu = useCallback((focusTrigger = false) => {
    clearTimer();
    setOpen(false);
    hoverOpened.current = false;
    if (focusTrigger) triggerRef.current?.focus();
  }, []);

  const choose = (next: string) => {
    if (value === undefined) setInner(next);
    if (next !== current) onChange?.(next);
    closeMenu(true);
  };

  /* Reposiciona ao rolar ou redimensionar; fecha com clique fora. */
  useEffect(() => {
    if (!open) return undefined;
    let frame = 0;
    const onMove = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); };
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      closeMenu();
    };
    window.addEventListener('scroll', onMove, true);
    window.addEventListener('resize', onMove);
    document.addEventListener('mousedown', onDown);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onMove, true);
      window.removeEventListener('resize', onMove);
      document.removeEventListener('mousedown', onDown);
    };
  }, [open, measure, closeMenu]);

  useEffect(() => () => clearTimer(), []);

  /* Mantém o item ativo visível na lista. */
  useLayoutEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }, [active, open]);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const last = items.length - 1;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) { event.preventDefault(); openMenu(); }
      return;
    }
    switch (event.key) {
      case 'ArrowDown': event.preventDefault(); setActive((index) => Math.min(last, index + 1)); break;
      case 'ArrowUp': event.preventDefault(); setActive((index) => Math.max(0, index - 1)); break;
      case 'Home': event.preventDefault(); setActive(0); break;
      case 'End': event.preventDefault(); setActive(last); break;
      case 'Enter':
      case ' ': event.preventDefault(); if (items[active]) choose(items[active].value); break;
      case 'Escape': event.preventDefault(); closeMenu(true); break;
      case 'Tab': closeMenu(); break;
      default: break;
    }
  };

  /* Abrir/fechar pelo mouse (só no mega menu e em telas com mouse). */
  const hoverEnter = () => {
    if (!mega || !canHover()) return;
    clearTimer();
    if (!open) timer.current = window.setTimeout(() => openMenu(true), 140);
  };
  const hoverLeave = () => {
    if (!mega || !canHover()) return;
    clearTimer();
    if (!open) return;
    if (hoverOpened.current) timer.current = window.setTimeout(() => closeMenu(), 260);
  };

  const triggerLabel = selected?.label ?? '';
  const showIcon = selected?.icon && selected.value !== '' && variant !== 'dark' && !lead;

  const trigger = (
    <button
      ref={triggerRef}
      id={triggerId}
      type="button"
      role="combobox"
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-controls={listId}
      aria-label={ariaLabel ? `${ariaLabel}: ${triggerLabel}` : undefined}
      aria-activedescendant={open && items[active] ? `${listId}-${active}` : undefined}
      className={`gs-trigger gs-${variant}${open ? ' is-open' : ''}${className ? ` ${className}` : ''}`}
      onClick={() => (open ? closeMenu() : openMenu())}
      onKeyDown={onKeyDown}
      onMouseEnter={hoverEnter}
      onMouseLeave={hoverLeave}
    >
      {lead && <span className="gs-lead">{lead}</span>}
      {showIcon && <span className="gs-lead gs-lead-gold">{selected.icon}</span>}
      <span className="gs-value">{triggerLabel}</span>
      <Chevron />
    </button>
  );

  let panel: ReactNode = null;
  if (open && rect && typeof document !== 'undefined') {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (mega) {
      const featured = items[active];
      const card = featured?.image
        ? { image: featured.image, title: featured.label, text: featured.description ?? mega.feature.text, option: featured }
        : { ...mega.feature, option: featured };
      const width = Math.min(920, vw - 24);
      const left = Math.max(12, Math.min(rect.left - 24, vw - width - 12));
      const top = rect.bottom + 10;
      const pad = 6;
      /* Recorte arredondado no fundo escuro: o botão continua nítido e clicável. */
      const x0 = rect.left - pad; const y0 = rect.top - pad; const x1 = rect.right + pad; const y1 = rect.bottom + pad; const r = 14;
      const hole = `M0 0H${vw}V${vh}H0Z M${x0 + r} ${y0}H${x1 - r}A${r} ${r} 0 0 1 ${x1} ${y0 + r}V${y1 - r}A${r} ${r} 0 0 1 ${x1 - r} ${y1}H${x0 + r}A${r} ${r} 0 0 1 ${x0} ${y1 - r}V${y0 + r}A${r} ${r} 0 0 1 ${x0 + r} ${y0}Z`;
      panel = createPortal(
        <>
          <div className="gs-backdrop" style={{ clipPath: `path(evenodd, '${hole}')` } as CSSProperties} onMouseDown={() => closeMenu()} aria-hidden="true" />
          <div
            ref={panelRef}
            className="gs-mega"
            style={{ top, left, width, maxHeight: Math.max(260, vh - top - 16) }}
            onMouseEnter={() => { if (hoverOpened.current) clearTimer(); }}
            onMouseLeave={hoverLeave}
          >
            <div className="gs-mega-main">
              <div className="gs-mega-head">
                <span className="gs-mega-badge">{mega.icon}</span>
                <span className="gs-mega-headtext"><small>{mega.kicker}</small><strong>{mega.title}</strong></span>
                {allOption && (
                  <button type="button" className={`gs-mega-all${current === '' ? ' is-selected' : ''}`} onClick={() => choose('')}>
                    {mega.allLabel}{totalCount > 0 ? ` (${totalCount})` : ''} <Arrow />
                  </button>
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
                  <button type="button" tabIndex={-1} className="gs-mega-cta" onClick={() => choose(card.option!.value)}>
                    {mega.ctaLabel ? mega.ctaLabel(card.option) : `Explorar ${card.option.label}`} <SmallChevron />
                  </button>
                )}
              </div>
            </aside>
          </div>
        </>,
        document.body,
      );
    } else {
      const below = vh - rect.bottom;
      const upward = below < 240 && rect.top > below;
      const width = Math.max(rect.width, 200);
      const left = Math.max(8, Math.min(rect.left, vw - width - 8));
      const style: CSSProperties = upward
        ? { bottom: vh - rect.top + 6, left, minWidth: width, maxHeight: Math.min(320, rect.top - 16) }
        : { top: rect.bottom + 6, left, minWidth: width, maxHeight: Math.min(320, below - 16) };
      panel = createPortal(
        <div ref={panelRef} className={`gs-panel${variant === 'dark' || variant === 'hero-dark' ? ' is-dark' : ''}${upward ? ' is-up' : ''}`} style={style}>
          <ul id={listId} role="listbox" aria-label={ariaLabel}>
            {items.map((option, index) => (
              <li
                key={option.value || '__all'}
                id={`${listId}-${index}`}
                data-index={index}
                role="option"
                aria-selected={option.value === current}
                className={`gs-option${index === active ? ' is-active' : ''}${option.value === current ? ' is-selected' : ''}`}
                onMouseEnter={() => setActive(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(option.value)}
              >
                {option.icon && <span className="gs-option-icon">{option.icon}</span>}
                <span className="gs-option-label">{option.label}</span>
                {typeof option.count === 'number' && <span className="gs-option-count">{option.count}</span>}
                <Check />
              </li>
            ))}
          </ul>
        </div>,
        document.body,
      );
    }
  }

  return <>{trigger}{name && <input type="hidden" name={name} value={current} />}{panel}</>;
}
