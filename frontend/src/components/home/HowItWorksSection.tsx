"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { Search, CalendarCheck, Sparkles, ArrowRight } from "lucide-react";
import { StaggerReveal } from "@/components/effects/TextReveal";
import { TiltCard3D } from "@/components/effects/TiltCard3D";

const STEPS = [
  {
    icon: Search,
    title: "Find Your Parlour",
    description:
      "Browse top-rated beauty salons and spas near you. Filter by service, location, or rating to find your perfect match.",
    color: "from-[#B8536B] to-[#E8A5AE]",
  },
  {
    icon: CalendarCheck,
    title: "Book Instantly",
    description:
      "Select your service, pick a real-time available slot, and confirm your booking in seconds. No calls needed.",
    color: "from-[#E8A5AE] to-[#F6D6DB]",
  },
  {
    icon: Sparkles,
    title: "Get Glam & Enjoy",
    description:
      "Visit the salon, get pampered by expert professionals, and pay after your service. No upfront charges.",
    color: "from-[#B8536B] to-[#E8A5AE]",
  },
];

export function HowItWorksSection() {
  const router = useRouter();

  return (
    <section className="relative py-24 bg-[#FBF4F1]">
      {/* Background decorative elements */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-40 left-0 h-72 w-72 rounded-full bg-[#F6D6DB]/40 blur-[120px]" />
        <div className="absolute bottom-40 right-0 h-72 w-72 rounded-full bg-[#B8536B]/5 blur-[120px]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <StaggerReveal className="text-center mb-16">
          <motion.span
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="inline-block rounded-full bg-[#B8536B]/10 px-4 py-1.5 text-xs font-semibold text-[#B8536B] mb-3"
          >
            Simple Process
          </motion.span>
          <h2 className="text-3xl font-extrabold text-[#2B1E20] tracking-tight sm:text-5xl">
            How It Works
          </h2>
          <p className="mt-3 text-[#2B1E20]/60 text-lg max-w-2xl mx-auto">
            Getting your beauty appointment is as easy as 1-2-3.
            No phone calls, no waiting.
          </p>
        </StaggerReveal>

        {/* Steps */}
        <div className="relative grid grid-cols-1 gap-8 md:grid-cols-3">
          {/* Connecting line */}
          <div className="pointer-events-none absolute top-1/2 left-[10%] right-[10%] h-0.5 hidden md:block">
            <div className="h-full w-full bg-gradient-to-r from-[#B8536B]/20 via-[#E8A5AE]/30 to-[#B8536B]/20" />
          </div>

          {STEPS.map((step, i) => (
            <StaggerReveal key={step.title} index={i}>
              <TiltCard3D
                maxTilt={5}
                scale={1.02}
                glare={false}
                onClick={
                  i === 0
                    ? () => router.push("/map")
                    : undefined
                }
              >
                <div className="group relative rounded-2xl bg-white p-8 shadow-sm border border-[#F6D6DB]/20 transition-all duration-500 hover:shadow-xl hover:shadow-[#B8536B]/10 hover:border-[#B8536B]/20">
                  {/* Step number */}
                  <div className="absolute -top-3 -left-3 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#B8536B] to-[#E8A5AE] text-xs font-bold text-white shadow-md">
                    {i + 1}
                  </div>

                  {/* Icon */}
                  <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#B8536B]/10 to-[#F6D6DB]/20 group-hover:scale-110 transition-transform duration-300">
                    {step.icon && <step.icon className="h-7 w-7 text-[#B8536B]" />}
                  </div>

                  <h3 className="text-xl font-bold text-[#2B1E20] mb-3">
                    {step.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#2B1E20]/60">
                    {step.description}
                  </p>

                  <div className={`mt-6 h-1 w-12 rounded-full bg-gradient-to-r ${step.color} opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />
                </div>
              </TiltCard3D>
            </StaggerReveal>
          ))}
        </div>

        {/* Bottom CTA */}
        <StaggerReveal className="text-center mt-14" index={3}>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => router.push("/find-parlour")}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] px-8 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#B8536B]/20 hover:from-[#A05A65] hover:to-[#B8536B] transition-all"
          >
            Browse All Salons
            <ArrowRight className="h-4 w-4" />
          </motion.button>
        </StaggerReveal>
      </div>
    </section>
  );
}
