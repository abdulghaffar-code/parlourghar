import { create } from "zustand";

interface UiStore {
  registrationModalOpen: boolean;
  openRegistrationModal: () => void;
  closeRegistrationModal: () => void;
  mobileNavOpen: boolean;
  toggleMobileNav: () => void;
}

export const useUiStore = create<UiStore>((set) => ({
  registrationModalOpen: false,
  openRegistrationModal: () => set({ registrationModalOpen: true }),
  closeRegistrationModal: () => set({ registrationModalOpen: false }),
  mobileNavOpen: false,
  toggleMobileNav: () => set((s) => ({ mobileNavOpen: !s.mobileNavOpen })),
}));
