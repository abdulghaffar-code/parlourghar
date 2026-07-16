import { create } from "zustand";

interface UiStore {
  mobileNavOpen: boolean;
  toggleMobileNav: () => void;
}

export const useUiStore = create<UiStore>((set) => ({
  mobileNavOpen: false,
  toggleMobileNav: () => set((s) => ({ mobileNavOpen: !s.mobileNavOpen })),
}));
