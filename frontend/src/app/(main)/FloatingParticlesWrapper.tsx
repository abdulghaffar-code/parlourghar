"use client";

import { FloatingParticles } from "@/components/three/FloatingParticles";

export function FloatingParticlesWrapper() {
  return (
    <FloatingParticles
      count={60}
      color1="#B76E79"
      color2="#E88292"
      speed={0.15}
    />
  );
}
