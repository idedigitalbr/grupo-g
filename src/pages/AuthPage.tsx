import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DraftingCompass, Handshake, ShieldCheck, Store, User, Users, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { ApiError, ApiUnavailableError, isLiveMode, panelRouteFor, useSession, type ApiRole } from '../api';
import { showProfileShortcuts, toLoginEmail } from '../api/loginIdentifier';
import GSelect from '../components/GSelect';
import './auth.css';
import { appHref, panelPath, type PanelRole } from '@/lib/routes';

const base = import.meta.env.BASE_URL;

const ROLE_LABEL: Record<ApiRole, string> = {
  CLIENTE: 'Cliente', ARQUITETO: 'Arquiteto', LOJISTA: 'Lojista', PARCEIRO: 'Parceiro', COLABORADOR: 'Colaborador', ADMIN: 'Administração',
};

type SignupType = 'CLIENTE' | 'ARQUITETO' | 'LOJISTA' | 'PARCEIRO' | 'COLABORADOR';

/* Tipos de conta que a pessoa cria sozinha. Administração é sempre dada pela equipe G+; parceiro e colaborador passam pela aprovação dela. */
const SIGNUP_TYPES: { type: SignupType; label: string; hint: string; Icon: LucideIcon }[] = [
  { type: 'CLIENTE', label: 'Cliente', hint: 'Quero montar meu projeto', Icon: User },
  { type: 'ARQUITETO', label: 'Arquiteto', hint: 'Tenho um perfil profissional', Icon: DraftingCompass },
  { type: 'LOJISTA', label: 'Lojista', hint: 'Tenho uma loja', Icon: Store },
  { type: 'PARCEIRO', label: 'Parceiro', hint: 'Tenho um estabelecimento e quero oferecer vantagens no Clube G+', Icon: Handshake },
  { type: 'COLABORADOR', label: 'Colaborador', hint: 'Trabalho em uma empresa participante e quero os benefícios', Icon: Users },
];
const SIGNUP_FROM_QUERY: Record<string, SignupType> = { cliente: 'CLIENTE', arquiteto: 'ARQUITETO', profissional: 'ARQUITETO', lojista: 'LOJISTA', loja: 'LOJISTA', parceiro: 'PARCEIRO', colaborador: 'COLABORADOR' };

