import { create } from "zustand";

interface RouteLoadingStore {
  loading: boolean;
  start: () => void;
  stop: () => void;
}

/** Drives the GlamLoader overlay shown during page-to-page navigation. */
export const useRouteLoadingStore = create<RouteLoadingStore>((set) => ({
  loading: false,
  start: () => set({ loading: true }),
  stop: () => set({ loading: false }),
}));
