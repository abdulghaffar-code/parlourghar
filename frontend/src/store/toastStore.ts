import { create } from "zustand";

export type ToastVariant = "default" | "success" | "info" | "warning" | "error";

export interface Toast {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
  /** When set, clicking the toast (outside the dismiss button) navigates here. */
  href?: string;
  /** Salon contact number to show + a WhatsApp click-to-chat icon (e.g. on a "booking confirmed" toast). */
  phone?: string;
  whatsapp?: string;
}

interface ToastStore {
  toasts: Toast[];
  push: (toast: Omit<Toast, "id"> & { id?: string; duration?: number }) => void;
  dismiss: (id: string) => void;
}

export const useToastStore = create<ToastStore>((set, get) => ({
  toasts: [],
  push: ({ id, duration = 5000, variant = "default", ...rest }) => {
    const toastId = id ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    set((s) => ({ toasts: [...s.toasts, { id: toastId, variant, ...rest }] }));
    if (duration > 0 && typeof window !== "undefined") {
      window.setTimeout(() => get().dismiss(toastId), duration);
    }
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

/** Convenience helper usable anywhere (not just inside React components). */
export const toast = (args: Parameters<ToastStore["push"]>[0]) =>
  useToastStore.getState().push(args);
