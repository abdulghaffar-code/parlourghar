"use client";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useRef, useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Sparkles, Scissors, Sparkle } from "lucide-react";
import { StaggerReveal } from "@/components/effects/TextReveal";

// w=900 (was 500) — cards used to always show 4-up, now show as few as 1-up
// on mobile at a much larger rendered size, so the old width was soft/blurry
// blown up that large.
const CATEGORIES = [
  {
    label: "Bridal Makeovers",
    image: "https://images.unsplash.com/photo-1519741497674-611481863552?w=900&q=85",
    icon: Sparkles,
    gradient: "from-rose-400/20 to-pink-600/20",
    description: "Complete bridal glam packages",
  },
  {
    label: "Hair Styling & Care",
    image: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=900&q=85",
    icon: Scissors,
    gradient: "from-amber-200/20 to-orange-400/20",
    description: "Cuts, colors & keratin treatments",
  },
  {
    label: "Manicure & Nail Art",
    image: "https://images.unsplash.com/photo-1604654894610-df63bc536371?w=900&q=85",
    icon: Sparkle,
    gradient: "from-pink-200/20 to-rose-400/20",
    description: "Gel, acrylic & artistic nails",
  },
  {
    label: "Facials & Esthetics",
    image: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=900&q=85",
    icon: Sparkle,
    gradient: "from-sky-200/20 to-blue-400/20",
    description: "Hydra, gold & organic facials",
  },
  {
    label: "Massage Therapy",
    image: "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=900&q=85",
    icon: Sparkles,
    gradient: "from-green-200/20 to-emerald-400/20",
    description: "Swedish, deep tissue & hot stone",
  },
  {
    label: "Bridal Mehendi",
    image: "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=900&q=85",
    icon: Sparkle,
    gradient: "from-orange-200/20 to-red-400/20",
    description: "Traditional & contemporary designs",
  },
  {
    label: "Waxing & Threading",
    image: "https://images.unsplash.com/photo-1616394584738-fc6e612e71b9?w=900&q=85",
    icon: Sparkle,
    gradient: "from-purple-200/20 to-violet-400/20",
    description: "Full body waxing & face threading",
  },
  {
    label: "Party Makeup",
    image: "https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?w=900&q=85",
    icon: Sparkles,
    gradient: "from-yellow-200/20 to-amber-400/20",
    description: "Glam & HD party looks",
  },
  {
    label: "Skin Treatments",
    image: "https://images.unsplash.com/photo-1616394584738-fc6e612e71b9?w=900&q=85",
    icon: Sparkle,
    gradient: "from-teal-200/20 to-cyan-400/20",
    description: "Laser, peeling & anti-aging",
  },
  {
    label: "Keratin & Smoothing",
    image: "https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=900&q=85",
    icon: Scissors,
    gradient: "from-neutral-200/20 to-stone-400/20",
    description: "Protein & Botox hair treatments",
  },
  {
    label: "Spa Packages",
    image: "https://images.unsplash.com/photo-1633681926022-84c23e8cb2d6?w=900&q=85",
    icon: Sparkles,
    gradient: "from-indigo-200/20 to-purple-400/20",
    description: "Luxury full-day spa experiences",
  },
  {
    label: "Kids Salon",
    image: "https://images.unsplash.com/photo-1522337660859-02fbefca4702?w=900&q=85",
    icon: Sparkle,
    gradient: "from-pink-100/20 to-rose-300/20",
    description: "Gentle cuts & fun styling for kids",
  },
];

// Matches the card width breakpoints below (sm/lg/xl) — kept as JS state
// (not just CSS) because the drag-carousel's slide math (the `x` transform
// percentage, how many slides exist) needs to know how many cards are
// actually on screen at once.
function useVisibleCount() {
  const [visibleCount, setVisibleCount] = useState(4);
  useEffect(() => {
    const queries: [MediaQueryList, number][] = [
      [window.matchMedia("(min-width: 1280px)"), 4],
      [window.matchMedia("(min-width: 1024px)"), 3],
      [window.matchMedia("(min-width: 640px)"), 2],
    ];
    function update() {
      const match = queries.find(([mq]) => mq.matches);
      setVisibleCount(match ? match[1] : 1);
    }
    update();
    queries.forEach(([mq]) => mq.addEventListener("change", update));
    return () => queries.forEach(([mq]) => mq.removeEventListener("change", update));
  }, []);
  return visibleCount;
}

const DURATION = 4; // seconds per slide

