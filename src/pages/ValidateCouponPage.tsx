import { useState, type FormEvent } from 'react';
import GSelect from '../components/GSelect';
import { Icon } from '../panels/ui';
import { useEngine } from '../panels/engine';
import PublicLayout from './PublicLayout';

export default function ValidateCouponPage({ ready }: { ready: boolean }) {
  const engine = useEngine(ready);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!engine) return;
    const data = new FormData(event.currentTarget);
    setResult(engine.validateBenefitCode(String(data.get('code') ?? ''), String(data.get('partner') ?? '')));
  };

  return (
    <PublicLayout>
      <main className="public-page">
        <div className="container-narrow">
          <div className="breadcrumb"><a href="#/">Início</a> / Validar cupom</div>
          <span className="section-kicker">CLUBE DE PARCEIROS G+</span>
          <h1 className="display-title">Validar benefício.</h1>
          <p className="section-copy">Área demonstrativa para o atendente conferir um código ativo sem precisar acessar o painel administrativo.</p>
          {!engine ? <p role="status">Carregando…</p> : (
            <form className="panel mt-8 space-y-4" onSubmit={onSubmit}>
              <div>
                <label className="field-label" htmlFor="validate-partner">Estabelecimento parceiro</label>
                <GSelect id="validate-partner" name="partner" defaultValue="Café Exemplo" options={engine.state.partners.map((partner) => ({ value: partner.name, label: partner.name }))} />
              </div>
              <div>
                <label className="field-label" htmlFor="validate-code">Código do cupom *</label>
                <input className="input-control" id="validate-code" name="code" placeholder="Ex.: GP-7K4P2" required />
              </div>
              <button className="pill-btn pill-primary" type="submit">Consultar código <Icon engine={engine} name="scan-line" /></button>
              <div aria-live="polite">
                {result && <div className={`validation-result ${result.ok ? 'valid' : 'invalid'}`}><Icon engine={engine} name={result.ok ? 'check-circle-2' : 'alert-circle'} /><strong>{result.message}</strong></div>}
              </div>
            </form>
          )}
        </div>
      </main>
    </PublicLayout>
  );
}