/* Atalhos do modo teste: cada perfil preenche o usuário com o próprio nome. A senha nunca vem do código. */
const SHORTCUT_PROFILES: { user: string; label: string; Icon: LucideIcon }[] = [
  { user: 'cliente', label: 'Cliente', Icon: User },
  { user: 'arquiteto', label: 'Arquiteto', Icon: DraftingCompass },
  { user: 'lojista', label: 'Lojista', Icon: Store },
  { user: 'parceiro', label: 'Parceiro', Icon: Handshake },
  { user: 'colaborador', label: 'Colaborador', Icon: Users },
  { user: 'admin', label: 'Admin', Icon: ShieldCheck },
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
  const [picked, setPicked] = useState('');
  const [params] = useSearchParams();
  const [accountType, setAccountType] = useState<SignupType | ''>(() => SIGNUP_FROM_QUERY[(params.get('tipo') ?? '').toLowerCase()] ?? '');
  const formRef = useRef<HTMLFormElement>(null);

  /* Atalho de perfil: escreve o nome do perfil no campo de usuário e leva o foco para a senha. */
  const pickProfile = (name: string) => {
    const form = formRef.current;
    if (!form) return;
    const field = form.elements.namedItem('email') as HTMLInputElement | null;
    if (field) field.value = name;
    setPicked(name);
    setError('');
    (form.elements.namedItem('password') as HTMLInputElement | null)?.focus();
  };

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
    /* Sem "@", o usuário simples vira "usuario@gplus.local", no login e no cadastro. */
    data.email = toLoginEmail(data.email ?? '');
    if (register && !accountType) { setError('Escolha o tipo de conta que você quer criar.'); return; }
    const parsed = (register ? registerSchema : loginSchema).safeParse(data);
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Confira os campos.'); return; }
    /* Cliente é o padrão da conta; os outros tipos o servidor confere e cria o cadastro depois. */
    const chosen = accountType === 'CLIENTE' || accountType === '' ? undefined : accountType;
    await enter(register ? () => signUp(data.name, data.email, data.password, chosen) : () => login(data.email, data.password));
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

  return <form ref={formRef} className="auth-live" onSubmit={(event) => void submit(event)} noValidate>
    <fieldset disabled={busy || status === 'checking'}>
      {!register && showProfileShortcuts() && <div className="auth-shortcuts" role="group" aria-label="Atalhos de perfil (modo teste)">
        <small>Modo teste: toque no perfil para preencher o usuário</small>
        <div className="auth-shortcuts-row">
          {SHORTCUT_PROFILES.map(({ user: name, label, Icon }) => <button
            key={name}
            type="button"
            className="auth-shortcut"
            aria-pressed={picked === name}
            onClick={() => pickProfile(name)}
          ><Icon aria-hidden="true" size={20} strokeWidth={1.75} /><span>{label}</span></button>)}
        </div>
      </div>}
      {register && <div className="auth-shortcuts" role="group" aria-label="Tipo de conta">
        <small>Que tipo de conta você quer criar?</small>
        <div className="auth-shortcuts-row is-signup">
          {SIGNUP_TYPES.map(({ type, label, Icon }) => <button
            key={type}
            type="button"
            className="auth-shortcut"
            aria-pressed={accountType === type}
            onClick={() => { setAccountType(type); setError(''); }}
          ><Icon aria-hidden="true" size={20} strokeWidth={1.75} /><span>{label}</span></button>)}
        </div>
        {accountType && <p className="auth-type-hint" role="status">{SIGNUP_TYPES.find((item) => item.type === accountType)?.hint}.</p>}
      </div>}
      {(!register || accountType) && <div className={register ? 'auth-reveal' : undefined}>
        {register && <div><Label htmlFor="auth-name">Nome completo</Label><Input id="auth-name" name="name" autoComplete="name" placeholder="Seu nome" /></div>}
        {register
          ? <div><Label htmlFor="auth-email">E-mail ou usuário</Label><Input id="auth-email" name="email" type="text" autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder="voce@email.com ou um usuário" /></div>
          : <div><Label htmlFor="auth-email">Usuário ou e-mail</Label><Input id="auth-email" name="email" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="Seu usuário ou voce@email.com" /></div>}
        <div><Label htmlFor="auth-password">Senha</Label><Input id="auth-password" name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} placeholder={register ? 'Mínimo de 8 caracteres' : 'Sua senha'} /></div>
        {error && <p className="auth-live-error" role="alert">{error}</p>}
        <Button className="w-full" type="submit">{busy ? 'Aguarde…' : register ? 'Criar conta' : 'Entrar'} ↗</Button>
      </div>}
      {register && !accountType && error && <p className="auth-live-error" role="alert">{error}</p>}
      {register && <p className="auth-live-note">{accountType === 'ARQUITETO' || accountType === 'LOJISTA'
        ? 'Depois de criar a conta, você preenche os dados do seu perfil em um passo a passo. O painel abre quando o cadastro estiver completo.'
        : accountType === 'PARCEIRO' || accountType === 'COLABORADOR'
          ? 'Depois de criar a conta, você preenche o cadastro em um passo a passo e a equipe G+ analisa. O painel abre quando for aprovado.'
          : 'A conta de cliente já abre o seu espaço G+ logo depois de criada.'}</p>}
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
      <p>{register ? (live ? 'Escolha o tipo de conta e preencha os dados para participar do ecossistema.' : 'Escolha como deseja participar do ecossistema.') : 'Acesse seu espaço para continuar de onde parou.'}</p>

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
