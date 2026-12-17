const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const appHtml = { innerHTML: '' };
const modalHtml = { innerHTML: '' };
const toastHtml = { innerHTML: '' };
const listeners = {};
const storage = {};
const document = {
  getElementById(id) {
    if (id === 'app') return appHtml;
    if (id === 'modal-root') return modalHtml;
    if (id === 'toast-root') return toastHtml;
    return { innerHTML: '', classList: { toggle() {} },querySelectorAll(){return []},querySelector(){return null},hidden:false,textContent:'' };
  },
  addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
  querySelector() { return null; },
  querySelectorAll() { return []; },
  createElement() { return { click() {}, set href(v) {}, set download(v) {} }; }
};
const localStorage = {
  getItem(key) { return storage[key] || null; },
  setItem(key, value) { storage[key] = value; },
  removeItem(key) { delete storage[key]; }
};
const context = {
  document,
  window: { addEventListener() {} },
  location: { hash: '#/', pathname: '/index.html', search: '' },
  history: { replaceState() {} },
  localStorage,
  console,
  setTimeout,
  clearTimeout,
  structuredClone,
  Date,
  Math,
  URLSearchParams,
  URL: { createObjectURL() { return 'blob:demo'; }, revokeObjectURL() {} },
  Blob: class Blob {},
  FormData: class FormData {},
  navigator: {}
};
vm.createContext(context);
const source = ['icons.js','premium.js','app.js'].map(f=>fs.readFileSync(path.join(__dirname,'../assets/js',f),'utf8')).join('\n') +
  '\n;globalThis.__gplusTest={renderApp,allStores,openModal,state};';
vm.runInContext(source, context, { timeout: 10000 });

const routes = [
  '/', '/explorar', '/lojas', '/profissionais', '/campanhas', '/beneficios', '/campanhas', '/business', '/eventos', '/connect',
  '/sobre', '/termos', '/privacidade', '/divulgue-sua-marca', '/entrar', '/cadastro', '/validar-cupom',
  '/cliente', '/cliente/projetos', '/cliente/projetos/novo', '/cliente/projetos/PRJ-0248',
  '/cliente/solicitacoes', '/cliente/mensagens', '/cliente/favoritos', '/cliente/beneficios',
  '/cliente/perfil', '/cliente/privacidade', '/profissional', '/profissional/oportunidades',
  '/profissional/propostas', '/profissional/portfolio', '/profissional/pontuacao', '/profissional/jogo',
  '/profissional/ranking', '/profissional/beneficios', '/profissional/cupom', '/profissional/eventos',
  '/profissional/comunidade', '/profissional/pesquisas', '/profissional/selo', '/profissional/mensagens',
  '/profissional/perfil', '/lojista', '/lojista/lojas', '/lojista/vitrine', '/lojista/catalogo',
  '/lojista/leads', '/lojista/campanhas', '/lojista/cupons', '/lojista/pontuacao', '/lojista/equipe',
  '/lojista/gamificacao', '/lojista/indicadores', '/parceiro', '/parceiro/beneficios', '/parceiro/resgates',
  '/parceiro/relatorios', '/parceiro/perfil', '/colaborador', '/colaborador/beneficios', '/colaborador/voucher', '/colaborador/perfil', '/admin', '/admin/usuarios', '/admin/privacidade', '/admin/empresas',
  '/admin/profissionais', '/admin/banners', '/admin/conteudo', '/admin/campanhas', '/admin/cupons',
  '/admin/pontuacao', '/admin/jogo', '/admin/eventos', '/admin/pesquisas', '/admin/parceiros',
  '/admin/crm', '/admin/relatorios', '/admin/migracao', '/admin/governanca', '/admin/roadmap', '/admin/monetizacao', '/admin/colaboradores',
  '/admin/auditoria', '/admin/configuracoes', '/evolucao/ia-visual', '/evolucao/impacto',
  '/evolucao/revista', '/evolucao/partner', '/evolucao/automacoes', '/evolucao/bi',
  '/evolucao/cashback-chat', '/evolucao/app'
];
routes.push('/catalogo','/produto/ST-001','/selecao','/carrinho','/checkout','/comparar','/contatos','/ajuda','/dicas','/dicas/acabamentos','/orcamento','/cliente/orcamentos','/profissional/crm','/admin/leads','/admin/suporte');
for(const s of context.__gplusTest.allStores()){for(const tab of ['', '/produtos','/cupons','/dicas','/sobre'])routes.push('/lojas/'+s.id+tab);}
for(const id of ['marina-cavalcante','lucas-ferreira','ana-beatriz','pedro-martins','camila-rocha','rafael-almeida']){for(const tab of ['','/produtos','/portfolio','/cupons','/dicas','/sobre'])routes.push('/profissionais/'+id+tab);}
const modalTypes = [
  'new-campaign', 'new-product', 'new-lead', 'new-proposal', 'new-benefit', 'new-store-coupon',
  'new-banner', 'new-event', 'new-survey', 'new-mission', 'new-partner', 'invite-member',
  'add-company', 'submit-invoice', 'point-correction', 'submit-story', 'crm-send',
  'review-point-request', 'validate-code', 'new-content', 'add-portfolio', 'store-contact', 'new-employee-benefit', 'user-permissions', 'review-professional', 'partner-detail', 'content-review', 'employee-benefit-detail'
];
const errors = [];
for (const route of routes) {
  try {
    context.location.hash = `#${route}`;
    context.__gplusTest.renderApp();
    if (!appHtml.innerHTML || appHtml.innerHTML.length < 100) errors.push(`${route}: página vazia`);
    if (appHtml.innerHTML.includes('undefined')) errors.push(`${route}: texto undefined`);
  } catch (error) {
    errors.push(`${route}: ${error.message}`);
  }
}
context.__gplusTest.state.editProductId = 'SKU-101';
context.__gplusTest.state.editUserId = 'USR-001';
context.__gplusTest.state.reviewProfessionalId = 'P-01';
context.__gplusTest.state.editPartnerId = 'PAR-01';
context.__gplusTest.state.editContentId = 'CNT-001';
context.__gplusTest.state.editEmployeeBenefitId = 'EMP-01';
modalTypes.push('edit-product');
for (const modal of modalTypes) {
  try {
    context.__gplusTest.openModal(modal);
    if (!modalHtml.innerHTML.includes('modal-card')) errors.push(`${modal}: modal vazio`);
  } catch (error) {
    errors.push(`${modal}: ${error.message}`);
  }
}
if (context.__gplusTest.allStores().length !== 24) errors.push('A base inicial não contém 24 lojas.');

console.log(`Rotas testadas: ${routes.length}`);
console.log(`Modais testados: ${modalTypes.length}`);
console.log(`Lojas na base: ${context.__gplusTest.allStores().length}`);
if (errors.length) {
  console.error('FALHAS:');
  errors.forEach(error => console.error(`- ${error}`));
  process.exit(1);
}
console.log('Resultado: OK — todas as rotas e modais renderizaram.');
