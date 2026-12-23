import { ImagePlus } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { IMAGE_ACCEPT, ImageError, prepareImage, type ImageKind } from '../lib/prepareImage';
import { assetUrl } from '../pages/useDemoData';
import './image-field.css';

/**
 * Escolher imagem nos formulários dos painéis. A foto é reduzida no navegador e, com a API ligada,
 * enviada ao servidor: o campo guarda só o endereço público (ver `prepareImage`).
 */
export default function ImageUploadField({ id, label, value, onChange, kind = 'photo', help, error, required }: {
  id: string; label: string; value: string; onChange: (next: string) => void; kind?: ImageKind; help?: string; error?: string; required?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setProblem('');
    try {
      onChange(await prepareImage(file, kind));
    } catch (failure) {
      setProblem(failure instanceof ImageError ? failure.message : 'Não foi possível usar essa imagem. Tente outra.');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <div className={`img-field img-field--${kind}`}>
      <Label htmlFor={id}>{label}{required ? ' *' : ''}</Label>
      <div className="img-field-row">
        <div className={`img-field-preview${value ? ' has-image' : ''}`} aria-hidden={!value}>
          {value ? <img src={assetUrl(value)} alt={`Prévia: ${label}`} /> : <ImagePlus size={24} strokeWidth={1.5} aria-hidden="true" />}
        </div>
        <div className="img-field-actions">
          <Button type="button" variant="outline" disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Enviando…' : value ? 'Trocar imagem' : 'Escolher imagem'}</Button>
          {help && <p className="form-help">{help}</p>}
        </div>
      </div>
      <input ref={input} id={id} className="img-field-file" type="file" accept={IMAGE_ACCEPT} onChange={(event) => void pick(event.target.files?.[0])} tabIndex={-1} aria-label={label} />
      {(problem || error) && <p className="form-help" role="alert">{problem || error}</p>}
    </div>
  );
}
