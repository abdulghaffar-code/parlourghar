"use client";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { Sparkles, Scissors, Sparkle } from "lucide-react";
import { StaggerReveal } from "@/components/effects/TextReveal";

const CATEGORIES = [
  {
    label: "Bridal Makeovers",
    image: "/element5-digital-ooPx1bxmTc4-unsplash.jpg",
    icon: Sparkles,
  },
  {
    label: "Hair Styling & Care",
    image: "/freestocks-AFvUO61NlOU-unsplash.jpg",
    icon: Scissors,
  },
  {
    label: "Manicure & Nail Art",
    image: "/jake-peterson-VJ4pn_PSBLo-unsplash.jpg",
    icon: Sparkle,
  },
  {
    label: "Facials & Esthetics",
    image: "/jazmin-quaynor-FoeIOgztCXo-unsplash.jpg",
    icon: Sparkle,
  },
  {
    label: "Massage Therapy",
    image: "/shamblen-studios-xwM61TPMlYk-unsplash.jpg",
    icon: Sparkles,
  },
  {
    label: "Bridal Mehendi",
    image: "/xi-yang-C7jOc6bM2uI-unsplash.jpg",
    icon: Sparkle,
  },
  {
    label: "Waxing & Threading",
    image: "https://images.unsplash.com/photo-1616394584738-fc6e612e71b9?w=1200&q=90",
    icon: Sparkle,
  },
  {
    label: "Party Makeup",
    image: "https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?w=1200&q=90",
    icon: Sparkles,
  },
  {
    label: "Skin Treatments",
    image: "https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?w=1200&q=90",
    icon: Sparkle,
  },
  {
    label: "Keratin & Smoothing",
    image: "https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=1200&q=90",
    icon: Scissors,
  },
  {
    label: "Spa Packages",
    image: "https://images.unsplash.com/photo-1633681926022-84c23e8cb2d6?w=1200&q=90",
    icon: Sparkles,
  },
  {
    label: "Kids Salon",
    image: "https://images.unsplash.com/photo-1522337660859-02fbefca4702?w=1200&q=90",
    icon: Sparkle,
  },
];

const SPEED = 48; // px/second - approx. the reference's 0.8px/frame at 60fps

