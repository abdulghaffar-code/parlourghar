"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SalonCard } from "@/components/salon/SalonCard";
import type { Salon } from "@/types";

interface SalonCarouselProps {
  salons: Salon[];
  isLoading?: boolean;
  isError?: boolean;
}

function SlideCard({ salon, index }: { salon: Salon; index: number }) {
  return (
    <motion.div
      data-slide={index === 0 ? "" : undefined}
      className="min-w-[320px] w-[340px] md:min-w-[360px] md:w-[380px] shrink-0 px-2 select-none"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.5,
        delay: index * 0.06,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      <SalonCard salon={salon} variant="grid" />
    </motion.div>
  );
}

export function SalonCarousel({ salons, isLoading, isError }: SalonCarouselProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [slideWidth, setSlideWidth] = useState(380);
  const [isHovered, setIsHovered] = useState(false);
  const autoPlayRef = useRef<NodeJS.Timeout | null>(null);

  const slidesPerPage = 1;
  const maxIndex = Math.max(0, salons.length - slidesPerPage);

  const goTo = useCallback(
    (index: number) => {
      const target = Math.max(0, Math.min(index, maxIndex));
      setCurrentIndex(target);
      if (containerRef.current) {
        containerRef.current.scrollTo({
          left: target * slideWidth,
          behavior: "smooth",
        });
      }
    },
    [maxIndex, slideWidth]
  );

  const goNext = useCallback(() => goTo(currentIndex + 1), [goTo, currentIndex]);
  const goPrev = useCallback(() => goTo(currentIndex - 1), [goTo, currentIndex]);

  // Auto-play
  useEffect(() => {
    if (isHovered || isLoading || isError) return;
    autoPlayRef.current = setInterval(() => {
      setCurrentIndex((prev) => {
        const next = prev + 1;
        if (next > maxIndex) return 0;
        return next;
      });
    }, 3500);
    return () => {
      if (autoPlayRef.current) clearInterval(autoPlayRef.current);
    };
  }, [isHovered, isLoading, isError, maxIndex]);

  // Sync scroll position when currentIndex changes via auto-play
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTo({
        left: currentIndex * slideWidth,
        behavior: "smooth",
      });
    }
  }, [currentIndex, slideWidth]);

  const handleScroll = useCallback(() => {
    if (containerRef.current) {
      const idx = Math.round(containerRef.current.scrollLeft / slideWidth);
      setCurrentIndex(Math.max(0, Math.min(idx, maxIndex)));
    }
  }, [maxIndex, slideWidth]);

  // Measure actual slide width and re-sync on resize
  useEffect(() => {
    const measure = () => {
      const container = containerRef.current;
      if (container) {
        const firstSlide = container.querySelector("[data-slide]");
        if (firstSlide) {
          const cardWidth = firstSlide.getBoundingClientRect().width;
          const gap = 16; // px-2 on each side = 16px total
          setSlideWidth(cardWidth + gap);
        }
      }
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  return (
    <div
      className="relative"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Main carousel track */}
      <div className="overflow-hidden rounded-2xl">
        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="flex overflow-x-auto scroll-smooth py-4 px-1 -mx-2"
          style={{
            scrollbarWidth: "none",
            msOverflowStyle: "none",
            WebkitOverflowScrolling: "touch",
          }}
        >
          {/* Hide scrollbar — scrollbar already styled in globals.css */}
          {salons.map((salon, i) => (
            <SlideCard key={salon.id} salon={salon} index={i} />
          ))}
        </div>
      </div>

      {/* Gradient fades on edges */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#FAF7F2] to-transparent z-10" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#FAF7F2] to-transparent z-10" />

      {/* Navigation arrows */}
      <AnimatePresence>
        {currentIndex > 0 && (
          <motion.button
            key="prev-btn"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
            onClick={goPrev}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 shadow-lg backdrop-blur-sm border border-[#F4E1D2]/40 text-[#2C2C2C] hover:bg-white hover:shadow-[#B76E79]/20 hover:border-[#B76E79]/30 transition-all"
            aria-label="Previous salons"
          >
            <ChevronLeft className="h-5 w-5" />
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {currentIndex < maxIndex && (
          <motion.button
            key="next-btn"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            transition={{ duration: 0.2 }}
            onClick={goNext}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 shadow-lg backdrop-blur-sm border border-[#F4E1D2]/40 text-[#2C2C2C] hover:bg-white hover:shadow-[#B76E79]/20 hover:border-[#B76E79]/30 transition-all"
            aria-label="Next salons"
          >
            <ChevronRight className="h-5 w-5" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Dot indicators */}
      {salons.length > 1 && (
        <div className="mt-6 flex items-center justify-center gap-2">
          {salons.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              className={`rounded-full transition-all duration-300 ${
                i === currentIndex
                  ? "h-2.5 w-8 bg-gradient-to-r from-[#B76E79] to-[#E88292] shadow-sm shadow-[#B76E79]/25"
                  : "h-2.5 w-2.5 bg-[#F4E1D2]/60 hover:bg-[#B76E79]/40"
              }`}
              aria-label={`Go to slide ${i + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Loading skeleton ─────────────────────────────────────────────────────────

function CarouselSkeleton() {
  return (
    <div className="flex gap-4 overflow-hidden py-4">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="min-w-[340px] md:min-w-[380px] shrink-0 rounded-2xl bg-white border border-[#F4E1D2]/20 overflow-hidden"
        >
          <div className="h-44 w-full bg-gradient-to-r from-[#F4E1D2]/30 via-[#FAF7F2] to-[#F4E1D2]/30 animate-pulse" />
          <div className="p-4 space-y-3">
            <div className="h-5 w-3/4 rounded-full bg-[#F4E1D2]/40 animate-pulse" />
            <div className="h-3 w-1/2 rounded-full bg-[#F4E1D2]/30 animate-pulse" />
            <div className="h-3 w-2/3 rounded-full bg-[#F4E1D2]/30 animate-pulse" />
            <div className="h-9 w-full rounded-lg bg-[#F4E1D2]/40 animate-pulse mt-4" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Error fallback ───────────────────────────────────────────────────────────

function CarouselError() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="rounded-full bg-red-50 p-4 mb-4">
        <span className="text-2xl">😔</span>
      </div>
      <p className="text-lg font-semibold text-[#2C2C2C]">Couldn&apos;t load salons</p>
      <p className="mt-1 text-sm text-[#2C2C2C]/50">Please try again later.</p>
    </div>
  );
}

// ─── Exported composite ───────────────────────────────────────────────────────

export function SalonCarouselSection({ salons, isLoading, isError }: SalonCarouselProps) {
  if (isLoading) return <CarouselSkeleton />;
  if (isError) return <CarouselError />;
  if (!salons || salons.length === 0) return null;

  return <SalonCarousel salons={salons} />;
}
