"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Frown } from "lucide-react";
import { SalonCard } from "@/components/salon/SalonCard";
import type { Salon } from "@/types";

export interface SalonCarouselHandle {
  prev: () => void;
  next: () => void;
}

interface SalonCarouselProps {
  salons: Salon[];
  isLoading?: boolean;
  isError?: boolean;
  /** Fires whenever the at-start/at-end state changes, so a parent-rendered
   *  header can disable its prev/next buttons appropriately. */
  onStateChange?: (state: { canPrev: boolean; canNext: boolean }) => void;
}

/** Fractional cards-per-view so the next card always peeks in at the edge —
 *  1.15 on mobile, 2.1 on tablet, 3.15 on desktop — rather than a clean
 *  integer count that would hide the "there's more to scroll" affordance. */
function useVisibleCards() {
  const [visible, setVisible] = useState(3.15);
  useEffect(() => {
    const queries: [MediaQueryList, number][] = [
      [window.matchMedia("(min-width: 1024px)"), 3.15],
      [window.matchMedia("(min-width: 640px)"), 2.1],
    ];
    function update() {
      const match = queries.find(([mq]) => mq.matches);
      setVisible(match ? match[1] : 1.15);
    }
    update();
    queries.forEach(([mq]) => mq.addEventListener("change", update));
    return () => queries.forEach(([mq]) => mq.removeEventListener("change", update));
  }, []);
  return visible;
}

const SalonCarousel = forwardRef<SalonCarouselHandle, SalonCarouselProps>(function SalonCarousel(
  { salons, onStateChange },
  ref
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const visibleCards = useVisibleCards();
  const maxIndex = Math.max(0, salons.length - visibleCards);

  useEffect(() => {
    setCurrentIndex((i) => Math.min(i, maxIndex));
  }, [maxIndex]);

  useEffect(() => {
    onStateChange?.({ canPrev: currentIndex > 0, canNext: currentIndex < maxIndex });
  }, [currentIndex, maxIndex, onStateChange]);

  const goTo = useCallback(
    (idx: number) => setCurrentIndex(Math.max(0, Math.min(idx, maxIndex))),
    [maxIndex]
  );

  useImperativeHandle(
    ref,
    () => ({
      prev: () => goTo(currentIndex - 1),
      next: () => goTo(currentIndex + 1),
    }),
    [goTo, currentIndex]
  );

  function handleDragEnd(_: unknown, info: { offset: { x: number } }) {
    setIsDragging(false);
    const threshold = 60;
    if (info.offset.x < -threshold) goTo(currentIndex + 1);
    else if (info.offset.x > threshold) goTo(currentIndex - 1);
  }

  const cardWidthPct = 100 / visibleCards;

  return (
    <div ref={containerRef} className="overflow-hidden">
      <motion.div
        drag="x"
        dragConstraints={containerRef}
        dragElastic={0.06}
        onDragStart={() => setIsDragging(true)}
        onDragEnd={handleDragEnd}
        className="flex cursor-grab gap-4 active:cursor-grabbing sm:gap-5"
        animate={{ x: `-${currentIndex * cardWidthPct}%` }}
        transition={{ type: "spring", stiffness: 220, damping: 32, mass: 1 }}
      >
        {salons.map((salon) => (
          <div
            key={salon.id}
            style={{ width: `calc(${cardWidthPct}% - ${((visibleCards - 1) / visibleCards) * 20}px)` }}
            className="shrink-0 select-none"
            onClickCapture={(e) => {
              if (isDragging) e.preventDefault();
            }}
          >
            <SalonCard salon={salon} variant="grid" />
          </div>
        ))}
      </motion.div>
    </div>
  );
});

export { SalonCarousel };

// ─── Loading skeleton ─────────────────────────────────────────────────────────

function CarouselSkeleton() {
  return (
    <div className="flex gap-4 overflow-hidden sm:gap-5">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="aspect-[4/3] w-[87%] shrink-0 animate-pulse rounded-[22px] bg-gradient-to-br from-[#F6D6DB]/50 via-[#FAF8F7] to-[#E8A5AE]/25 sm:w-[46%] lg:w-[31%]"
        />
      ))}
    </div>
  );
}

// ─── Error fallback ───────────────────────────────────────────────────────────

function CarouselError() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="rounded-full bg-red-50 p-4 mb-4">
        <Frown className="h-6 w-6 text-red-400" />
      </div>
      <p className="text-lg font-semibold text-[#2B1E20]">Couldn&apos;t load salons</p>
      <p className="mt-1 text-sm text-[#2B1E20]/50">Please try again later.</p>
    </div>
  );
}

// ─── Exported composite ───────────────────────────────────────────────────────

export const SalonCarouselSection = forwardRef<SalonCarouselHandle, SalonCarouselProps>(
  function SalonCarouselSection({ salons, isLoading, isError, onStateChange }, ref) {
    if (isLoading) return <CarouselSkeleton />;
    if (isError) return <CarouselError />;
    if (!salons || salons.length === 0) return null;

    return <SalonCarousel ref={ref} salons={salons} onStateChange={onStateChange} />;
  }
);
