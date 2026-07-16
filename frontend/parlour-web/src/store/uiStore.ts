import { create } from "zustand";

interface UiStore {
  sidebarOpen: boolean;
  setSidebarOpen: (v: boolean) => void;
  quickPriceOpen: boolean;
  setQuickPriceOpen: (v: boolean) => void;
  quickBookingOpen: boolean;
  setQuickBookingOpen: (v: boolean) => void;
}

export const useUiStore = create<UiStore>((set) => ({
  sidebarOpen: false,
  setSidebarOpen: (v) => set({ sidebarOpen: v }),
  quickPriceOpen: false,
  setQuickPriceOpen: (v) => set({ quickPriceOpen: v }),
  quickBookingOpen: false,
  setQuickBookingOpen: (v) => set({ quickBookingOpen: v }),
}));
