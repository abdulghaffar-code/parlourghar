"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";

interface ImageRevealProps {
  src: string;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
  priority?: boolean;
}

/**
 * Reveals an image with a clip-path animation when scrolled into view.
 * The image slides in from a diagonal direction with a curtain-like effect.
 */
export function ImageReveal({
  src,
  alt,
  className = "",
  width,
  height,
  priority = false,
}: ImageRevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const clipProgress = useTransform(scrollYProgress, [0, 0.3, 0.7, 1], [0, 1, 1, 0]);

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <motion.div
        style={{
          clipPath: clipProgress.get() === 0
            ? "inset(0 100% 0 0)"
            : useTransform(clipProgress, (v) =>
                `inset(0 ${(1 - v) * 100}% 0 0)`
              ),
        }}
        className="h-full w-full"
      >
        <Image
          src={src}
          alt={alt}
          fill
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover"
          priority={priority}
        />
      </motion.div>
    </div>
  );
}