export function CategoryGrid() {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [direction, setDirection] = useState(1); // 1 = right, -1 = left

  // Cards shown at once — 1 on mobile up to 4 on large desktop (see
  // useVisibleCount). Previously hardcoded to 4 always, which crammed 4
  // tiny images into a phone-width screen.
  const visibleCount = useVisibleCount();
  const maxIndex = Math.max(0, CATEGORIES.length - visibleCount);

  // Re-clamp whenever the viewport crosses a breakpoint (e.g. rotating a
  // tablet) so the track can't be scrolled past its new, smaller end.
  useEffect(() => {
    setCurrentIndex((i) => Math.min(i, maxIndex));
  }, [maxIndex]);

  // Clamp index
  const goTo = useCallback(
    (idx: number) => {
      setDirection(idx > currentIndex ? 1 : -1);
      setCurrentIndex(Math.max(0, Math.min(idx, maxIndex)));
    },
    [currentIndex, maxIndex]
  );

  const next = useCallback(() => {
    if (currentIndex >= maxIndex) {
      setDirection(1);
      setCurrentIndex(0);
    } else {
      setDirection(1);
      setCurrentIndex((i) => i + 1);
    }
  }, [currentIndex, maxIndex]);

  const prev = useCallback(() => {
    if (currentIndex <= 0) {
      setDirection(-1);
      setCurrentIndex(maxIndex);
    } else {
      setDirection(-1);
      setCurrentIndex((i) => i - 1);
    }
  }, [currentIndex, maxIndex]);

  // Auto-play
  useEffect(() => {
    if (isHovered) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = setInterval(next, DURATION * 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isHovered, next]);

  // Drag
  const [isDragging, setIsDragging] = useState(false);
  const dragStartX = useRef(0);

  function handleDragStart() {
    setIsDragging(true);
    dragStartX.current = 0;
  }

  function handleDragEnd(_: any, info: any) {
    setIsDragging(false);
    const threshold = 60;
    if (info.offset.x < -threshold) next();
    else if (info.offset.x > threshold) prev();
  }

  // Pagination dots count
  const dotCount = maxIndex + 1;

  return (
    <section className="py-24 relative overflow-hidden bg-gradient-to-b from-[#FAF7F2] via-white to-[#FAF7F2]">
      {/* ── Premium background ornaments ── */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-0 right-0 h-[500px] w-[500px] translate-x-1/3 -translate-y-1/3 rounded-full bg-gradient-to-br from-[#B76E79]/8 to-[#E88292]/5 blur-[120px]" />
        <div className="absolute bottom-0 left-0 h-[400px] w-[400px] -translate-x-1/3 translate-y-1/3 rounded-full bg-gradient-to-tr from-[#F4E1D2]/40 to-[#F4E1D2]/10 blur-[120px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[600px] w-[600px] rounded-full bg-gradient-to-r from-[#B76E79]/3 to-transparent blur-[150px]" />

        {/* Subtle grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.015]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, #2C2C2C 1px, transparent 0)",
            backgroundSize: "48px 48px",
          }}
        />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        {/* ── Header ── */}
        <StaggerReveal className="flex flex-col items-center justify-center text-center mb-14">
          <motion.span
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            whileInView={{ opacity: 1, scale: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#B76E79]/10 to-[#E88292]/10 px-5 py-1.5 text-xs font-semibold text-[#B76E79] ring-1 ring-[#B76E79]/20 backdrop-blur-sm mb-4"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Browse by Service
            <Sparkles className="h-3.5 w-3.5" />
          </motion.span>

          <h2 className="text-4xl font-extrabold text-[#2C2C2C] tracking-tight sm:text-5xl lg:text-6xl">
            Explore{" "}
            <span className="bg-gradient-to-r from-[#B76E79] to-[#E88292] bg-clip-text text-transparent">
              Premium Services
            </span>
          </h2>

          <p className="mt-3 text-base text-[#2C2C2C]/60 font-medium max-w-xl">
            Discover Karachi&apos;s finest beauty &amp; wellness treatments curated just for you
          </p>

          <div className="mt-5 h-1 w-24 bg-gradient-to-r from-[#B76E79] via-[#E88292] to-[#F4E1D2] rounded-full" />
        </StaggerReveal>

        {/* ── Carousel ── */}
        <div
          ref={containerRef}
          className="relative group"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {/* Navigation Arrows */}
          <button
            onClick={prev}
            aria-label="Previous services"
            className="absolute -left-2 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/80 backdrop-blur-lg border border-[#B76E79]/10 shadow-lg shadow-[#B76E79]/10 text-[#B76E79] opacity-100 transition-all duration-500 hover:bg-[#B76E79] hover:text-white hover:shadow-[#B76E79]/30 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-[#B76E79]/30 sm:-left-4 sm:h-12 sm:w-12 lg:opacity-0 lg:group-hover:opacity-100"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <button
            onClick={next}
            aria-label="Next services"
            className="absolute -right-2 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/80 backdrop-blur-lg border border-[#B76E79]/10 shadow-lg shadow-[#B76E79]/10 text-[#B76E79] opacity-100 transition-all duration-500 hover:bg-[#B76E79] hover:text-white hover:shadow-[#B76E79]/30 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-[#B76E79]/30 sm:-right-4 sm:h-12 sm:w-12 lg:opacity-0 lg:group-hover:opacity-100"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {/* Gradient fade on edges */}
          <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-20 z-10 bg-gradient-to-r from-[#FAF7F2] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-20 z-10 bg-gradient-to-l from-[#FAF7F2] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

          {/* ── Cards Track ── */}
          <div className="overflow-hidden rounded-3xl">
            <motion.div
              drag="x"
              dragConstraints={containerRef}
              dragElastic={0.05}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              className="flex gap-5 cursor-grab active:cursor-grabbing select-none"
              animate={{
                x: `-${currentIndex * (100 / visibleCount)}%`,
              }}
              transition={{
                type: "spring",
                stiffness: 150,
                damping: 30,
                mass: 1,
              }}
            >
              {CATEGORIES.map((cat, index) => {
                const Icon = cat.icon;
                return (
                  <motion.button
                    key={cat.label}
                    layout
                    onClick={() => {
                      if (!isDragging)
                        router.push(
                          `/find-parlour?service=${encodeURIComponent(
                            cat.label
                          )}`
                        );
                    }}
                    className="relative min-w-full shrink-0 group/card focus:outline-none sm:min-w-[calc(50%-10px)] lg:min-w-[calc(33.333%-14px)] xl:min-w-[calc(25%-15px)]"
                    whileHover={{ y: -8 }}
                    transition={{ type: "spring", stiffness: 200, damping: 15 }}
                  >
                    <div className="relative aspect-[3/4] overflow-hidden rounded-[1.75rem] bg-white shadow-lg shadow-black/5 ring-1 ring-black/5 transition-all duration-500 group-hover/card:shadow-xl group-hover/card:shadow-[#B76E79]/15 group-hover/card:ring-[#B76E79]/20">
                      {/* Image */}
                      <Image
                        src={cat.image}
                        alt={cat.label}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                        className="object-cover transition-all duration-700 group-hover/card:scale-110 group-hover/card:brightness-110"
                      />

                      {/* Gradient overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#1a1a1a]/95 via-[#1a1a1a]/30 to-transparent transition-all duration-500 group-hover/card:from-[#1a1a1a]/90" />

                      {/* Colored accent gradient */}
                      <div
                        className={`absolute inset-0 ${cat.gradient} mix-blend-overlay transition-opacity duration-500 opacity-0 group-hover/card:opacity-100`}
                      />

                      {/* Glass badge */}
                      <div className="absolute top-4 left-4 right-4 flex items-center gap-2">
                        <span className="inline-flex items-center justify-center h-8 w-8 rounded-full bg-white/20 backdrop-blur-md border border-white/20 text-white shadow-sm">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="text-[10px] font-medium text-white/60 uppercase tracking-widest bg-white/10 backdrop-blur-sm px-2 py-1 rounded-full">
                          Service
                        </span>
                      </div>

                      {/* Content */}
                      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                        <motion.span
                          initial={false}
                          className="block text-lg sm:text-xl font-bold text-white drop-shadow-lg transition-all duration-300 group-hover/card:translate-y-[-4px]"
                        >
                          {cat.label}
                        </motion.span>

                        <motion.span
                          initial={{ opacity: 0, y: 10 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          className="block mt-1.5 text-xs text-white/60 font-medium transition-all duration-300 group-hover/card:translate-y-[-2px]"
                        >
                          {cat.description}
                        </motion.span>

                        {/* Shimmer underline on hover */}
                        <div className="mt-2 h-[2px] w-0 bg-gradient-to-r from-[#B76E79] to-[#E88292] rounded-full transition-all duration-500 group-hover/card:w-1/3" />
                      </div>

                      {/* Rating chip */}
                      <div className="absolute top-4 right-4 opacity-0 group-hover/card:opacity-100 transition-all duration-500 translate-x-4 group-hover/card:translate-x-0">
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/20 backdrop-blur-md border border-white/20 px-2.5 py-1 text-[10px] font-semibold text-white">
                          <Sparkles className="h-3 w-3 text-yellow-300" />
                          Trending
                        </span>
                      </div>

                      {/* Corner decorative spark */}
                      <div className="absolute -top-6 -right-6 h-12 w-12 rounded-full bg-gradient-to-br from-[#B76E79]/30 to-transparent blur-xl opacity-0 group-hover/card:opacity-100 transition-all duration-700" />
                    </div>
                  </motion.button>
                );
              })}
            </motion.div>
          </div>

          {/* ── Pagination Dots ── */}
          <div className="flex items-center justify-center gap-3 mt-10">
            {Array.from({ length: dotCount }).map((_, i) => (
              <button
                key={i}
                onClick={() => goTo(i)}
                aria-label={`Go to slide ${i + 1}`}
                className={`relative h-2.5 rounded-full transition-all duration-700 ease-out focus:outline-none ${
                  i === currentIndex
                    ? "w-10 bg-gradient-to-r from-[#B76E79] via-[#E88292] to-[#B76E79] shadow-sm shadow-[#B76E79]/30"
                    : "w-2.5 bg-[#2C2C2C]/15 hover:bg-[#B76E79]/40"
                }`}
              />
            ))}
          </div>
        </div>

        {/* ── Bottom scroll hint ── */}
        <StaggerReveal index={2} className="mt-8 text-center">
          <p className="text-xs text-[#2C2C2C]/30 flex items-center justify-center gap-1.5">
            <span className="inline-block h-px w-4 bg-[#2C2C2C]/20" />
            Drag or use arrows to browse all services
            <span className="inline-block h-px w-4 bg-[#2C2C2C]/20" />
          </p>
        </StaggerReveal>
      </div>
    </section>
  );
}
