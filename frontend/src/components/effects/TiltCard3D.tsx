"use client";

import { useRef, ReactNode, useCallback, MouseEventHandler } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

interface TiltCard3DProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
  scale?: number;
  onClick?: MouseEventHandler<HTMLDivElement>;
}

/**
 * A 3D tilting card that responds to mouse movement with smooth spring physics.
 * Optional glare effect that follows the cursor.
 */
export function TiltCard3D({
  children,
  className = "",
  maxTilt = 8,
  glare = true,
  scale = 1.02,
  onClick,
}: TiltCard3DProps) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const springX = useSpring(x, { stiffness: 300, damping: 30 });
  const springY = useSpring(y, { stiffness: 300, damping: 30 });

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const mouseX = (e.clientX - centerX) / (rect.width / 2);
      const mouseY = (e.clientY - centerY) / (rect.height / 2);
      x.set(mouseX * maxTilt);
      y.set(mouseY * -maxTilt);
    },
    [maxTilt, x, y]
  );

  const handleMouseLeave = useCallback(() => {
    x.set(0);
    y.set(0);
  }, [x, y]);

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      style={{
        rotateX: springX,
        rotateY: springY,
        transformStyle: "preserve-3d",
        perspective: 1000,
      }}
      whileHover={{ scale }}
      className={`relative ${className} ${onClick ? "cursor-pointer" : ""}`}
    >
      {children}
      {glare && (
        <div
          className="pointer-events-none absolute inset-0 rounded-[inherit] overflow-hidden"
          style={{ transform: "translateZ(30px)" }}
        >
          <motion.div
            className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{
              background:
                "radial-gradient(circle at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(183, 110, 121, 0.12), transparent 70%)",
            }}
          />
        </div>
      )}
    </motion.div>
  );
}
