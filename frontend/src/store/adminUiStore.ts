import { create } from "zustand";

interface AdminUiState {
  broadcastDraft: {
    targetAudience: string;
    urgencyLevel: string;
    geoFocus: string;
    messageBody: string;
  };
  updateBroadcastDraft: (partial: Partial<AdminUiState["broadcastDraft"]>) => void;
  resetBroadcastDraft: () => void;
}

const defaultDraft = {
  targetAudience: "ALL",
  urgencyLevel: "NORMAL",
  geoFocus: "",
  messageBody: "",
};

export const useAdminUiStore = create<AdminUiState>((set) => ({
  broadcastDraft: defaultDraft,
  updateBroadcastDraft: (partial) =>
    set((s) => ({ broadcastDraft: { ...s.broadcastDraft, ...partial } })),
  resetBroadcastDraft: () => set({ broadcastDraft: defaultDraft }),
}));
