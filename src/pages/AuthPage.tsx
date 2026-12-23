import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { ApiError, ApiUnavailableError, isLiveMode, panelRouteFor, useSession, type ApiRole } from '../api';
import { DEMO_PASSWORD, isDemoLoginEnabled, toLoginEmail } from '../api/loginIdentifier';
import GSelect from '../components/GSelect';
import './auth.css';
import { appHref, panelPath, type PanelRole } from '@/lib/routes';

const base = import.meta.env.BASE_URL;

const ROLE_LABEL: Record<ApiRole, string> = {
  CLIENTE: 'Cliente', ARQUITETO: 'Arquiteto', LOJISTA: 'Lojista', PARCEIRO: 'Parceiro', COLABORADOR: 'Colaborador', ADMIN: 'Administração',
};

const DEMO_USERS = [
  { user: 'cliente', label: 'cliente' }, { user: 'arquiteto', label: 'arquiteto' }, { user: 'lojista', label: 'lojista' },
  { user: 'parceiro', label: 'parceiro' }, { user: 'colaborador', label: 'colaborador' }, { user: 'admin', label: 'admin' },
];

const loginSchema = z.object({
  email: z.string().trim().pipe(z.email('Digite um usuário ou e-mail válido.')),
  password: z.string().min(1, 'Digite sua senha.'),
});
const registerSchema = loginSchema.extend({
  name: z.string().trim().min(2, 'Digite seu nome completo.'),
  password: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres.'),
});

/* Entrar e cadastrar de verdade (API ligada): mesmo visual, campos ativos. */
function LiveAuth({ register }: { register: boolean }) {
  const navigate = useNavigate();
  const { status, user, login, register: signUp, logout } = useSession();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (status === 'authenticated' && user) {
    return <div className="auth-live auth-live-done">
      <p className="auth-live-hello">Você entrou como <strong>{user.name}</strong> ({ROLE_LABEL[user.role]}).</p>
      <Button className="w-full" type="button" onClick={() => navigate(panelRouteFor(user.role))}>Ir para o meu painel ↗</Button>
      <Button className="w-full" type="button" variant="outline" onClick={() => void logout()}>Sair da conta</Button>
    </div>;
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    /* No login, "lojista" vira "lojista@gplus.local"; no cadastro o e-mail é sempre completo. */
    if (!register) data.email = toLoginEmail(data.email ?? '');
    const parsed = (register ? registerSchema : loginSchema).safeParse(data);
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Confira os campos.'); return; }
    await enter(register ? () => signUp(data.name, data.email, data.password) : () => login(data.email, data.password));
  };

  const enter = async (action: () => Promise<{ role: ApiRole }>) => {
    setError('');
    setBusy(true);
    try {
      const me = await action();
      navigate(panelRouteFor(me.role));
    } catch (failure) {
      if (failure instanceof ApiUnavailableError) setError('Não foi possível falar com o servidor agora.');
      else setError(failure instanceof ApiError ? failure.message : 'Não foi possível concluir. Tente de novo.');
    } finally {
      setBusy(false);
    }
  };

  return <form className="auth-live" onSubmit={(event) => void submit(event)} noValidate>
    <fieldset disabled={busy || status === 'checking'}>
      {register && <div><Label htmlFor="auth-name">Nome completo</Label><Input id="auth-name" name="name" autoComplete="name" placeholder="Seu nome" /></div>}
      {register
        ? <div><Label htmlFor="auth-email">E-mail</Label><Input id="auth-email" name="email" type="email" autoComplete="email" placeholder="voce@email.com" /></div>
        : <div><Label htmlFor="auth-email">Usuário ou e-mail</Label><Input id="auth-email" name="email" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="Seu usuário ou voce@email.com" /></div>}
      <div><Label htmlFor="auth-password">Senha</Label><Input id="auth-password" name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} placeholder={register ? 'Mínimo de 8 caracteres' : 'Sua senha'} /></div>
      {error && <p className="auth-live-error" role="alert">{error}</p>}
      <Button className="w-full" type="submit">{busy ? 'Aguarde…' : register ? 'Criar conta' : 'Entrar'} ↗</Button>
      {register && <p className="auth-live-note">O cadastro cria uma conta de Cliente. Perfis de arquiteto, lojista, parceiro e colaborador são liberados pela equipe G+.</p>}
      {!register && isDemoLoginEnabled() && <div className="auth-demo-quick">
        <small>Demonstração: entrar com um clique</small>
        <div className="auth-demo-quick-grid">
          {DEMO_USERS.map((item) => <Button key={item.user} type="button" variant="outline" onClick={() => void enter(() => login(toLoginEmail(item.user), DEMO_PASSWORD))}>Entrar como {item.label}</Button>)}
        </div>
      </div>}
    </fieldset>
  </form>;
}

