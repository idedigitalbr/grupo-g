import type { ReactNode } from 'react';
import type { Engine } from './engine';

/* Peças visuais dos painéis, com as mesmas classes usadas no protótipo. */

export function Icon({ engine, name, className = 'w-4 h-4' }: { engine: Engine; name: string; className?: string }) {
  return <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: engine.icon(name, className) }} />;
}

export function PageHeading({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) {
  return (
    <div className="page-heading">
      <div><div className="section-kicker">G+ ECOSSISTEMA</div><h1 className="page-title">{title}</h1><p className="page-subtitle">{subtitle}</p></div>
      {action && <div className="page-heading-action">{action}</div>}
    </div>
  );
}

export function Panel({ title, sub, action, className = '', children }: { title: string; sub?: string; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={`panel ${className}`.trim()}>
      <div className="panel-head"><div><h2 className="panel-title">{title}</h2>{sub && <p className="panel-subtitle">{sub}</p>}</div>{action}</div>
      {children}
    </section>
  );
}

const TONES = { yellow: 'tone-yellow', green: 'tone-green', plum: 'tone-plum', lavender: '' };

export function Kpi({ engine, label, value, delta, icon = 'activity', tone = 'lavender' }: { engine: Engine; label: string; value: ReactNode; delta: string; icon?: string; tone?: keyof typeof TONES }) {
  return (
    <article className="kpi-card">
      <div className="flex justify-between items-start gap-3"><span className="kpi-label">{label}</span><span className={`kpi-icon ${TONES[tone]}`}><Icon engine={engine} name={icon} /></span></div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-foot"><span className="kpi-delta"><Icon engine={engine} name="trending-up" className="w-3 h-3" /> {delta}</span></div>
    </article>
  );
}

export function Pill({ text, kind = 'neutral' }: { text: ReactNode; kind?: string }) {
  return <span className={`chip chip-${kind}`}>{text}</span>;
}

const STATUS_KINDS: Record<string, string[]> = {
  success: ['Ativa', 'Ativo', 'Aprovado', 'Aprovada', 'Confirmada', 'Publicado', 'Concluído', 'Validado', 'Inscrições abertas'],
  warning: ['Nova', 'Pendente', 'Em análise', 'Em revisão', 'Aguardando envio'],
  info: ['Agendada', 'Enviada', 'Em andamento', 'Em atendimento', 'Em conversa', 'Proposta enviada'],
  danger: ['Recusada', 'Inativa', 'Encerrada'],
};

export function statusKind(status: string): string {
  return Object.keys(STATUS_KINDS).find((kind) => STATUS_KINDS[kind].includes(status)) ?? 'neutral';
}

export function StatusChip({ status }: { status: string }) {
  return <Pill text={status} kind={statusKind(status)} />;
}

export function Table({ headers, rows, empty = 'Nenhum registro encontrado.' }: { headers: string[]; rows: ReactNode[][]; empty?: string }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead>
        <tbody>
          {rows.length
            ? rows.map((row, index) => <tr key={index}>{row.map((cell, column) => <td key={column}>{cell}</td>)}</tr>)
            : <tr><td colSpan={headers.length} className="empty-cell">{empty}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

export function EmptyState({ engine, title, copy, action }: { engine: Engine; title: string; copy: string; action?: ReactNode }) {
  return <div className="empty-panel"><span className="empty-icon"><Icon engine={engine} name="inbox" /></span><strong>{title}</strong><p>{copy}</p>{action}</div>;
}

export function QuickLink({ engine, href, icon, label, end }: { engine: Engine; href: string; icon: string; label: string; end?: ReactNode }) {
  return <a href={`#${href}`}><Icon engine={engine} name={icon} /><span>{label}</span>{end ?? <Icon engine={engine} name="chevron-right" />}</a>;
}

export function Validity({ engine, value }: { engine: Engine; value: string }) {
  return <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: engine.validity(value) }} />;
}
