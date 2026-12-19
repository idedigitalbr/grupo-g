import './coupon-validity.css';

const SOON_DAYS = 7;

/** Lê datas no formato dd/mm/aaaa. Retorna null se não for uma data. */
function parseDate(value: string): Date | null {
  const match = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(value);
  if (!match) return null;
  const [, d, m, y] = match;
  const date = new Date(Number(y), Number(m) - 1, Number(d), 23, 59, 59);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function couponValidityState(value: string, now = new Date()) {
  const date = parseDate(value);
  if (!date) return { state: 'ok' as const, days: null };
  const days = Math.ceil((date.getTime() - now.getTime()) / 86_400_000);
  if (days < 0) return { state: 'expired' as const, days };
  if (days <= SOON_DAYS) return { state: 'soon' as const, days };
  return { state: 'ok' as const, days };
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </svg>
  );
}

/** Selo de validade de cupom: destaque dourado, alerta quando faltam poucos dias ou já venceu. */
export function CouponValidity({ value, className = '' }: { value: string; className?: string }) {
  const { state, days } = couponValidityState(value);
  const hasDate = parseDate(value) !== null;
  const label = state === 'expired' ? 'Vencido em' : hasDate ? 'Válido até' : 'Validade';
  let note = '';
  if (state === 'soon') note = days === 0 ? 'Vence hoje' : days === 1 ? 'Falta 1 dia' : `Faltam ${days} dias`;
  return (
    <span className={`coupon-validity is-${state} ${className}`.trim()} data-state={state}>
      <span className="coupon-validity-main">
        <CalendarIcon />
        <span className="coupon-validity-label">{label}</span>
        <strong>{value}</strong>
      </span>
      {note && <em className="coupon-validity-note">{note}</em>}
    </span>
  );
}
