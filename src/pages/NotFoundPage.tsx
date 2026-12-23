import { Button } from '@/components/ui/button';
import PublicLayout from './PublicLayout';
import { appHref } from '@/lib/routes';

export default function NotFoundPage() {
  return (
    <PublicLayout>
      <main className="public-page">
        <div className="container-wide">
          <div className="pg-heading"><h1 className="display-title">Página não encontrada</h1><p className="section-copy">Use o menu para retornar ao ecossistema.</p></div>
          <Button asChild><a href={appHref('/')}>Voltar ao início</a></Button>
        </div>
      </main>
    </PublicLayout>
  );
}
