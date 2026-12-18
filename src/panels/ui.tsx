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
