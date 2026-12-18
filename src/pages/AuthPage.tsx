import { useState } from 'react';
import GSelect from '../components/GSelect';
import './auth.css';

const base = import.meta.env.BASE_URL;

/* Perfis de demonstração: entrar num painel já "faz o login" nesse perfil. */
const demoProfiles = [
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

  return <main className="auth-page auth-full">
    <div className="auth-visual">
      <img src={`${base}assets/img/stitch/photo-00.webp`} alt="Ambiente de arquitetura" />
      <div>
        <span className="section-kicker text-yellow-300">G+ ECOSSISTEMA</span>
        <p className="auth-visual-title">Conexões que transformam espaços e oportunidades.</p>
      </div>
    </div>
    <div className="auth-form-wrap"><div className="auth-form">
      <a href="#/" className="auth-back">← Voltar ao início</a>
      <a href="#/" className="auth-brand" aria-label="Plataforma GMAIS PLUS — Início">
        <span className="auth-logo">
          <span className="auth-logo-glow" aria-hidden="true" />
          <img src={`${base}assets/img/gplus-logo-gold.webp`} alt="" />
        </span>
        <span className="auth-brand-text" aria-hidden="true"><small>Plataforma</small><strong>GMAIS PLUS</strong></span>
      </a>
      <span className="section-kicker">BEM-VINDO AO G+</span>
      <h1 className="display-title auth-title">{register ? 'Crie sua conta.' : 'Que bom ter você de volta.'}</h1>
      <p>{register ? 'Escolha como deseja participar do ecossistema.' : 'Acesse seu espaço para continuar de onde parou.'}</p>

      <div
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
            {register && <div><label className="field-label" htmlFor="auth-name">Nome completo</label><input className="input-control" id="auth-name" name="name" placeholder="Seu nome" /></div>}
            <div><label className="field-label" htmlFor="auth-email">E-mail</label><input className="input-control" id="auth-email" name="email" type="email" placeholder="voce@email.com" /></div>
            {register ? <div><label className="field-label" htmlFor="auth-role">Quero participar como</label><GSelect id="auth-role" name="role" options={['Cliente', 'Arquiteto / Profissional', 'Lojista', 'Parceiro de benefícios', 'Colaborador'].map((item) => ({ value: item, label: item }))} /></div> : <div><label className="field-label" htmlFor="auth-password">Senha</label><input className="input-control" id="auth-password" name="password" type="password" placeholder="Sua senha" /></div>}
            <button className="pill-btn pill-primary w-full" type="submit">{register ? 'Criar conta' : 'Entrar'} ↗</button>
          </fieldset>
        </form>
        <div className="auth-roles" aria-hidden={!open}>
          <strong className="auth-roles-title">Escolha com qual perfil entrar</strong>
          <div className="auth-roles-grid">
            {demoProfiles.map((profile) => <a key={profile.role} href={`#/${profile.role}`} className="auth-role" tabIndex={open ? 0 : -1}>
              <span className="auth-role-icon" aria-hidden="true">{profile.icon}</span>
              <span><strong>{profile.label}</strong><small>{profile.sub}</small></span>
            </a>)}
          </div>
        </div>
      </div>

      <p className="auth-switch">{register ? 'Já possui conta?' : 'Ainda não tem acesso?'} <a href={register ? '#/entrar' : '#/cadastro'}>{register ? 'Entrar' : 'Criar conta'}</a></p>
    </div></div>
  </main>;
}
