"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, ArrowRight, Bell } from "lucide-react";
import { StaggerReveal } from "@/components/effects/TextReveal";
import { MagneticButton } from "@/components/effects/MagneticButton";

export function NewsletterSection() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      setSubscribed(true);
      setEmail("");
    }
  };

  return (
    <section className="relative py-24 overflow-hidden">
      {/* Background with rose gold gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#B8536B] via-[#A05A65] to-[#8A4751]" />

      {/* Animated decorative blobs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          animate={{
            x: [0, 30, -20, 0],
            y: [0, -30, 20, 0],
          }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-20 -right-20 h-80 w-80 rounded-full bg-white/5 blur-[60px]"
        />
        <motion.div
          animate={{
            x: [0, -20, 30, 0],
            y: [0, 20, -30, 0],
          }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -bottom-20 -left-20 h-80 w-80 rounded-full bg-white/5 blur-[60px]"
        />
        <div className="absolute top-1/2 left-1/3 h-60 w-60 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.04] blur-[80px]" />
      </div>

      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 relative z-10">
        <StaggerReveal className="text-center">
          <motion.span
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold text-white/90 backdrop-blur-sm mb-4"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Stay in the Loop
          </motion.span>

          <h2 className="text-3xl font-extrabold text-white tracking-tight sm:text-5xl">
            Never Miss a Beauty Deal
          </h2>
          <p className="mt-4 text-lg text-white/75 max-w-xl mx-auto">
            Subscribe to get exclusive offers, new salon openings, and beauty
            tips delivered straight to your inbox.
          </p>

          {subscribed ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mt-8 inline-flex items-center gap-3 rounded-2xl bg-white/10 backdrop-blur-sm px-6 py-4 border border-white/20"
            >
              <Bell className="h-5 w-5 text-white/80" />
              <span className="text-white/90 font-medium">
                You&apos;re subscribed! Welcome to the ParlourGhar family ðŸŽ‰
              </span>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="mx-auto mt-8 max-w-md">
              <div className="flex items-center gap-2 rounded-2xl bg-white/10 backdrop-blur-sm p-1.5 border border-white/20">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="flex-1 bg-transparent px-4 py-2.5 text-sm text-white placeholder-white/50 outline-none"
                />
                <MagneticButton as="div" strength={0.2}>
                  <button
                    type="submit"
                    className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-[#B8536B] hover:bg-white/90 transition-all"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </MagneticButton>
              </div>
              <p className="mt-3 text-xs text-white/50">
                No spam, ever. Unsubscribe anytime. We respect your privacy.
              </p>
            </form>
          )}
        </StaggerReveal>
      </div>
    </section>
  );
}
