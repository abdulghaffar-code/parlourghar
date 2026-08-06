"use client";
import { useRouter } from "next/navigation";
import { Search, Sparkles, MapPin } from "lucide-react";
import Image from "next/image";
import { motion } from "framer-motion";
import dynamic from "next/dynamic";
import { useAuthStore } from "@/store/authStore";
import { useHydration } from "@/hooks/useHydration";

const MagneticButton = dynamic(() => import("@/components/effects/MagneticButton").then((m) => m.MagneticButton), { ssr: false });

/** Approval-aware button for parlour owners on the home page. */
function ParlourDashboardButton() {
  const router = useRouter();
  const hydrated = useHydration();
  const { user, isAuthenticated } = useAuthStore();

  // Only show for salon owners
  if (!hydrated || !isAuthenticated || user?.role !== "SALON_OWNER") return null;

  const status = user?.onboardingStatus;

  if (status === "PENDING_REVIEW") {
    return (
      <div className="rounded-2xl border border-amber-300/50 bg-amber-50/80 px-6 py-3 text-sm font-semibold text-amber-700 cursor-not-allowed select-none flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
        Application Under Review
      </div>
    );
  }

  if (status === "APPROVED") {
    return (
      <motion.button
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        onClick={() => {
          // Session rides on httpOnly cookies; the store tells us if we're in.
          router.push(hydrated && isAuthenticated ? "/parlour/dashboard" : "/login");
        }}
        className="rounded-2xl bg-gradient-to-r from-[#7E57C2] to-[#AB47BC] px-8 py-4 text-base font-semibold text-white shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 transition-all"
      >
        Go to Dashboard
      </motion.button>
    );
  }

  return null;
}

export function HeroSearch() {
  const router = useRouter();

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#FAF7F2] via-white to-[#F4E1D2]/30 pb-16 pt-12 min-h-[85vh] flex items-center">

      {/* Background decoration layers */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/70 via-transparent to-[#F4E1D2]/20" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#B76E79]/3 to-transparent" />

      {/* Glowing orbs */}
      <div className="pointer-events-none absolute top-0 left-1/4 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#B76E79]/10 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-0 right-1/4 h-96 w-96 translate-x-1/2 translate-y-1/2 rounded-full bg-[#F4E1D2]/30 blur-[120px]" />
      <div className="pointer-events-none absolute top-1/3 right-0 h-64 w-64 rounded-full bg-[#E88292]/15 blur-[100px]" />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          >
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="inline-flex items-center gap-2 rounded-full border border-[#B76E79]/20 bg-white/70 px-4 py-1.5 text-sm text-[#B76E79] backdrop-blur-sm mb-6"
            >
              <Sparkles className="h-4 w-4 text-[#B76E79]" />
              <span>Premium Beauty Marketplace in Karachi</span>
            </motion.div>

            <h1 className="text-5xl font-extrabold leading-tight text-[#2C2C2C] tracking-tight sm:text-6xl">
              Premium Beauty &amp; <br />
              Salon Bookings in <br />
              <span className="bg-gradient-to-r from-[#B76E79] via-[#E88292] to-[#B76E79] bg-clip-text text-transparent">
                Karachi
              </span>
            </h1>
            <p className="mt-6 max-w-lg text-lg text-[#2C2C2C]/60 font-medium leading-relaxed">
              Discover top-rated beauty artists and spas in your locality.
              Real-time availability, verified reviews, and instant bookings.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <MagneticButton as="div" strength={0.15}>
                <motion.button
                  onClick={() => router.push("/map")}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#B76E79] to-[#E88292] px-8 py-4 text-lg font-semibold text-white shadow-lg shadow-[#B76E79]/25 transition-all hover:from-[#B76E79] hover:to-[#E88292] hover:shadow-[#B76E79]/40"
                >
                  <Search className="h-5 w-5" />
                  Find Your Parlour
                </motion.button>
              </MagneticButton>

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => router.push("/find-parlour")}
                className="rounded-2xl border border-[#2C2C2C]/20 px-8 py-4 text-base font-semibold text-[#2C2C2C]/70 hover:bg-[#B76E79]/5 hover:text-[#B76E79] hover:border-[#B76E79]/30 transition-all"
              >
                Browse All Salons
              </motion.button>

              <ParlourDashboardButton />
            </div>

            {/* Trust indicators — wraps on narrow screens instead of
                overflowing; the "|" dividers only fit a guaranteed
                single-row layout, so they're sm+ only. */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5, duration: 0.8 }}
              className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-[#2C2C2C]/50 sm:gap-x-8"
            >
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-7 w-7 rounded-full border-2 border-white bg-gradient-to-br from-[#F4E1D2] to-[#E88292]"
                    />
                  ))}
                </div>
                <span>500+ salons</span>
              </div>

              <div className="hidden h-4 w-px bg-[#2C2C2C]/10 sm:block" />

              <span>⭐ 4.8 avg rating</span>

              <div className="hidden h-4 w-px bg-[#2C2C2C]/10 sm:block" />

              <div className="flex flex-row items-center gap-1">

                <MapPin className="h-3.5 w-3.5 text-[#B76E79]" />
                <p>12 areas covered</p>

              </div>
            </motion.div>
          </motion.div>

        </div>
      </div>
    </section>
  );
}
