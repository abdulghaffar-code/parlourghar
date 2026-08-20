"use client";

import { motion } from "framer-motion";
import { Smartphone, Apple, Download, User } from "lucide-react";
import { StaggerReveal } from "@/components/effects/TextReveal";

export function MobileAppSection() {
  return (
    <section className="relative py-24 overflow-hidden bg-[#FBF4F1]">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-1/2 right-0 h-80 w-80 translate-x-1/3 -translate-y-1/2 rounded-full bg-[#F6D6DB]/30 blur-[100px]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          {/* Left - Content */}
          <StaggerReveal direction="left">
            <motion.span
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#B8536B]/10 px-4 py-1.5 text-xs font-semibold text-[#B8536B] mb-3"
            >
              <Smartphone className="h-3.5 w-3.5" />
              Mobile App
            </motion.span>

            <h2 className="text-3xl font-extrabold text-[#2B1E20] tracking-tight sm:text-5xl">
              Coming Soon on{" "}
              <span className="text-gradient-rose">iOS & Android</span>
            </h2>

            <p className="mt-4 text-lg text-[#2B1E20]/60 leading-relaxed">
              Take Findparlour on the go! Our mobile app will let you book
              appointments, track your favorites, and get exclusive push
              notifications for deals, all from your phone.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex items-center gap-3 rounded-2xl bg-[#2B1E20] px-6 py-3.5 text-white transition-all hover:bg-[#2B1E20]/90 shadow-lg"
              >
                <Apple className="h-6 w-6" />
                <div className="text-left">
                  <p className="text-[10px] text-white/60">Download on</p>
                  <p className="text-sm font-semibold -mt-0.5">App Store</p>
                </div>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex items-center gap-3 rounded-2xl bg-[#2B1E20] px-6 py-3.5 text-white transition-all hover:bg-[#2B1E20]/90 shadow-lg"
              >
                <Download className="h-6 w-6" />
                <div className="text-left">
                  <p className="text-[10px] text-white/60">Get it on</p>
                  <p className="text-sm font-semibold -mt-0.5">Google Play</p>
                </div>
              </motion.button>
            </div>

            <div className="mt-8 flex items-center gap-6 text-sm text-[#2B1E20]/50">
              <div className="flex -space-x-2">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-[#F6D6DB] to-[#E8A5AE] text-[#2B1E20]/60"
                  >
                    <User className="h-4 w-4" />
                  </div>
                ))}
              </div>
              <span>Join 50K+ early access waitlist</span>
            </div>
          </StaggerReveal>

          {/* Right - Phone Mockup */}
          <StaggerReveal direction="right" className="flex justify-center lg:justify-end">
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="relative"
            >
              {/* Phone frame */}
              <div className="relative h-[500px] w-[250px] rounded-[3rem] bg-[#2B1E20] p-3 shadow-2xl shadow-[#2B1E20]/20">
                {/* Screen — a live, non-interactive preview of the real site
                    (rendered at a real mobile viewport width, then scaled
                    down to fit) rather than a fake wireframe mockup. Points
                    at /find-parlour, not "/" — this section itself lives on
                    the home page, so embedding "/" here would nest this
                    same iframe inside itself indefinitely. */}
                <div className="relative h-full w-full overflow-hidden rounded-[2.5rem] bg-white">
                  <iframe
                    src="/find-parlour"
                    title="Findparlour running on mobile"
                    tabIndex={-1}
                    loading="lazy"
                    scrolling="no"
                    className="pointer-events-none absolute left-0 top-0 origin-top-left border-0"
                    style={{ width: 390, height: 822, transform: "scale(0.5795)" }}
                  />
                  {/* Transparent overlay, sized to the whole screen — this is
                      what actually stops the preview from being touched.
                      `pointer-events-none` on the iframe itself is unreliable
                      for touch-scroll on mobile browsers: a swipe over the
                      phone mockup could still scroll the REAL live page
                      loaded inside it, which read as "the site is playing/
                      scrolling on its own" inside what's meant to be a
                      static decorative preview. A plain (non-inert) div on
                      top absorbs every touch/click before it ever reaches
                      the iframe's own document. */}
                  <div className="absolute inset-0 z-10" />
                  {/* Notch, overlaid on top of the live preview */}
                  <div className="pointer-events-none absolute left-1/2 top-2.5 z-20 h-5 w-20 -translate-x-1/2 rounded-full bg-[#2B1E20]" />
                </div>
              </div>

              {/* Floating badge */}
              <motion.div
                initial={{ opacity: 0, scale: 0 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                className="absolute -bottom-4 -right-6 rounded-2xl bg-white px-4 py-2 shadow-lg border border-[#F6D6DB]/30"
              >
                <p className="text-xs font-bold text-[#B8536B]">Coming Soon</p>
              </motion.div>
            </motion.div>
          </StaggerReveal>
        </div>
      </div>
    </section>
  );
}
