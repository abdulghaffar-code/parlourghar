import { create } from "zustand";

interface AdminUiState {
  selectedDisputeId: string | null;
  broadcastDraft: {
    targetAudience: string;
    urgencyLevel: string;
    geoFocus: string;
    messageBody: string;
  };
  setSelectedDispute: (id: string | null) => void;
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
  selectedDisputeId: null,
  broadcastDraft: defaultDraft,
  setSelectedDispute: (id) => set({ selectedDisputeId: id }),
  updateBroadcastDraft: (partial) =>
    set((s) => ({ broadcastDraft: { ...s.broadcastDraft, ...partial } })),
  resetBroadcastDraft: () => set({ broadcastDraft: defaultDraft }),
}));
