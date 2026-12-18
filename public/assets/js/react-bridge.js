/* Ponte temporária: as telas React consultam os mesmos dados do protótipo legado.
   As ações continuam sendo executadas pelo motor existente até a migração dos fluxos. */
(() => {
  const notify = () => window.dispatchEvent(new Event('gplus:legacy-change'));
  /* Rotas cujas telas já são React: o motor legado não as desenha mais. */
  const migrated = [/^\/validar-cupom$/, /^\/orcamento$/, /^\/cliente(\/|$)/, /^\/profissional(\/|$)/, /^\/(lojista|parceiro|colaborador|admin)(\/|$)/, /^\/evolucao\//];
  const isMigrated = () => migrated.some((pattern) => pattern.test(route()));
  const legacyRender = renderApp;
  const clearApp = () => { const app = document.getElementById('app'); if (app) app.innerHTML = ''; };
  window.renderApp = () => {
    if (!isMigrated()) { legacyRender(); return; }
    clearApp();
    notify();
  };
  if (isMigrated()) clearApp();

  const engine = {
    get state() { return state; },
    professionals,
    roleInfo,
    currentStoreName: () => currentStore().name,
    storeName: (id) => storeById(id).name,
    productName: (id) => pgProduct(id)?.name || id,
    get stores() { return allStores(); },
    images: IMG,
    baseStores: stores,
    get defaultGovernance() { return initialState.governance; },
    validity: (value) => validityBadge(value),
    icon: (name, className) => icon(name, className),
    toast,
    addAudit,
    addNotification,
    validateBenefitCode: (code, partner) => { const result = validateBenefitCode(code, partner); notify(); return result; },
    commit: () => { save(); notify(); },
    reset: () => { localStorage.removeItem(STORE_KEY); location.reload(); },
    sendSurvey: (answers) => {
      const survey = state.surveys[0];
      if (survey) { survey.responses++; survey.score = 8.7; }
      state.surveyResponses = state.surveyResponses || [];
      state.surveyResponses.unshift({ ...answers, id: `ANS-${Date.now()}`, date: new Date().toLocaleDateString('pt-BR') });
      addNotification('Pesquisa recebida', 'Obrigado por compartilhar sua percepção do G+.');
    },
  };

  window.gplusLegacyBridge = {
    engine,
    snapshot: () => ({
      stores: allStores(),
      professionals,
      products: pgItems(),
      favorites: state.favorites,
      quoteSelection: state.quoteSelection || [],
      compareItems: state.compareItems || [],
      benefits: state.benefits,
      campaigns: state.campaigns,
      banners: state.banners,
      events: state.events,
      coupons: state.coupons,
      portfolioProjects: state.portfolioProjects,
      productGallery: state.productGallery || {},
      heroSlide: state.heroSlide || 0,
    }),
  };
  document.addEventListener('click', notify);
  document.addEventListener('change', notify);
  document.addEventListener('submit', notify);
  window.addEventListener('hashchange', notify);
})();
