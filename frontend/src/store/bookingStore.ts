import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem, Service, Salon } from "@/types";

interface BookingStore {
  salon: Salon | null;
  items: CartItem[];
  setSalon: (salon: Salon) => void;
  addService: (service: Service) => void;
  removeService: (serviceId: string) => void;
  hasService: (serviceId: string) => boolean;
  clear: () => void;
  subtotal: () => number;
  total: () => number;
}

export const useBookingStore = create<BookingStore>()(
  persist(
    (set, get) => ({
      salon: null,
      items: [],

      setSalon: (salon) => set({ salon, items: [] }),

      addService: (service) => {
        const exists = get().items.some((i) => i.service.id === service.id);
        if (!exists) {
          set((s) => ({ items: [...s.items, { service, quantity: 1 }] }));
        }
      },

      removeService: (serviceId) =>
        set((s) => ({
          items: s.items.filter((i) => i.service.id !== serviceId),
        })),

      hasService: (serviceId) =>
        get().items.some((i) => i.service.id === serviceId),

      clear: () => set({ salon: null, items: [] }),

      subtotal: () =>
        get().items.reduce((acc, i) => acc + i.service.price, 0),

      // No separate platform/service fee — what's shown here (and in the
      // booking wizard) must match exactly what the booking is actually
      // saved with, or the total on /appointments silently jumps afterward.
      total: () => get().subtotal(),
    }),
    { name: "parlourghar-booking-cart", skipHydration: true }
  )
);
