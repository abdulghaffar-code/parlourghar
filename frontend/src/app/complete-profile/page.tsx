"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Phone, MessageCircle, ArrowRight } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useHydration } from "@/hooks/useHydration";
import { useToastStore } from "@/store/toastStore";
import { authApi, bookingsApi } from "@/lib/api-client";
import { getPendingBooking, clearPendingBooking } from "@/lib/pending-booking";

/**
 * Google sign-in never collects a phone number, but a salon has no way to
 * confirm/contact a client without one — BookingWizard sends anyone trying
 * to submit a booking without one here first (see its handleSubmit), with
 * `redirect_to` pointing back at the salon page they were booking from.
 */
function CompleteProfileContent() {
  const router = useRouter();
  const qc = useQueryClient();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect_to") || "/";
  const hydrated = useHydration();
  const { user, isAuthenticated, updateUser } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);

  const [phone, setPhone] = useState("");

  // Not signed in — nothing to complete. Send them to log in first.
  useEffect(() => {
    if (hydrated && !isAuthenticated) {
      router.replace(`/login?redirect_to=${encodeURIComponent(`/complete-profile?redirect_to=${encodeURIComponent(redirectTo)}`)}`);
    }
  }, [hydrated, isAuthenticated, redirectTo, router]);

  // Already has a phone on file (e.g. came back here by mistake) — nothing to do.
  useEffect(() => {
    if (hydrated && user?.phone) {
      router.replace(redirectTo);
    }
  }, [hydrated, user?.phone, redirectTo, router]);

  const save = useMutation({
    mutationFn: () => authApi.updateProfile({ phone }).then((r) => r.data),
    onSuccess: async (data) => {
      updateUser({ phone: data.phone });

      // BookingWizard stashes the finished booking here when it redirects a
      // Google sign-in in to add a number — submit it now, straight from
      // this page, instead of just bouncing back to the salon page and
      // making the client redo all 3 steps of the wizard.
      const pending = getPendingBooking();
      if (pending && pending.bookings.length > 0) {
        try {
          for (const payload of pending.bookings) {
            await bookingsApi.create(payload as unknown as Record<string, unknown>);
          }
          clearPendingBooking();
          qc.invalidateQueries({ queryKey: ["bookings", "my"] });
          pushToast({
            variant: "success",
            title: "Booking request sent!",
            description: `Your booking has been submitted to ${pending.salonName}.`,
          });
          router.push("/appointments");
          return;
        } catch (err: any) {
          clearPendingBooking();
          pushToast({
            variant: "error",
            title: "Number saved, but booking failed",
            description: err?.response?.data?.message ?? "Please try booking again.",
          });
          router.push(redirectTo);
          return;
        }
      }

      pushToast({ variant: "success", title: "Number added", description: "You're all set." });
      router.push(redirectTo);
    },
    onError: (err: any) => {
      pushToast({
        variant: "error",
        title: "Couldn't save your number",
        description: err?.response?.data?.message ?? "Please check the number and try again.",
      });
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!phone.trim()) return;
    save.mutate();
  }

  if (!hydrated || !isAuthenticated || user?.phone) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-purple-500 border-t-transparent" />
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="px-8 py-10">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FBF1F3]">
            <Phone className="h-5 w-5 text-[#B8536B]" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-gray-900">One last thing</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Add your WhatsApp number so the salon can reach you about your booking — you signed
            in with Google, which doesn&apos;t share a phone number with us.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                WhatsApp Number
              </label>
              <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-[#B8536B] focus-within:ring-2 focus-within:ring-[#B8536B]/10">
                <Phone className="h-4 w-4 shrink-0 text-gray-400" />
                <input
                  type="tel"
                  required
                  autoFocus
                  name="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+923xxxxxxxxx"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
              </div>
              <p className="mt-1.5 flex items-center gap-1 text-[11px] text-gray-400">
                <MessageCircle className="h-3 w-3" />
                Only used for booking updates from the salon — never shared or sold.
              </p>
            </div>

            <button
              type="submit"
              disabled={save.isPending || !phone.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] py-3 text-sm font-semibold text-white shadow-md shadow-[#B8536B]/20 transition-all hover:from-[#A05A65] hover:to-[#B8536B] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {save.isPending ? "Saving…" : "Continue"}
              {!save.isPending && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}

export default function CompleteProfilePage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-purple-500 border-t-transparent" />
        </main>
      }
    >
      <CompleteProfileContent />
    </Suspense>
  );
}
