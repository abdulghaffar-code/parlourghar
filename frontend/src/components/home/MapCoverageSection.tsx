"use client";

import { motion } from "framer-motion";
import { MapPin, CheckCircle } from "lucide-react";
import { StaggerReveal } from "@/components/effects/TextReveal";

const AREAS = [
  "Clifton", "Defence (DHA)", "Gulshan-e-Iqbal",
  "North Nazimabad", "PECHS", "Gulistan-e-Jauhar",
  "Bahadurabad", "Saddar", "Malir",
  "Korangi", "Shah Faisal", "Tariq Road",
];

export function MapCoverageSection() {
  return (
    <section className="relative py-24 overflow-hidden bg-white">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-0 left-1/3 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F4E1D2]/40 blur-[120px]" />
        <div className="absolute bottom-0 right-1/3 h-96 w-96 translate-x-1/2 translate-y-1/2 rounded-full bg-[#B76E79]/5 blur-[120px]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 items-center gap-16 lg:grid-cols-2">
          {/* Left - Map visual */}
          <StaggerReveal direction="left">
            <div className="relative">
              {/* Stylized map area */}
              <div className="aspect-square max-w-md mx-auto rounded-[2rem] bg-gradient-to-br from-[#F4E1D2]/30 to-[#B76E79]/10 p-6 border border-[#F4E1D2]/30">
                <div className="relative h-full w-full rounded-xl overflow-hidden">
                  {/* Abstract map */}
                  <div className="absolute inset-0 bg-gradient-to-tl from-[#B76E79]/10 to-transparent" />
                  
                  {/* Map dots - representing areas */}
                  {[
                    { top: "15%", left: "30%" },
                    { top: "25%", left: "55%" },
                    { top: "35%", left: "20%" },
                    { top: "45%", left: "60%" },
                    { top: "55%", left: "35%" },
                    { top: "65%", left: "50%" },
                    { top: "75%", left: "25%" },
                    { top: "85%", left: "45%" },
                    { top: "40%", left: "45%" },
                    { top: "20%", left: "70%" },
                    { top: "70%", left: "65%" },
                    { top: "50%", left: "75%" },
                  ].map((pos, i) => (
                    <motion.div
                      key={i}
                      initial={{ scale: 0, opacity: 0 }}
                      whileInView={{ scale: 1, opacity: 1 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.08 }}
                      className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#B76E79] shadow-lg shadow-[#B76E79]/30"
                      style={{ top: pos.top, left: pos.left }}
                    >
                      <div className="absolute inset-0 animate-ping rounded-full bg-[#B76E79]/40" />
                    </motion.div>
                  ))}

                  {/* Connecting lines */}
                  <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 400">
                    <motion.path
                      initial={{ pathLength: 0 }}
                      whileInView={{ pathLength: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 2, ease: "easeInOut" }}
                      d="M80 60 L220 100 L140 180 L240 260 L160 340"
                      stroke="rgba(183, 110, 121, 0.15)"
                      strokeWidth="2"
                      fill="none"
                    />
                    <motion.path
                      initial={{ pathLength: 0 }}
                      whileInView={{ pathLength: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 2.5, delay: 0.5, ease: "easeInOut" }}
                      d="M220 100 L280 80 L320 180 L200 260 L300 320"
                      stroke="rgba(244, 225, 210, 0.3)"
                      strokeWidth="2"
                      fill="none"
                    />
                  </svg>

                  {/* Center pin */}
                  <motion.div
                    initial={{ y: -10, opacity: 0 }}
                    whileInView={{ y: 0, opacity: 1 }}
                    viewport={{ once: true }}
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                  >
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#B76E79] to-[#E88292] text-white shadow-xl shadow-[#B76E79]/30">
                      <MapPin className="h-6 w-6" />
                    </div>
                    <div className="mt-2 whitespace-nowrap rounded-full bg-white px-3 py-1 text-xs font-bold text-[#B76E79] shadow-sm">
                      Karachi Coverage
                    </div>
                  </motion.div>
                </div>
              </div>
            </div>
          </StaggerReveal>

          {/* Right - Content */}
          <StaggerReveal direction="right">
            <motion.span
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="inline-block rounded-full bg-[#B76E79]/10 px-4 py-1.5 text-xs font-semibold text-[#B76E79] mb-3"
            >
              City-Wide Coverage
            </motion.span>
            <h2 className="text-3xl font-extrabold text-[#2C2C2C] tracking-tight sm:text-5xl">
              Serving All of <br />
              <span className="text-gradient-rose">Karachi</span>
            </h2>
            <p className="mt-4 text-lg text-[#2C2C2C]/60 leading-relaxed">
              From Clifton to Gulshan, we connect you with the best beauty
              professionals in your neighborhood. Our coverage spans across
              all major areas of Karachi.
            </p>

            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {AREAS.map((area, i) => (
                <motion.div
                  key={area}
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.05 }}
                  className="flex items-center gap-2 rounded-xl bg-[#FAF7F2] px-3 py-2 border border-[#F4E1D2]/20"
                >
                  <CheckCircle className="h-3.5 w-3.5 shrink-0 text-[#B76E79]" />
                  <span className="text-xs font-medium text-[#2C2C2C]/70">{area}</span>
                </motion.div>
              ))}
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="mt-8 inline-flex items-center gap-2 rounded-full border-2 border-[#B76E79] px-6 py-3 text-sm font-semibold text-[#B76E79] hover:bg-[#B76E79] hover:text-white transition-all"
            >
              <MapPin className="h-4 w-4" />
              Find Parlours Near Me
            </motion.button>
          </StaggerReveal>
        </div>
      </div>
    </section>
  );
}
