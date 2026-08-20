"use client";
import { useRouter } from "next/navigation";
import { Search, MapPin, Star, ShieldCheck, Building2, User } from "lucide-react";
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
        className="rounded-2xl bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] px-8 py-4 text-base font-semibold text-white shadow-lg shadow-[#B8536B]/25 hover:shadow-[#B8536B]/40 transition-all"
      >
        Go to Dashboard
      </motion.button>
    );
  }

  return null;
}

/** Small glass badge chip that floats gently and reveals with a stagger delay. */
function FloatingChip({
  icon: Icon,
  label,
  sub,
  className,
  delay = 0,
  floatDelay = 0,
}: {
  icon: React.ElementType;
  label: string;
  sub: string;
  className: string;
  delay?: number;
  floatDelay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] }}
      className={`absolute z-20 ${className}`}
    >
      {/* The continuous float used to be a second Framer Motion instance
          animating `y` on this exact element — the one carrying
          `backdrop-blur-md`. backdrop-filter can't be cached as a static
          bitmap like a normal layer; the browser has to re-sample
          whatever is behind it on every frame the element moves, and
          that cost was being driven by Framer Motion's per-frame JS
          orchestration, on top of two more chips and four sparkles doing
          the same thing at once. A plain CSS animation moves this work
          to the compositor thread, independent of React/Framer's main-
          thread work, so it can't fall behind when other things are busy. */}
      <div
        style={{ animationDelay: `${floatDelay}s` }}
        className="animate-hero-chip-float will-change-transform flex items-center gap-2.5 rounded-2xl border border-white bg-white/80 px-4 py-2.5 shadow-[0_10px_40px_-8px_rgba(184,83,107,0.25)] backdrop-blur-md"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#E8A5AE] to-[#B8536B] text-white">
          <Icon className="h-4 w-4" />
        </span>
        <div className="leading-tight">
          <p className="text-sm font-bold text-[#2B1E20]">{label}</p>
          <p className="text-[11px] text-[#2B1E20]/50">{sub}</p>
        </div>
      </div>
    </motion.div>
  );
}

/** Small drifting sparkle particle — purely decorative, ambient motion.
 *  Pure CSS (see `hero-sparkle-float` in tailwind.config.ts) instead of a
 *  4th-8th concurrent Framer Motion loop — same reasoning as FloatingChip. */
function Sparkle({ className, delay = 0, duration = 5 }: { className: string; delay?: number; duration?: number }) {
  return (
    <span
      style={{ animationDelay: `${delay}s`, "--sparkle-duration": `${duration}s` } as React.CSSProperties}
      className={`absolute rounded-full bg-[#E8A5AE] animate-hero-sparkle-float will-change-transform ${className}`}
    />
  );
}

/** Animated visual for the hero's right column: a tilted photo card,
 *  a slow-spinning dashed ring behind it, and floating glass stat chips —
 *  fills what used to be empty space next to the headline. */
