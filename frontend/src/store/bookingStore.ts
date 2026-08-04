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
  serviceFee: () => number;
  total: () => number;
}

const SERVICE_FEE = 150;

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

      serviceFee: () => (get().items.length > 0 ? SERVICE_FEE : 0),

      total: () => get().subtotal() + get().serviceFee(),
    }),
    { name: "parlourghar-booking-cart", skipHydration: true }
  )
);