export function CategoryGrid() {
  const router = useRouter();
  const trackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const currentX = useRef(0);
  const isHovered = useRef(false);
  // Cached geometry for the ambient tilt calc below — computed once (and on
  // resize), never inside the per-frame loop. Reading getBoundingClientRect()
  // on every card every frame forces a layout read 60x/sec across ~36
  // elements, which is real jank on its own; precomputing each card's
  // position relative to the track (which doesn't change except on resize)
  // lets the hot loop do pure arithmetic instead.
  const trackBaseLeft = useRef(0);
  const cardCenters = useRef<number[]>([]);
  // Pending "re-arm ambient transition" timers, keyed by card index — see
  // the hover handlers below for why this exists.
  const leaveTimers = useRef<(ReturnType<typeof setTimeout> | null)[]>([]);

  // Three back-to-back copies, not two — with only two, the reset (jumping
  // back to x:0 the instant the belt has scrolled one copy-width) can land
  // visibly inside the viewport on very wide screens, which read as the
  // cards abruptly "running out" mid-scroll. A third copy keeps the reset
  // point comfortably off-screen at any width, so the belt truly never
  // runs out — it's always got more cards queued up on the right.
  const belt = [...CATEGORIES, ...CATEGORIES, ...CATEGORIES];

  // Direct DOM writes every frame (no React state), exactly like the
  // reference: the belt slides left continuously and resets seamlessly
  // once it has scrolled exactly one copy-width; each card that ISN'T
  // currently under the cursor also gets a small ambient rotate/lift
  // based on its distance from the screen's horizontal center, so cards
  // drift/tilt slightly as they cross the middle. The hovered card is
  // left alone here — CSS (`hover:` below) handles its own scale/lift.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    // Measured once (and on resize) instead of every frame — re-reading
    // scrollWidth on every tick forces a synchronous layout each time,
    // which on a slower device can make a frame land past the wrap point
    // by a visible amount. Caching it removes that as a source of any
    // stutter at the loop boundary.
    let singleSetWidth = trackRef.current ? trackRef.current.scrollWidth / 3 : 0;
    const measure = () => {
      if (!trackRef.current) return;
      singleSetWidth = trackRef.current.scrollWidth / 3;
      // trackBaseLeft is the track's viewport-left position with the
      // translateX backed out, so it stays constant regardless of scroll
      // position — re-derive it here (rather than reading it every frame)
      // so a resize still keeps the ambient-tilt math correct.
      const rect = trackRef.current.getBoundingClientRect();
      trackBaseLeft.current = rect.left - currentX.current;
      cardCenters.current = cardRefs.current.map((el) =>
        el ? el.offsetLeft + el.offsetWidth / 2 : 0
      );
    };
    measure();
    window.addEventListener("resize", measure);

    function tick(now: number) {
      const delta = now - last;
      last = now;

      if (!isHovered.current && trackRef.current && singleSetWidth > 0) {
        currentX.current -= (SPEED * delta) / 1000;
        // Wrap by adding back exactly one copy-width, not snapping to 0 —
        // this preserves whatever fraction of a pixel the belt had
        // already traveled past the boundary, so the wrap is exactly
        // continuous instead of a tiny (but potentially visible) reset.
        if (Math.abs(currentX.current) >= singleSetWidth) {
          currentX.current += singleSetWidth;
        }
        trackRef.current.style.transform = `translateX(${currentX.current}px)`;
      }

      const screenCenter = window.innerWidth / 2;
      const trackLeft = trackBaseLeft.current + currentX.current;
      for (let i = 0; i < cardRefs.current.length; i++) {
        const card = cardRefs.current[i];
        if (!card || card.matches(":hover")) continue;
        const cardCenter = trackLeft + cardCenters.current[i];
        const distance = (cardCenter - screenCenter) / 30;
        const rotation = distance * 2;
        const translateY = Math.abs(distance) * 2.5;
        card.style.transform = `translateY(${translateY}px) rotate(${rotation}deg)`;
      }

      raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
      for (const t of leaveTimers.current) if (t) clearTimeout(t);
    };
  }, []);

  return (
    <section className="relative bg-[#FAF8F7] py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <StaggerReveal className="mb-14 flex flex-col items-center text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#B8536B]/10 to-[#E8A5AE]/10 px-5 py-1.5 text-xs font-semibold text-[#B8536B] ring-1 ring-[#B8536B]/20">
            <Sparkles className="h-3.5 w-3.5" />
            Browse by Service
          </span>
          <h2 className="mt-4 text-4xl font-extrabold tracking-tight text-[#2B1E20] sm:text-5xl lg:text-6xl">
            Explore{" "}
            <span className="bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] bg-clip-text text-transparent">
              Premium Services
            </span>
          </h2>
          <p className="mt-3 max-w-xl text-base font-medium text-[#2B1E20]/60">
            Discover Karachi&apos;s finest beauty &amp; wellness treatments curated just for you
          </p>
        </StaggerReveal>
      </div>

      {/* ── Full-width stage (outside the max-w-7xl column above) — the
           belt slides continuously; hovering the stage blurs/dims every
           card, hovering one specific card un-blurs + scales + lifts
           *that* card above the rest (the `!` = !important, matching the
           reference — needed so the single-card hover styles win over the
           stage-wide group-hover blur applying to the same element). */}
      <div
        onMouseEnter={() => (isHovered.current = true)}
        onMouseLeave={() => (isHovered.current = false)}
        className="group relative flex h-[22rem] w-full items-center justify-center overflow-hidden sm:h-[28rem] lg:h-[34rem]"
      >
        <div ref={trackRef} className="absolute flex gap-6 will-change-transform">
          {belt.map((cat, i) => {
            return (
              <button
                key={i}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                onClick={() =>
                  router.push(`/find-parlour?service=${encodeURIComponent(cat.label)}`)
                }
                onMouseEnter={(e) => {
                  // The base class below deliberately leaves `transform`
                  // out of transition-property, so the per-frame ambient
                  // writes above apply instantly (no stutter). That means
                  // by default the hover pop wouldn't animate either — so
                  // right as a hover starts, we arm `transform` back into
                  // the transition for just this card, giving the
                  // scale/lift its smooth 400ms motion.
                  const t = leaveTimers.current[i];
                  if (t) {
                    clearTimeout(t);
                    leaveTimers.current[i] = null;
                  }
                  e.currentTarget.style.transitionProperty = "transform, filter, box-shadow";
                }}
                onMouseLeave={(e) => {
                  // Keep the transform transition armed just long enough
                  // for the shrink-back-down animation to finish, then
                  // disarm it so the resumed ambient JS writes go back to
                  // being instant instead of fighting a lingering transition.
                  const el = e.currentTarget;
                  leaveTimers.current[i] = setTimeout(() => {
                    el.style.transitionProperty = "filter, box-shadow";
                    leaveTimers.current[i] = null;
                  }, 420);
                }}
                className="relative h-[17rem] w-[11rem] shrink-0 cursor-pointer overflow-hidden rounded-[20px] shadow-[0_10px_30px_rgba(43,30,32,0.18)] transition-[filter,box-shadow] duration-[400ms] ease-[cubic-bezier(0.25,1,0.5,1)] group-hover:opacity-60 group-hover:blur-[6px] hover:!z-[100] hover:!scale-[1.15] hover:!-translate-y-6 hover:!rotate-0 hover:!opacity-100 hover:!blur-none hover:!shadow-[0_20px_40px_rgba(184,83,107,0.4)] sm:h-[22rem] sm:w-[14rem] lg:h-[26rem] lg:w-[17rem]"
              >
                <Image
                  src={cat.image}
                  alt={cat.label}
                  fill
                  sizes="(max-width: 640px) 176px, (max-width: 1024px) 224px, 272px"
                  className="pointer-events-none object-cover"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                <span className="absolute inset-x-3 bottom-3 line-clamp-2 text-sm font-semibold leading-tight text-white sm:text-base">
                  {cat.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <StaggerReveal index={2} className="mt-8 text-center">
          <p className="flex items-center justify-center gap-1.5 text-xs text-[#2B1E20]/40">
            Tap a card to explore that service
          </p>
        </StaggerReveal>
      </div>
    </section>
  );
}