function HeroVisual() {
  return (
    <div className="relative mx-auto h-[22rem] w-full max-w-md sm:h-[28rem] lg:h-[34rem]">
      {/* Ambient rose glow — static, never animates. `filter` (blur) creates
          its own stacking context and compositing layer regardless, so
          this doesn't need any explicit layer-promotion hint; it's
          already isolated from the card/chips/sparkles animating near it. */}
      <div className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-br from-[#F6D6DB]/50 via-[#FBF4F1] to-transparent blur-3xl" />

      {/* Slow-spinning dashed ring — plain CSS `rotate`, no blur/shadow on
          it, already cheap; left as-is. */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[85%] w-[85%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-[#E8A5AE]/50 animate-spin-slow" />

      {/* Drifting sparkles */}
      <Sparkle className="left-[8%] top-[15%] h-2 w-2" delay={0.2} duration={4.5} />
      <Sparkle className="right-[12%] top-[30%] h-1.5 w-1.5" delay={1.2} duration={5.5} />
      <Sparkle className="left-[18%] bottom-[18%] h-2.5 w-2.5" delay={0.6} duration={5} />
      <Sparkle className="right-[8%] bottom-[28%] h-1.5 w-1.5" delay={1.8} duration={4} />

      {/* Main tilted photo card — three layers, each owning exactly one
          job, so nothing ever contends for the same `transform`:
            1. this outer div: static positioning only (left/top/translate
               for centering) — never animates, so it needs no
               will-change and holds no persistent compositor layer.
            2. the motion.div: the one-shot entrance (opacity/scale/rotate).
               Framer Motion manages its own will-change while this is
               actively running and lets go once it settles — nothing here
               keeps a layer pinned for the component's whole lifetime.
            3. the innermost div: the infinite float, `translateY` only,
               as a plain CSS `@keyframes` animation instead of a second
               Framer Motion instance. Being pure CSS, it runs on the
               compositor thread and can't be delayed by main-thread work
               from React, the 3 floating chips, or the 4 sparkles — which
               is what was still causing visible stutter after the
               previous fix (which correctly split the transforms onto
               separate elements, but kept *all four* infinite loops —
               card, 3 chips, 4 sparkles — running through Framer Motion's
               JS-driven orchestration simultaneously, on top of the
               chips' `backdrop-blur-md`, one of the most expensive
               things a browser can be asked to redraw every frame). */}
      <div className="absolute left-1/2 top-1/2 h-[70%] w-[72%] -translate-x-1/2 -translate-y-1/2">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, rotate: -3 }}
          animate={{ opacity: 1, scale: 1, rotate: -4 }}
          transition={{ duration: 0.9, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="h-full w-full"
        >
          <div className="animate-hero-card-float will-change-transform h-full w-full">
            <div className="relative h-full w-full overflow-hidden rounded-[2rem] border-4 border-white shadow-[0_30px_70px_-20px_rgba(184,83,107,0.4)]">
              <Image
                src="/stock/hero/makeup-kit-flatlay.jpg"
                alt="Salon treatment in progress"
                fill
                sizes="(max-width: 1024px) 60vw, 30vw"
                className="object-cover"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#2B1E20]/30 via-transparent to-transparent" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Floating glass stat chips */}
      <FloatingChip
        icon={Star}
        label="4.9 Rating"
        sub="2,300+ reviews"
        className="left-0 top-6 sm:left-2 sm:top-8"
        delay={0.6}
        floatDelay={0}
      />
      <FloatingChip
        icon={Building2}
        label="500+ Salons"
        sub="live on Findparlour"
        className="right-0 top-1/2 -translate-y-1/2 sm:-right-4"
        delay={0.8}
        floatDelay={1.2}
      />
      <FloatingChip
        icon={ShieldCheck}
        label="Verified"
        sub="ID-checked partners"
        className="bottom-4 left-2 sm:bottom-8 sm:left-6"
        delay={1}
        floatDelay={0.6}
      />
    </div>
  );
}

export function HeroSearch() {
  const router = useRouter();

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#FBF4F1] via-white to-[#F6D6DB]/30 pb-16 pt-12 min-h-[85vh] flex items-center">

      {/* Background decoration layers */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/70 via-transparent to-[#F6D6DB]/20" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#B8536B]/3 to-transparent" />

      {/* Glowing orbs */}
      <div className="pointer-events-none absolute top-0 left-1/4 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#B8536B]/10 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-0 right-1/4 h-96 w-96 translate-x-1/2 translate-y-1/2 rounded-full bg-[#F6D6DB]/30 blur-[120px]" />
      <div className="pointer-events-none absolute top-1/3 right-0 h-64 w-64 rounded-full bg-[#E8A5AE]/15 blur-[100px]" />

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
              className="inline-flex items-center gap-2 rounded-full border border-[#B8536B]/20 bg-white/70 px-4 py-1.5 text-sm text-[#B8536B] backdrop-blur-sm mb-6"
            >
              <span>Premium Beauty Parlour Marketplace in Karachi</span>
            </motion.div>

            {/* "Parlour" appears explicitly (not just "Salon") because it's
                the actual term people search for locally — the H1 is the
                single highest-weighted piece of on-page text for what
                Google considers this page to be about. */}
            <h1 className="text-5xl font-extrabold leading-tight text-[#2B1E20] tracking-tight sm:text-6xl">
              Find the Best Beauty <br />
              Parlour &amp; Salon in <br />
              <span className="bg-gradient-to-r from-[#B8536B] via-[#E8A5AE] to-[#B8536B] bg-clip-text text-transparent">
                Karachi
              </span>
            </h1>
            <p className="mt-6 max-w-lg text-lg text-[#2B1E20]/60 font-medium leading-relaxed">
              Discover top-rated beauty parlours and salons in your locality.
              Real-time availability, verified reviews, and instant bookings.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <MagneticButton as="div" strength={0.15}>
                <motion.button
                  onClick={() => router.push("/map")}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] px-8 py-4 text-lg font-semibold text-white shadow-lg shadow-[#B8536B]/25 transition-all hover:from-[#B8536B] hover:to-[#E8A5AE] hover:shadow-[#B8536B]/40"
                >
                  <Search className="h-5 w-5" />
                  Find Your Parlour
                </motion.button>
              </MagneticButton>

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => router.push("/find-parlour")}
                className="rounded-2xl border border-[#2B1E20]/20 px-8 py-4 text-base font-semibold text-[#2B1E20]/70 hover:bg-[#B8536B]/5 hover:text-[#B8536B] hover:border-[#B8536B]/30 transition-all"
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
              className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-[#2B1E20]/50 sm:gap-x-8"
            >
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-[#F6D6DB] to-[#E8A5AE] text-[#2B1E20]/60"
                    >
                      <User className="h-3.5 w-3.5" />
                    </div>
                  ))}
                </div>
                <span>500+ salons</span>
              </div>

              <div className="hidden h-4 w-px bg-[#2B1E20]/10 sm:block" />

              <span className="flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-transparent text-[#B8536B]" />
                4.8 avg rating
              </span>

              <div className="hidden h-4 w-px bg-[#2B1E20]/10 sm:block" />

              <div className="flex flex-row items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#B8536B]" />
                <p>12 areas covered</p>
              </div>
            </motion.div>
          </motion.div>

          {/* Right column — previously empty; now an animated hero visual */}
          <HeroVisual />

        </div>
      </div>
    </section>
  );
}
