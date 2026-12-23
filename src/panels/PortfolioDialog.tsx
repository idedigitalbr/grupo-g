/* eslint-disable @typescript-eslint/no-explicit-any -- registros do banco, sem esquema fixo */
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useState } from 'react';
import { flushSync, useSyncStatus } from '../api';
import { useDemoStore } from '../stores/demoStore';
import GSelect from '../components/GSelect';
import { toast } from './demoEngine';
import ImagePicker from './ImagePicker';

export const PORTFOLIO_CATEGORIES = ['Residencial', 'Arquitetura', 'Interiores', 'Comercial', 'Paisagismo', 'Reforma'];

/** Adicionar ou editar um projeto do portfólio do arquiteto logado (a foto vai para o servidor). */
export default function PortfolioDialog({ slug, item, onClose }: { slug: string; item: any | null; onClose: () => void }) {
  const [title, setTitle] = useState<string>(item?.title ?? '');
  const [category, setCategory] = useState<string>(item?.category ?? PORTFOLIO_CATEGORIES[0]);
  const [year, setYear] = useState<string>(String(item?.year ?? new Date().getFullYear()));
  const [description, setDescription] = useState<string>(item?.description ?? '');
  const [image, setImage] = useState<string>(item?.image ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (title.trim().length < 2) return setError('Informe o título do projeto.');
    if (!/^\d{4}$/.test(year.trim())) return setError('Informe o ano com 4 números.');
    if (!image) return setError('Envie uma imagem do projeto.');
    setError('');
    setSaving(true);
    const store = useDemoStore.getState();
    const fields = { title: title.trim(), category, year: year.trim(), description: description.trim(), image };
    const list: any[] = store.data.portfolioProjects ?? [];
    if (item) Object.assign(item, fields);
    else list.unshift({ id: `PF-${Date.now().toString(36).toUpperCase()}`, ...fields, professionalId: slug });
    store.data.portfolioProjects = list;
    store.commit();
    await flushSync();
    setSaving(false);
    const failure = useSyncStatus.getState().error;
    if (failure) return setError(failure);
    toast(item ? 'Projeto atualizado. Já aparece no seu perfil público.' : 'Projeto publicado no seu perfil público.');
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent aria-describedby="pf-desc">
        <div className="modal-top"><div>
          <DialogTitle className="display text-2xl text-gplus-plum mt-2">{item ? 'Editar projeto do portfólio' : 'Adicionar projeto ao portfólio'}</DialogTitle>
          <DialogDescription id="pf-desc" className="text-xs text-gray-500 mt-2 leading-5">Use uma imagem sua ou autorizada. Ela aparece no seu perfil público assim que você salvar.</DialogDescription>
        </div></div>
        <div className="pe-form" data-testid="portfolio-dialog">
          <ImagePicker id="pf-image" label="Imagem do projeto" value={image} onChange={setImage} />
          <div className="pe-field"><Label htmlFor="pf-title">Título do projeto</Label><Input id="pf-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} /></div>
          <div className="pe-grid">
            <div className="pe-field"><Label htmlFor="pf-category">Categoria</Label><GSelect id="pf-category" value={category} onChange={setCategory} options={PORTFOLIO_CATEGORIES.map((value) => ({ value, label: value }))} /></div>
            <div className="pe-field"><Label htmlFor="pf-year">Ano</Label><Input id="pf-year" inputMode="numeric" value={year} onChange={(event) => setYear(event.target.value)} maxLength={4} /></div>
          </div>
          <div className="pe-field"><Label htmlFor="pf-description">Descrição</Label><Textarea id="pf-description" rows={4} value={description} onChange={(event) => setDescription(event.target.value)} maxLength={600} /></div>
          {error && <p className="form-help onb-error" role="alert">{error}</p>}
          <div className="pe-actions">
            <Button type="button" disabled={saving} onClick={() => void save()}>{saving ? 'Salvando…' : item ? 'Salvar projeto' : 'Publicar projeto'}</Button>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
