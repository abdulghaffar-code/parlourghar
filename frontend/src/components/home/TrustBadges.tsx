import { ShieldCheck, CalendarClock, Banknote, Sparkles } from "lucide-react";
import { StaggerReveal } from "@/components/effects/TextReveal";

const BADGES = [
  {
    icon: ShieldCheck,
    title: "Verified Local Standards",
    description:
      "Every salon on our platform undergoes a strict 20-point quality and hygiene verification.",
  },
  {
    icon: CalendarClock,
    title: "Real-Time Slot Engine",
    description:
      "See live availability and book your preferred stylist instantly without any phone calls.",
  },
  {
    icon: Banknote,
    title: "No Advance Upfront Cost",
    description:
      "Book for free and pay at the salon after your service. Transparent pricing with no hidden fees.",
  },
];

export function TrustBadges() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#B76E79] via-[#A05A65] to-[#8A4751] py-16">
      {/* Animated background orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-20 -right-20 h-72 w-72 rounded-full bg-white/10 blur-[80px] animate-pulse-soft" />
        <div className="absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-[#F4E1D2]/15 blur-[80px] animate-pulse-soft" style={{ animationDelay: "1.5s" }} />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <StaggerReveal className="text-center mb-12">
          <h2 className="text-3xl font-extrabold text-white tracking-tight sm:text-4xl">
            Why ParlourGhar?
          </h2>
          <p className="mt-2 text-white/70">Built for trust, designed for beauty.</p>
        </StaggerReveal>

        <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
          {BADGES.map((badge, i) => (
            <StaggerReveal key={badge.title} index={i}>
              <div className="group flex flex-col items-center text-center p-8 rounded-2xl transition-all duration-500 hover:bg-white/5">
                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-white/15 group-hover:bg-white/25 transition-all duration-300 group-hover:scale-110 group-hover:shadow-lg">
                  <badge.icon className="h-8 w-8 text-white" />
                </div>
                <h3 className="mb-3 text-lg font-bold text-white flex items-center gap-2">
                  {badge.title}
                  <Sparkles className="h-4 w-4 text-[#F4E1D2] opacity-0 group-hover:opacity-100 transition-opacity" />
                </h3>
                <p className="text-sm leading-relaxed text-white/75">{badge.description}</p>
              </div>
            </StaggerReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
