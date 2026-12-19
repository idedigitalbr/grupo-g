import { useState } from 'react';
import { Check, Clipboard } from 'lucide-react';
import { Button } from './ui/button';
import { CouponValidity } from './CouponValidity';
import './coupon-ticket.css';

/** Cupons abrem com 8 (4 linhas de 2 colunas) e o "Ver mais" carrega mais 8; exceção pedida à regra de 18. */
export const COUPON_PAGE_SIZE = 8;

/** Códigos como SOBMEDIDA10 ou BONT05G carregam o percentual; acima de 25 é tratado como número de série. */
function codePercent(code: string) {
  const match = /(?<!\d)(\d{1,2})(?!\d)/.exec(code);
  return match && Number(match[1]) >= 5 && Number(match[1]) % 5 === 0 && Number(match[1]) <= 25 ? [match[0], String(Number(match[1]))] : null;
}

/** Chamada grande do ticket ("10% OFF"). Nunca mostra valor em reais. */
export function couponHeadline(title: string, rule = '', code = '', tag = '') {
  const fold = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const percent = /(\d{1,2})\s?%/.exec(title) ?? /(\d{1,2})\s?%/.exec(rule) ?? (/gratis|gratuit|sem custo|cortesia|cashback/.test(fold(`${title} ${rule}`)) ? null : codePercent(code));
  if (percent) {
    // tira o "10% OFF em" do começo e o "com 9% OFF" do fim para o título não repetir a chamada
    const clean = title
      .replace(/^\s*\d{1,2}\s?%\s*OFF\s*(?:em|de|nos?|nas?|para)?\s*/i, '')
      .replace(/\s*(?:com|:|-)?\s*\d{1,2}\s?%\s*OFF\s*$/i, '')
      .trim();
    const text = clean || title;
    return { big: `${percent[1]}%`, small: 'OFF', kind: 'percent' as const, title: text.charAt(0).toUpperCase() + text.slice(1) };
  }
  const haystack = fold(`${title} ${rule}`);
  if (/gratis|gratuit|sem custo|cortesia/.test(haystack)) return { big: 'GRÁTIS', small: 'BENEFÍCIO', kind: 'word' as const, title };
  if (/cashback/.test(haystack)) return { big: 'CASHBACK', small: 'EM DOBRO', kind: 'word' as const, title };
  // sem percentual: usa a categoria curta (PROJETO, LOGÍSTICA...), exceto status como Ativo/Pausado
  const word = tag.trim();
  if (word && word.length <= 11 && !/^(ativo|pausado|expirado|inativo|rascunho|encerrado)$/i.test(word)) {
    return { big: word.toUpperCase(), small: 'BENEFÍCIO', kind: 'word' as const, title };
  }
  return { big: 'G+', small: 'BENEFÍCIO', kind: 'mark' as const, title };
}

export type CouponTicketProps = {
  tag: string;
  title: string;
  rule?: string;
  validity: string;
  code?: string;
  /** Usado quando o cupom não tem código visível: o botão dispara esta ação. */
  action?: { name: string; id: string; label: string };
  /** Botão que leva a outra página (ex.: "Saiba mais" do cashback). */
  link?: { href: string; label: string };
  /** Força a chamada do canhoto (ex.: cashback "10%" + "CASHBACK") em vez de deduzir do título. */
  headline?: { big: string; small: string };
  onCopy?: (code: string) => void;
};

/**
 * Cupom em formato de ticket (recortes semicirculares + borda serrilhada).
 * Modo escuro: lado escuro texturizado + painel creme (Ticket Gold).
 * Modo claro: ticket escuro com fio dourado e divisória vertical (Black Card).
 */
export function CouponTicket({ tag, title, rule, validity, code, action, link, headline, onCopy }: CouponTicketProps) {
  const [copied, setCopied] = useState(false);
  const head = headline
    ? { ...headline, kind: headline.big.endsWith('%') ? ('percent' as const) : ('word' as const), title }
    : couponHeadline(title, rule, code, tag);

  const copy = () => {
    if (!code) return;
    setCopied(true);
    onCopy?.(code);
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) void navigator.clipboard.writeText(code).catch(() => undefined);
    } catch {
      // sem permissão de área de transferência: mantém só o aviso "Copiado"
    }
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <article className="gt-ticket" title={rule}>
      <div className="gt-shape">
        <div className="gt-face">
          <div className={`gt-stub is-${head.kind}${head.small.length > 4 ? ' has-long-small' : ''}`}>
            <span className="gt-logo" aria-hidden="true">Grupo <b>G+</b></span>
            <span className="gt-big">
              {head.kind === 'percent' ? <><span>{head.big.slice(0, -1)}</span><sup>%</sup></> : head.big}
            </span>
            <span className="gt-small">{head.small}</span>
          </div>
          <div className="gt-body">
            <div className="gt-tag"><span>{tag}</span><i aria-hidden="true" /></div>
            <h3 className="gt-title">{head.title}</h3>
            <CouponValidity value={validity} className="gt-validity" />
            <div className="gt-foot">
              {code ? <code className="gt-code">{code}</code> : null}
              {code ? (
                <Button variant="bare" type="button" className="gt-copy" onClick={copy}>
                  {copied ? <Check aria-hidden="true" /> : <Clipboard aria-hidden="true" />}
                  <span>{copied ? 'Copiado!' : 'Copiar código'}</span>
                </Button>
              ) : link ? (
                <a className="gt-copy" href={link.href}>
                  <span>{link.label}</span>
                </a>
              ) : action ? (
                <Button variant="bare" type="button" className="gt-copy" data-action={action.name} data-id={action.id}>
                  <Clipboard aria-hidden="true" />
                  <span>{action.label}</span>
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
