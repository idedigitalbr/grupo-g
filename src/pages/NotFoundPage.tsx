import { Button } from '@/components/ui/button';
import PublicLayout from './PublicLayout';

export default function NotFoundPage() {
  return (
    <PublicLayout>
      <main className="public-page">
        <div className="container-wide">
          <div className="pg-heading"><div className="section-kicker">G+ MARKETPLACE</div><h1 className="display-title">Página não encontrada</h1><p className="section-copy">Use o menu para retornar ao ecossistema.</p></div>
          <Button asChild><a href="#/">Voltar ao início</a></Button>
        </div>
      </main>
    </PublicLayout>
  );
}
