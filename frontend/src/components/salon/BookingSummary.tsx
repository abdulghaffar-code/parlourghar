"use client";
import { useRouter, usePathname } from "next/navigation";
import { ShoppingBag, X } from "lucide-react";
import { useBookingStore } from "@/store/bookingStore";
import { LoginPromptModal } from "@/components/shared/LoginPromptModal";
import { useGuestGuard } from "@/hooks/useGuestGuard";
import { formatPrice } from "@/lib/utils";

const SERVICE_FEE = 150;

export function BookingSummary() {
  const router = useRouter();
  const pathname = usePathname();
  const { items, removeService, subtotal, total } = useBookingStore();
  const { requireAuth, showLoginModal, closeLoginModal } = useGuestGuard();

  function handleProceed() {
    requireAuth(() => router.push("/appointments"));
  }

  return (
    <div className="sticky top-24 rounded-2xl border bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-bold text-gray-900">Booking Summary</h3>
        <span className="rounded-full bg-brand-purple-100 px-2 py-0.5 text-xs font-semibold text-brand-purple-700">
          {items.length} {items.length === 1 ? "Item" : "Items"}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <ShoppingBag className="mb-2 h-8 w-8 text-gray-300" />
          <p className="text-sm text-muted-foreground">No services selected yet.</p>
        </div>
      ) : (
        <ul className="mb-4 space-y-2">
          {items.map(({ service }) => (
            <li
              key={service.id}
              className="flex items-center justify-between gap-2 rounded-lg bg-gray-50 px-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-gray-800">{service.name}</p>
                <p className="text-xs text-brand-magenta-500">
                  {formatPrice(service.price)}
                </p>
              </div>
              <button
                onClick={() => removeService(service.id)}
                className="shrink-0 rounded-full p-0.5 text-gray-400 hover:bg-gray-200 hover:text-gray-700"
                aria-label="Remove"
              >
                <X className="h-3 w-3" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-1.5 border-t pt-3 text-sm">
        <div className="flex justify-between text-gray-600">
          <span>Subtotal</span>
          <span>{formatPrice(subtotal())}</span>
        </div>
        <div className="flex justify-between text-gray-600">
          <span>Service Fee</span>
          <span>{formatPrice(items.length > 0 ? SERVICE_FEE : 0)}</span>
        </div>
        <div className="flex justify-between border-t pt-2 font-bold text-gray-900">
          <span>Total</span>
          <span className="text-brand-magenta-500">{formatPrice(total())}</span>
        </div>
      </div>

      <button
        onClick={handleProceed}
        className="mt-4 w-full rounded-xl bg-brand-magenta-500 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-magenta-600"
      >
        Proceed to Slot Booking
      </button>

      {/* Login prompt for unauthenticated users */}
      <LoginPromptModal
        open={showLoginModal}
        onClose={closeLoginModal}
        redirectTo={pathname}
      />
    </div>
  );
}
