"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Check } from "lucide-react";
import { cn, formatPrice } from "@/lib/utils";
import { useBookingStore } from "@/store/bookingStore";
import { LoginPromptModal } from "@/components/shared/LoginPromptModal";
import { useGuestGuard } from "@/hooks/useGuestGuard";
import type { Service } from "@/types";

interface ServiceTabsProps {
  services: Service[];
}

export function ServiceTabs({ services }: ServiceTabsProps) {
  const categories = Array.from(new Set(services.map((s) => s.category)));
  const [activeCategory, setActiveCategory] = useState(categories[0] ?? "");
  const { addService, removeService, hasService } = useBookingStore();
  const pathname = usePathname();
  const { requireAuth, showLoginModal, closeLoginModal } = useGuestGuard();

  const filtered = services.filter((s) => s.category === activeCategory);

  return (
    <div>
      {/* Category tabs */}
      <div className="flex gap-6 overflow-x-auto border-b border-gray-200">
        {categories.map((cat) => {
          const active = activeCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={cn(
                "shrink-0 border-b-2 pb-3 text-sm font-medium transition-colors",
                active
                  ? "border-brand-purple-600 text-brand-purple-700"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              )}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Service cards */}
      <div className="mt-5 space-y-4">
        {filtered.map((service) => {
          const selected = hasService(service.id);
          const available = service.isAvailable !== false;

          return (
            <div
              key={service.id}
              className={cn(
                "flex items-start justify-between gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5",
                !available && "opacity-60"
              )}
            >
              <div className="min-w-0 flex-1">
                <h3
                  className={cn(
                    "font-semibold",
                    available ? "text-gray-900" : "text-gray-500"
                  )}
                >
                  {service.name}
                </h3>
                {service.description && (
                  <p className="mt-1 text-sm text-gray-500">{service.description}</p>
                )}
                {available ? (
                  <p className="mt-2 text-xs font-semibold text-brand-purple-600">
                    {service.durationMins} mins
                  </p>
                ) : (
                  <p className="mt-2 text-xs font-semibold text-red-500">
                    Fully Booked Today
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-col items-end gap-2">
                <p
                  className={cn(
                    "text-sm font-bold",
                    available ? "text-brand-purple-700" : "text-gray-400"
                  )}
                >
                  {formatPrice(service.price)}
                </p>

                {available ? (
                  <button
                    onClick={() =>
                      selected
                        ? removeService(service.id)
                        : requireAuth(() => addService(service))
                    }
                    aria-pressed={selected}
                    className={cn(
                      "inline-flex min-w-[76px] items-center justify-center gap-1 rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors",
                      selected
                        ? "border-brand-purple-600 bg-brand-purple-600 text-white hover:bg-brand-purple-700"
                        : "border-brand-purple-400 text-brand-purple-700 hover:bg-brand-purple-50"
                    )}
                  >
                    {selected ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Added
                      </>
                    ) : (
                      "Add"
                    )}
                  </button>
                ) : (
                  <button
                    disabled
                    className="min-w-[76px] cursor-not-allowed rounded-full border border-gray-300 px-4 py-1.5 text-sm font-semibold text-gray-400"
                  >
                    N/A
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <p className="py-10 text-center text-sm text-gray-400">
            No services in this category yet.
          </p>
        )}
      </div>

      {/* Login prompt for unauthenticated users */}
      <LoginPromptModal
        open={showLoginModal}
        onClose={closeLoginModal}
        redirectTo={pathname}
      />
    </div>
  );
}
