import '@testing-library/jest-dom/vitest';

// APIs de navegador que o jsdom não tem (usadas pelo Radix e pela troca de página).
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
window.scrollTo = () => {};

// O Select do Radix usa captura de ponteiro e rolagem de item, que o jsdom não implementa.
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.setPointerCapture ??= () => {};
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.scrollIntoView ??= () => {};
