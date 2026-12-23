import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ImagePlus } from 'lucide-react';
import { useRef, useState } from 'react';
import { IMAGE_ACCEPT, ImageError, prepareImage, type ImageKind } from '../lib/prepareImage';
import { assetUrl } from '../pages/useDemoData';

/** Escolhe uma foto, reduz e envia ao servidor (POST /api/v1/files); devolve o endereço pronto para gravar. */
export default function ImagePicker({ id, label, value, kind = 'photo', help, onChange }: { id: string; label: string; value: string; kind?: ImageKind; help?: string; onChange: (url: string) => void }) {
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
    <div className={`onb-image onb-image--${kind} pe-image`}>
      <Label htmlFor={id}>{label}</Label>
      <div className="onb-image-row">
        <div className={`onb-image-preview${value ? ' has-image' : ''}`} aria-hidden={!value}>
          {value ? <img src={assetUrl(value)} alt={`Prévia: ${label}`} /> : <ImagePlus size={26} strokeWidth={1.5} aria-hidden="true" />}
        </div>
        <div className="onb-image-actions">
          <Button type="button" variant="outline" disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Enviando…' : value ? 'Trocar imagem' : 'Escolher imagem'}</Button>
          {help && <p className="form-help">{help}</p>}
        </div>
      </div>
      <input ref={input} id={id} className="onb-file" type="file" accept={IMAGE_ACCEPT} onChange={(event) => void pick(event.target.files?.[0])} tabIndex={-1} aria-label={label} />
      {problem && <p className="form-help onb-error" role="alert">{problem}</p>}
    </div>
  );
}
