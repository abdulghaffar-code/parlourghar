"use client";

import dynamic from "next/dynamic";

const FloatingParticles = dynamic(
  () => import("@/components/three/FloatingParticles").then((mod) => mod.FloatingParticles),
  { ssr: false }
);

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
