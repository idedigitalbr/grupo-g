import GSelect from '../components/GSelect';
import './auth.css';

const base = import.meta.env.BASE_URL;

/* Entrar e cadastro ficam em tela cheia, sem header e sem footer do site. */
export default function AuthPage({ register, ready }: { register: boolean; ready: boolean }) {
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
      <a href="#/" className="auth-logo" aria-label="Grupo G+ — Início">
        <span className="auth-logo-glow" aria-hidden="true" />
        <img src={`${base}assets/img/gplus-logo-gold.webp`} alt="G+" />
      </a>
      <span className="section-kicker">BEM-VINDO AO G+</span><h1 className="display-title">{register ? 'Crie sua conta.' : 'Que bom ter você de volta.'}</h1>
      <p>{register ? 'Escolha como deseja participar do ecossistema.' : 'Acesse seu espaço para continuar de onde parou.'}</p>
      <p className="detail-side-note">Acesso de demonstração. Não informe dados pessoais ou senha reais.</p>
      <form data-form={register ? 'register' : 'login'} className="space-y-4 mt-7">
        {register && <div><label className="field-label" htmlFor="auth-name">Nome completo *</label><input className="input-control" id="auth-name" name="name" placeholder="Seu nome" required /></div>}
        <div><label className="field-label" htmlFor="auth-email">E-mail *</label><input className="input-control" id="auth-email" name="email" type="email" placeholder="voce@email.com" required /></div>
        {register ? <div><label className="field-label" htmlFor="auth-role">Quero participar como</label><GSelect id="auth-role" name="role" options={['Cliente', 'Arquiteto / Profissional', 'Lojista', 'Parceiro de benefícios', 'Colaborador'].map((item) => ({ value: item, label: item }))} /></div> : <div><label className="field-label" htmlFor="auth-password">Senha *</label><input className="input-control" id="auth-password" name="password" type="password" placeholder="Senha demonstrativa" required /></div>}
        <label className="flex gap-2 text-xs text-gray-500"><input type="checkbox" required /> <span>Concordo com os <a className="text-gplus-plum underline" href="#/termos">termos de uso</a> e a <a className="text-gplus-plum underline" href="#/privacidade">política de privacidade</a>.</span></label>
        <button className="pill-btn pill-primary w-full" type="submit" disabled={!ready}>{ready ? (register ? 'Criar conta' : 'Entrar') : 'Preparando acesso…'} ↗</button>
      </form>
      <p className="auth-switch">{register ? 'Já possui conta?' : 'Ainda não tem acesso?'} <a href={register ? '#/entrar' : '#/cadastro'}>{register ? 'Entrar' : 'Criar conta'}</a></p>
      <div className="demo-access"><strong>Acesso rápido para demonstração</strong><button type="button" disabled={!ready} data-action="role-menu">Escolher um perfil de demonstração ↗</button></div>
    </div></div>
  </main>;
}
