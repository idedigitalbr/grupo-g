import { create } from 'zustand';

/** Abre e fecha a janela "Trocar de perfil" da administração (pode ser aberta do painel ou do menu do site). */
export const useImpersonateDialog = create<{ open: boolean; show: () => void; hide: () => void }>()((set) => ({
  open: false,
  show: () => set({ open: true }),
  hide: () => set({ open: false }),
}));
