"use client";

import { motion } from "framer-motion";
import { Smartphone, Apple, Download } from "lucide-react";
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
              Take ParlourGhar on the go! Our mobile app will let you book
              appointments, track your favorites, and get exclusive push
              notifications for deals — all from your phone.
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
                    className="h-8 w-8 rounded-full border-2 border-white bg-gradient-to-br from-[#F6D6DB] to-[#E8A5AE]"
                  />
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
                {/* Screen */}
                <div className="h-full w-full overflow-hidden rounded-[2.5rem] bg-gradient-to-b from-[#B8536B] via-[#A05A65] to-[#2B1E20] p-4">
                  {/* Notch */}
                  <div className="mx-auto mb-4 h-5 w-20 rounded-full bg-[#2B1E20]" />

                  {/* App content preview */}
                  <div className="space-y-3">
                    <div className="h-6 w-3/4 rounded-lg bg-white/20" />
                    <div className="h-4 w-1/2 rounded-lg bg-white/10" />

                    {/* Card mockups */}
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="flex items-center gap-3 rounded-xl bg-white/10 p-3"
                      >
                        <div className="h-10 w-10 rounded-lg bg-white/15" />
                        <div className="flex-1 space-y-1.5">
                          <div className="h-3 w-3/4 rounded bg-white/15" />
                          <div className="h-2 w-1/2 rounded bg-white/10" />
                        </div>
                      </div>
                    ))}

                    {/* Bottom tab bar */}
                    <div className="flex justify-around pt-3">
                      {[1, 2, 3, 4].map((i) => (
                        <div
                          key={i}
                          className="h-1.5 w-1.5 rounded-full bg-white/20"
                        />
                      ))}
                    </div>
                  </div>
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
