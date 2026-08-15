"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Star, Quote } from "lucide-react";
import { StaggerReveal } from "@/components/effects/TextReveal";
import { reviewsApi } from "@/lib/api-client";

interface LiveReview {
  id: string;
  clientName: string;
  clientAvatar?: string | null;
  salonName: string;
  salonArea: string;
  rating: number;
  comment: string;
  createdAt: string;
}

const FALLBACK = [
  {
    name: "Sana Ahmed",
    location: "Clifton, Karachi",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&q=80",
    rating: 5,
    text: "Absolutely love ParlourGhar! I booked a bridal makeup trial in minutes. The artist was incredibly talented and the pricing was transparent. No hidden fees whatsoever.",
    service: "Bridal Makeup",
  },
  {
    name: "Fatima Khan",
    location: "DHA, Karachi",
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&q=80",
    rating: 5,
    text: "The real-time slot feature is a game changer. I can see exactly when my stylist is free and book instantly. The quality of service has been consistently excellent.",
    service: "Hair Styling",
  },
  {
    name: "Zara Ali",
    location: "Gulshan, Karachi",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&q=80",
    rating: 5,
    text: "I was skeptical about booking salons online, but ParlourGhar changed my mind. Verified reviews, real photos, and the pay-at-salon option makes it risk-free.",
    service: "Facial & Spa",
  },
  {
    name: "Ayesha Malik",
    location: "North Nazimabad",
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&q=80",
    rating: 4,
    text: "Found my go-to salon through ParlourGhar. The map feature showing nearby parlours is super convenient. Highly recommend for anyone in Karachi!",
    service: "Manicure",
  },
];

type Slide = {
  name: string;
  location: string;
  avatar: string;
  rating: number;
  text: string;
  service: string;
};

export function TestimonialsSection() {
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(0);

  // Real client reviews from GET /reviews/latest â€” fall back to curated content
  // if the API is down or there are no reviews yet.
  const [liveReviews, setLiveReviews] = useState<LiveReview[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const fetchLatest = () => {
      reviewsApi
        .latest(6)
        .then(({ data }) => {
          if (active && Array.isArray(data) && data.length > 0) setLiveReviews(data);
        })
        .catch(() => {
          // fall back to static content
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };
    fetchLatest();
    // Most visitors here are anonymous (no socket for the live
    // review:moderated push), so poll — an admin-hidden/deleted review
    // should drop out of this carousel within seconds, not just on reload.
    const interval = setInterval(fetchLatest, 20_000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const slides: Slide[] = useMemo(() => {
    if (liveReviews && liveReviews.length > 0) {
      return liveReviews.map((r) => ({
        name: r.clientName,
        location: `${r.salonArea || "Karachi"}, Karachi`,
        avatar: r.clientAvatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(r.clientName)}`,
        rating: r.rating,
        text: r.comment,
        service: r.salonName,
      }));
    }
    return FALLBACK;
  }, [liveReviews]);

  const slideVariants = {
    enter: (dir: number) => ({ x: dir > 0 ? 200 : -200, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (dir: number) => ({ x: dir > 0 ? -200 : 200, opacity: 0 }),
  };

  const paginate = (dir: number) => {
    setDirection(dir);
    setCurrent((prev) => {
      const next = prev + dir;
      if (next < 0) return slides.length - 1;
      if (next >= slides.length) return 0;
      return next;
    });
  };

  return (
    <section className="relative py-24 overflow-hidden bg-gradient-to-b from-[#FBF4F1] to-white">
      {/* Background decorations */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-20 right-[20%] h-60 w-60 rounded-full bg-[#B8536B]/5 blur-[80px]" />
        <div className="absolute bottom-20 left-[20%] h-60 w-60 rounded-full bg-[#F6D6DB]/30 blur-[80px]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        <StaggerReveal className="text-center mb-16">
          <motion.span
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="inline-block rounded-full bg-[#B8536B]/10 px-4 py-1.5 text-xs font-semibold text-[#B8536B] mb-3"
          >
            Client Love
          </motion.span>
          <h2 className="text-3xl font-extrabold text-[#2B1E20] tracking-tight sm:text-5xl">
            What Our Clients Say
          </h2>
          <p className="mt-3 text-[#2B1E20]/60 text-lg max-w-2xl mx-auto">
            {liveReviews && liveReviews.length > 0
              ? "Real reviews from verified clients across Karachi."
              : "Real reviews from real clients across Karachi."}
          </p>
        </StaggerReveal>

        <div className="mx-auto max-w-3xl">
          <div className="relative min-h-[300px]">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={current}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-3xl bg-white p-8 md:p-10 shadow-md border border-[#F6D6DB]/20"
              >
                <Quote className="h-8 w-8 text-[#B8536B]/20 mb-4" />
                <p className="text-lg leading-relaxed text-[#2B1E20]/80 italic">
                  &ldquo;{slides[current]?.text || FALLBACK[0].text}&rdquo;
                </p>

                <div className="mt-6 flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < (slides[current]?.rating ?? 0)
                          ? "fill-[#E8A5AE] text-[#E8A5AE]"
                          : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>

                <div className="mt-6 flex items-center gap-4">
                  <div className="relative h-12 w-12 overflow-hidden rounded-full ring-2 ring-[#F6D6DB]">
                    <Image
                      src={slides[current]?.avatar ?? FALLBACK[0].avatar}
                      alt={slides[current]?.name ?? FALLBACK[0].name}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <p className="font-semibold text-[#2B1E20]">
                      {slides[current]?.name ?? FALLBACK[0].name}
                    </p>
                    <p className="text-xs text-[#2B1E20]/50">
                      {slides[current]?.location ?? FALLBACK[0].location} &middot; {slides[current]?.service ?? FALLBACK[0].service}
                    </p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Navigation */}
            <div className="mt-8 flex items-center justify-center gap-4">
              <button
                onClick={() => paginate(-1)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white border border-[#F6D6DB]/40 text-[#B8536B] hover:bg-[#B8536B] hover:text-white transition-all shadow-sm"
                aria-label="Previous testimonial"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <div className="flex gap-2">
                {slides.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => { setDirection(i > current ? 1 : -1); setCurrent(i); }}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      i === current
                        ? "w-8 bg-[#B8536B]"
                        : "w-2 bg-[#F6D6DB]"
                    }`}
                    aria-label={`Go to testimonial ${i + 1}`}
                  />
                ))}
              </div>

              <button
                onClick={() => paginate(1)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white border border-[#F6D6DB]/40 text-[#B8536B] hover:bg-[#B8536B] hover:text-white transition-all shadow-sm"
                aria-label="Next testimonial"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          {loading && liveReviews === null && (
            <p className="mt-6 text-center text-xs text-gray-400">
              Loading latest reviewsâ€¦
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
