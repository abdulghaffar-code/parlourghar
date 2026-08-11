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
      color1="#B8536B"
      color2="#E8A5AE"
      speed={0.15}
    />
  );
}
