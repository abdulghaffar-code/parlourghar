"use client";

import { useRef, useEffect, useState } from "react";
import { motion, useInView } from "framer-motion";
import { StaggerReveal } from "@/components/effects/TextReveal";

const STATS = [
  { value: 500, suffix: "+", label: "Verified Salons" },
  { value: 50, suffix: "K+", label: "Happy Clients" },
  { value: 100, suffix: "%", label: "Secure Bookings" },
  { value: 4.8, suffix: "", label: "Average Rating" },
];

function AnimatedCounter({ value, suffix }: { value: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isInView) return;

    let start = 0;
    const duration = 2000;
    const steps = 60;
    const increment = value / steps;
    let current = 0;

    const timer = setInterval(() => {
      current += increment;
      if (current >= value) {
        setCount(value);
        clearInterval(timer);
      } else {
        setCount(Math.floor(current));
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [isInView, value]);

  return (
    <span ref={ref} className="count-animate">
      {count}
      {suffix}
    </span>
  );
}

export function StatsSection() {
  return (
    <section className="relative py-12 overflow-hidden sm:py-14">
      {/* Background decoration */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-1/2 left-1/4 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#B8536B]/5 blur-[100px]" />
        <div className="absolute top-1/2 right-1/4 h-80 w-80 translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F6D6DB]/30 blur-[100px]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        <StaggerReveal className="text-center mb-14">
          <motion.span
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="inline-block rounded-full bg-[#B8536B]/10 px-4 py-1.5 text-xs font-semibold text-[#B8536B] mb-3"
          >
            Our Numbers Speak
          </motion.span>
          <h2 className="text-3xl font-extrabold text-[#2B1E20] tracking-tight sm:text-5xl">
            Karachi Trusts Us
          </h2>
          <p className="mt-3 text-[#2B1E20]/60 text-lg max-w-2xl mx-auto">
            We&apos;ve built the largest beauty marketplace in Pakistan through
            quality, transparency, and trust.
          </p>
        </StaggerReveal>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {STATS.map((stat, i) => (
            <StaggerReveal key={stat.label} index={i}>
              <motion.div
                whileHover={{ y: -5 }}
                className="group text-center p-6 rounded-2xl bg-white/50 backdrop-blur-sm border border-[#F6D6DB]/30 transition-all duration-300 hover:bg-white hover:shadow-lg hover:shadow-[#B8536B]/10"
              >
                <div className="text-4xl font-extrabold text-[#B8536B] md:text-5xl">
                  <AnimatedCounter value={stat.value} suffix={stat.suffix} />
                </div>
                <p className="mt-1.5 text-sm font-medium text-[#2B1E20]/60">
                  {stat.label}
                </p>
              </motion.div>
            </StaggerReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
