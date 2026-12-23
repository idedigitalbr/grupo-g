import type { ReactNode } from 'react';
import { CouponValidity } from '@/components/CouponValidity';
import { Badge, type badgeVariants } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table as DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { VariantProps } from 'class-variance-authority';
import type { Engine } from './engine';
import { LoadMoreButton, useLoadMore } from '../pages/LoadMore';
import { appHref } from '@/lib/routes';

/* Peças visuais dos painéis, com as mesmas classes usadas no protótipo. */

export function Icon({ engine, name, className = 'w-4 h-4' }: { engine: Engine; name: string; className?: string }) {
  return <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: engine.icon(name, className) }} />;
}

export function PageHeading({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) {
  return (
    <>
      <div className="page-heading">
        <div><h1 className="page-title">{title}</h1><p className="page-subtitle">{subtitle}</p></div>
        {action && <div className="page-heading-action">{action}</div>}
      </div>
      <h2 className="sr-only">Conteúdo da página</h2>
    </>
  );
}

export function Panel({ title, sub, action, className = '', children }: { title: string; sub?: string; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <Card className={className}>
      <CardHeader><div><CardTitle>{title}</CardTitle>{sub && <CardDescription>{sub}</CardDescription>}</div>{action}</CardHeader>
      {children}
    </Card>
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
  return <Badge variant={kind as VariantProps<typeof badgeVariants>['variant']}>{text}</Badge>;
}

const STATUS_KINDS: Record<string, string[]> = {
  success: ['Ativa', 'Ativo', 'Aprovado', 'Aprovada', 'Confirmada', 'Publicado', 'Concluído', 'Validado', 'Inscrições abertas'],
  warning: ['Nova', 'Pendente', 'Em análise', 'Em revisão', 'Aguardando envio'],
  info: ['Agendada', 'Enviada', 'Em andamento', 'Em atendimento', 'Em conversa', 'Proposta enviada'],
  danger: ['Recusada', 'Recusado', 'Suspenso', 'Inativa', 'Encerrada'],
};

export function statusKind(status: string): string {
  return Object.keys(STATUS_KINDS).find((kind) => STATUS_KINDS[kind].includes(status)) ?? 'neutral';
}

export function StatusChip({ status }: { status: string }) {
  return <Pill text={status} kind={statusKind(status)} />;
}

type TableProps = { headers: string[]; rows: ReactNode[][]; empty?: string; paged?: boolean };

function TableView({ headers, rows, empty = 'Nenhum registro encontrado.' }: Omit<TableProps, 'paged'>) {
  return (
    <DataTable>
      <TableHeader><TableRow>{headers.map((header) => <TableHead key={header}>{header}</TableHead>)}</TableRow></TableHeader>
      <TableBody>
        {rows.length
          ? rows.map((row, index) => <TableRow key={index}>{row.map((cell, column) => <TableCell key={column}>{cell}</TableCell>)}</TableRow>)
          : <TableRow><TableCell colSpan={headers.length} className="empty-cell">{empty}</TableCell></TableRow>}
      </TableBody>
    </DataTable>
  );
}

/** Tabela com 18 linhas de início e "Ver mais" (padrão da plataforma para listas longas). */
function PagedTable({ rows, ...rest }: Omit<TableProps, 'paged'>) {
  const pager = useLoadMore(rows);
  return (
    <>
      <TableView {...rest} rows={pager.shown} />
      {pager.hasMore && <LoadMoreButton onClick={pager.more} />}
    </>
  );
}

export function Table({ paged, ...props }: TableProps) {
  return paged ? <PagedTable {...props} /> : <TableView {...props} />;
}

export function EmptyState({ engine, title, copy, action }: { engine: Engine; title: string; copy: string; action?: ReactNode }) {
  return <div className="empty-panel"><span className="empty-icon"><Icon engine={engine} name="inbox" /></span><strong>{title}</strong><p>{copy}</p>{action}</div>;
}

export function QuickLink({ engine, href, icon, label, end }: { engine: Engine; href: string; icon: string; label: string; end?: ReactNode }) {
  return <a href={appHref(href)}><Icon engine={engine} name={icon} /><span>{label}</span>{end ?? <Icon engine={engine} name="chevron-right" />}</a>;
}

export function Validity({ value }: { engine: Engine; value: string }) {
  return <CouponValidity value={value} />;
}
