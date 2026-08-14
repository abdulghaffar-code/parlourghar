import { create } from "zustand";
import { persist } from "zustand/middleware";

export type NotificationCategory = "booking" | "reminder" | "offer" | "system";
export type NotificationKind = "success" | "pending" | "reminder" | "offer" | "info";

export interface AppNotification {
  id: string;
  title: string;
  description?: string;
  category: NotificationCategory;
  kind: NotificationKind;
  read: boolean;
  createdAt: number;
}

interface NotificationStore {
  items: AppNotification[];
  unread: number;
  add: (n: {
    title: string;
    description?: string;
    category?: NotificationCategory;
    kind?: NotificationKind;
  }) => void;
  markAllRead: () => void;
  clear: () => void;
}

// Persisted so notifications survive a page refresh instead of vanishing —
// they're still wiped on login/logout via resetUserScopedState() (see
// lib/session.ts) so one account never sees another's notifications on a
// shared browser. skipHydration + the deferred rehydrate() call in
// app/providers.tsx avoid an SSR/client hydration mismatch (server has no
// localStorage), matching the other persisted stores in this app.
export const useNotificationStore = create<NotificationStore>()(
  persist(
    (set) => ({
      items: [],
      unread: 0,
      add: ({ title, description, category = "booking", kind = "info" }) =>
        set((s) => ({
          items: [
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
              title,
              description,
              category,
              kind,
              read: false,
              createdAt: Date.now(),
            },
            ...s.items,
          ].slice(0, 30),
          unread: s.unread + 1,
        })),
      markAllRead: () =>
        set((s) => ({ items: s.items.map((i) => ({ ...i, read: true })), unread: 0 })),
      clear: () => set({ items: [], unread: 0 }),
    }),
    { name: "parlourghar-notifications", skipHydration: true }
  )
);