/* Perfis de demonstração: entrar num painel já "faz o login" nesse perfil. */
const demoProfiles: { role: PanelRole; label: string; sub: string; icon: string }[] = [
  { role: 'cliente', label: 'Cliente', sub: 'Meu espaço G+', icon: 'C' },
  { role: 'profissional', label: 'Arquiteto', sub: 'Painel profissional', icon: 'A' },
  { role: 'lojista', label: 'Lojista', sub: 'Painel comercial', icon: 'L' },
  { role: 'parceiro', label: 'Parceiro', sub: 'Clube de Parceiros G+', icon: 'P' },
  { role: 'colaborador', label: 'Colaborador', sub: 'Benefícios da equipe', icon: 'Co' },
  { role: 'admin', label: 'Administração', sub: 'Gestão do ecossistema', icon: 'G+' },
];

/* Entrar e cadastro ficam em tela cheia, sem header e sem footer do site.
   Os campos ficam desligados: ao passar o mouse ou tocar, aparecem os perfis para escolher. */
export default function AuthPage({ register }: { register: boolean; ready?: boolean }) {
  const [open, setOpen] = useState(false);
  const status = useSession((state) => state.status);
  const init = useSession((state) => state.init);
  useEffect(() => { void init(); }, [init]);
  /* Com API ligada o login é real. Sem API (ou se ela não responder) vale a demonstração de sempre. */
  const live = status === 'checking' || isLiveMode(status);
  const offline = status === 'offline';

  return <main className="auth-page auth-full">
    <div className="auth-visual">
      <img src={`${base}assets/img/stitch/photo-00.webp`} alt="Ambiente de arquitetura" />
      <div>
        
        <p className="auth-visual-title">Conexões que transformam espaços e oportunidades.</p>
      </div>
    </div>
    <div className="auth-form-wrap"><div className="auth-form">
      <a href={appHref('/')} className="auth-back">← Voltar ao início</a>
      <a href={appHref('/')} className="auth-brand" aria-label="Plataforma GMAIS PLUS — Início">
        <span className="auth-logo">
          <span className="auth-logo-glow" aria-hidden="true" />
          <img src={`${base}assets/img/gplus-logo-gold.webp`} alt="" />
        </span>
        <span className="auth-brand-text" aria-hidden="true"><small>Plataforma</small><strong>GMAIS PLUS</strong></span>
      </a>
      
      <h1 className="display-title auth-title">{register ? 'Crie sua conta.' : 'Que bom ter você de volta.'}</h1>
      <p>{register ? (live ? 'Preencha os dados para participar do ecossistema.' : 'Escolha como deseja participar do ecossistema.') : 'Acesse seu espaço para continuar de onde parou.'}</p>

      {live ? <LiveAuth register={register} /> : <div
        className={`auth-fields${open ? ' is-open' : ''}`}
        tabIndex={0}
        aria-label="Escolher um perfil de demonstração"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false); }}
        onClick={() => setOpen(true)}
      >
        <form className="auth-disabled-form" aria-hidden={open} onSubmit={(event) => event.preventDefault()}>
          <fieldset disabled>
            {register && <div><Label htmlFor="auth-name">Nome completo</Label><Input id="auth-name" name="name" placeholder="Seu nome" /></div>}
            <div><Label htmlFor="auth-email">E-mail</Label><Input id="auth-email" name="email" type="email" placeholder="voce@email.com" /></div>
            {register ? <div><Label htmlFor="auth-role">Quero participar como</Label><GSelect id="auth-role" name="role" options={['Cliente', 'Arquiteto / Profissional', 'Lojista', 'Parceiro de benefícios', 'Colaborador'].map((item) => ({ value: item, label: item }))} /></div> : <div><Label htmlFor="auth-password">Senha</Label><Input id="auth-password" name="password" type="password" placeholder="Sua senha" /></div>}
            <Button className="w-full" type="submit">{register ? 'Criar conta' : 'Entrar'} ↗</Button>
          </fieldset>
        </form>
        <div className="auth-roles" aria-hidden={!open}>
          <strong className="auth-roles-title">Escolha com qual perfil entrar</strong>
          <div className="auth-roles-grid">
            {demoProfiles.map((profile) => <a key={profile.role} href={appHref(panelPath(profile.role))} className="auth-role" tabIndex={open ? 0 : -1}>
              <span className="auth-role-icon" aria-hidden="true">{profile.icon}</span>
              <span><strong>{profile.label}</strong><small>{profile.sub}</small></span>
            </a>)}
          </div>
        </div>
      </div>}
      {offline && <p className="auth-offline" role="status">A conta real não está disponível agora. Você pode explorar a plataforma em modo demonstração.</p>}

      <p className="auth-switch">{register ? 'Já possui conta?' : 'Ainda não tem acesso?'} <a href={register ? appHref('/entrar') : appHref('/cadastro')}>{register ? 'Entrar' : 'Criar conta'}</a></p>
    </div></div>
  </main>;
}
