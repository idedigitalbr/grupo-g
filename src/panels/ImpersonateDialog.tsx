import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Briefcase, DraftingCompass, Gift, Search, Store, UserRound, X, type LucideIcon } from 'lucide-react';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiFetch, ApiError, panelRouteFor, ROLE_LABEL, useSession, type ApiAccount, type ApiRole } from '@/api';
import { useImpersonateDialog } from './impersonateStore';
import './impersonate.css';

type Choosable = Exclude<ApiRole, 'ADMIN'>;
const TYPES: { role: Choosable; sub: string; Icon: LucideIcon }[] = [
  { role: 'CLIENTE', sub: 'Quem busca projetos e lojas', Icon: UserRound },
  { role: 'ARQUITETO', sub: 'Profissionais com perfil público', Icon: DraftingCompass },
  { role: 'LOJISTA', sub: 'Donos e equipes de lojas', Icon: Store },
  { role: 'PARCEIRO', sub: 'Marcas e parceiros de benefícios', Icon: Gift },
  { role: 'COLABORADOR', sub: 'Equipe com cupom e vantagens', Icon: Briefcase },
];
const PAGE = 18;
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || '?';

interface Page { items: ApiAccount[]; total: number; nextCursor: string | null }

/**
 * Só a administração vê e usa: escolhe o tipo de perfil, depois uma pessoa real daquele tipo (com busca),
 * e entra no painel dela. Quem permite é o servidor; aqui só se pede e se mostra o resultado.
 */
export default function ImpersonateDialog() {
  const open = useImpersonateDialog((state) => state.open);
  const hide = useImpersonateDialog((state) => state.hide);
  const user = useSession((state) => state.user);
  const start = useSession((state) => state.startImpersonation);
  const navigate = useNavigate();
  const [type, setType] = useState<Choosable | null>(null);
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<ApiAccount[]>([]);
  const [total, setTotal] = useState(0);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const run = useRef(0);

  useEffect(() => {
    if (!open) { setType(null); setSearch(''); setItems([]); setError(''); setBusyId(null); }
  }, [open]);

  const load = useCallback(async (role: Choosable, q: string, after: string | null) => {
    const id = ++run.current;
    setLoading(true);
    setError('');
    try {
      const page = await apiFetch<Page>('/api/v1/admin/users', { query: { role, status: 'ativo', q: q.trim() || undefined, limit: PAGE, after: after ?? undefined } });
      if (id !== run.current) return;
      setItems((current) => (after ? [...current, ...page.items] : page.items));
      setTotal(page.total);
      setCursor(page.nextCursor);
    } catch (e) {
      if (id === run.current) setError(e instanceof ApiError ? e.message : 'Não foi possível carregar as pessoas.');
    } finally {
      if (id === run.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open || !type) return;
    const timer = setTimeout(() => { void load(type, search, null); }, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [open, type, search, load]);

  if (user?.role !== 'ADMIN' || user.impersonatedBy) return null;

  const enter = async (account: ApiAccount) => {
    setBusyId(account.id);
    setError('');
    try {
      const me = await start(account.id);
      hide();
      navigate(panelRouteFor(me.role));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Não foi possível entrar no painel desta pessoa.');
      setBusyId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) hide(); }}>
      <DialogContent className="imp-card" aria-describedby="imp-desc">
        <DialogClose className="modal-close float-right" aria-label="Fechar"><X size={18} /></DialogClose>
        <DialogTitle className="display text-2xl text-gplus-plum mt-2">{type ? `Escolha o ${ROLE_LABEL[type].toLowerCase()}` : 'Trocar de perfil'}</DialogTitle>
        <DialogDescription id="imp-desc" className="text-xs text-gray-500 mt-2 leading-5">
          {type ? 'Você vai entrar no painel desta pessoa. O acesso fica registrado na auditoria.' : 'Escolha o tipo de perfil. Depois, a pessoa real que você quer acompanhar.'}
        </DialogDescription>

        {!type && (
          <div className="imp-types" role="list">
            {TYPES.map(({ role, sub, Icon }) => (
              <button key={role} type="button" role="listitem" className="imp-type" onClick={() => setType(role)} data-testid={`imp-type-${role}`}>
                <span className="imp-icon"><Icon size={20} /></span>
                <span><strong>{ROLE_LABEL[role]}</strong><small>{sub}</small></span>
              </button>
            ))}
          </div>
        )}

        {type && (
          <div className="imp-people">
            <div className="imp-bar">
              <Button type="button" variant="outline" onClick={() => { setType(null); setSearch(''); }}><ArrowLeft size={16} />Tipos</Button>
              <label className="imp-search">
                <Search size={16} aria-hidden="true" />
                <Input bare autoFocus value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nome ou e-mail" aria-label="Buscar pessoa" />
              </label>
            </div>
            {error && <p className="imp-error" role="alert">{error}</p>}
            <ul className="imp-list" aria-busy={loading}>
              {items.map((account) => (
                <li key={account.id}>
                  <button type="button" className="imp-person" disabled={busyId !== null} onClick={() => void enter(account)} data-testid="imp-person">
                    <span className="imp-avatar" aria-hidden="true">{initials(account.name)}</span>
                    <span className="imp-info"><strong>{account.name}</strong><small>{account.email}</small></span>
                    <span className="imp-go">{busyId === account.id ? 'Entrando…' : 'Entrar'}</span>
                  </button>
                </li>
              ))}
            </ul>
            {!loading && !error && items.length === 0 && <p className="imp-empty">Nenhuma pessoa encontrada neste tipo de perfil.</p>}
            {loading && items.length === 0 && <p className="imp-empty" role="status">Carregando…</p>}
            {cursor && (
              <Button type="button" variant="outline" className="imp-more" disabled={loading} onClick={() => void load(type, search, cursor)}>
                {loading ? 'Carregando…' : `Ver mais (${items.length} de ${total})`}
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
