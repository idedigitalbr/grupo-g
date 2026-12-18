import '@testing-library/jest-dom/vitest';

// APIs de navegador que o jsdom não tem (usadas pelo Radix e pela troca de página).
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
window.scrollTo = () => {};
