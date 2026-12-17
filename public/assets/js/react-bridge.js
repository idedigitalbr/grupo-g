/* Ponte temporária: as telas React consultam os mesmos dados do protótipo legado.
   As ações continuam sendo executadas pelo motor existente até a migração dos fluxos. */
(() => {
  const notify = () => window.dispatchEvent(new Event('gplus:legacy-change'));
  window.gplusLegacyBridge = {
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
