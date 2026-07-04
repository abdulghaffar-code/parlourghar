import { ShieldCheck, CalendarClock, Banknote } from "lucide-react";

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
    <section className="bg-brand-purple-600 py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
          {BADGES.map((badge) => (
            <div key={badge.title} className="flex flex-col items-center text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white/20">
                <badge.icon className="h-7 w-7 text-white" />
              </div>
              <h3 className="mb-2 text-lg font-bold text-white">{badge.title}</h3>
              <p className="text-sm leading-relaxed text-white/75">{badge.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
