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
  /** Present on server-pushed notifications (e.g. admin broadcasts) — makes the card clickable. */
  url?: string;
  read: boolean;
  createdAt: number;
}

interface NotificationStore {
  items: AppNotification[];
  unread: number;
  add: (n: {
    // Set only when hydrating a server row, so its own id/read/createdAt are
    // preserved instead of generating fresh ones — otherwise the same
    // notification would duplicate every time the page re-syncs from the API.
    id?: string;
    title: string;
    description?: string;
    category?: NotificationCategory;
    kind?: NotificationKind;
    url?: string;
    read?: boolean;
    createdAt?: number;
  }) => void;
  /** Merges server rows in, skipping any id already present locally. */
  hydrate: (items: AppNotification[]) => void;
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
      add: ({ id, title, description, category = "booking", kind = "info", url, read = false, createdAt }) =>
        set((s) => {
          if (id && s.items.some((i) => i.id === id)) return s; // already have it
          const next: AppNotification = {
            id: id ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`,
            title,
            description,
            category,
            kind,
            url,
            read,
            createdAt: createdAt ?? Date.now(),
          };
          return {
            items: [next, ...s.items].sort((a, b) => b.createdAt - a.createdAt).slice(0, 30),
            unread: read ? s.unread : s.unread + 1,
          };
        }),
      hydrate: (serverItems) =>
        set((s) => {
          const existingIds = new Set(s.items.map((i) => i.id));
          const fresh = serverItems.filter((i) => !existingIds.has(i.id));
          if (fresh.length === 0) return s;
          const items = [...s.items, ...fresh].sort((a, b) => b.createdAt - a.createdAt).slice(0, 30);
          return { items, unread: items.filter((i) => !i.read).length };
        }),
      markAllRead: () =>
        set((s) => ({ items: s.items.map((i) => ({ ...i, read: true })), unread: 0 })),
      clear: () => set({ items: [], unread: 0 }),
    }),
    { name: "parlourghar-notifications", skipHydration: true }
  )
);
