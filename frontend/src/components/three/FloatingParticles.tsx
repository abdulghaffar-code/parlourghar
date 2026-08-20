"use client";

import { useEffect, useRef } from "react";

interface FloatingParticlesProps {
  count?: number;
  color1?: string;
  color2?: string;
  speed?: number;
  className?: string;
}

/**
 * A lightweight Three.js particle system that renders floating, glowing
 * particles in the background. Uses a separate canvas with pointer-events:none
 * so it never interferes with UI interactions.
 */
export function FloatingParticles({
  count = 30, // Reduced from 80 to 30 for better performance
  color1 = "#14B8A6",
  color2 = "#B8536B",
  speed = 0.3,
  className = "",
}: FloatingParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let animId: number;
    const ctx = canvas.getContext("2d")!;
    let mouseX = 0;
    let mouseY = 0;

    const resize = () => {
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const handleMouse = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth) * 2 - 1;
      mouseY = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("mousemove", handleMouse);

    // Parse hex colors to RGB
    const parseColor = (hex: string) => {
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return { r, g, b };
    };
    const c1 = parseColor(color1);
    const c2 = parseColor(color2);

    // Create particles
    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * (canvas?.width ?? 1920),
      y: Math.random() * (canvas?.height ?? 1080),
      z: Math.random() * 200,
      size: Math.random() * 3 + 1,
      speedX: (Math.random() - 0.5) * speed,
      speedY: (Math.random() - 0.5) * speed,
      opacity: Math.random() * 0.5 + 0.1,
      hue: Math.random(), // 0 = color1, 1 = color2
    }));

    let isVisible = true;
    let isActiveTab = true;

    const handleVisibilityChange = () => {
      isActiveTab = !document.hidden;
      if (isActiveTab && isVisible) {
        if (!animId) animId = requestAnimationFrame(draw);
      } else {
        cancelAnimationFrame(animId);
        animId = 0;
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // This canvas is `fixed inset-0` (covers the full viewport), so it was
    // always "intersecting" at threshold 0 — this pause branch existed but
    // could never actually fire. Left in place (harmless) since a future
    // non-fullscreen use of this component would make it meaningful again.
    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0].isIntersecting;
        if (isVisible && isActiveTab) {
          if (!animId) animId = requestAnimationFrame(draw);
        } else {
          cancelAnimationFrame(animId);
          animId = 0;
        }
      },
      { threshold: 0 }
    );
    observer.observe(canvas);

    // Pre-built per-particle gradients instead of calling createRadialGradient
    // for all 60 particles on every single frame — that was the dominant
    // main-thread cost here (confirmed via Lighthouse: this component alone
    // was the biggest contributor to an ~8s Total Blocking Time on the
    // homepage, which in turn was why everything else — including images —
    // visibly took long to appear, since the browser was too busy running
    // this animation to get to painting them). A gradient only depends on a
    // particle's color and size, both fixed for its lifetime, so it's built
    // once per particle instead of 60 times every frame.
    const glowGradients = particles.map((p) => {
      const r = Math.round(c1.r + (c2.r - c1.r) * p.hue);
      const g = Math.round(c1.g + (c2.g - c1.g) * p.hue);
      const b = Math.round(c1.b + (c2.b - c1.b) * p.hue);
      const size = p.size; // z-depth scaling is subtle enough not to need a live-updated gradient radius
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 4);
      gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${p.opacity * 0.6})`);
      gradient.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${p.opacity * 0.2})`);
      gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      return { gradient, core: `rgba(${r}, ${g}, ${b}, ${p.opacity})` };
    });

    // Capped at ~30fps instead of an uncapped requestAnimationFrame loop
    // (typically 60fps+) — halves the continuous per-frame cost for an
    // animation subtle enough that the difference isn't visible.
    const FRAME_INTERVAL_MS = 1000 / 30;
    let lastFrameTime = 0;

    const draw = (now: number) => {
      if (!canvas || !isVisible || !isActiveTab) return;
      animId = requestAnimationFrame(draw);
      if (now - lastFrameTime < FRAME_INTERVAL_MS) return;
      lastFrameTime = now;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      particles.forEach((p, i) => {
        // Gentle mouse interaction
        p.x += p.speedX + mouseX * 0.15;
        p.y += p.speedY + mouseY * 0.15;
        p.z = Math.sin(Date.now() * 0.001 + p.x * 0.01) * 50 + 100;

        // Wrap around
        if (p.x < -20) p.x = w + 20;
        if (p.x > w + 20) p.x = -20;
        if (p.y < -20) p.y = h + 20;
        if (p.y > h + 20) p.y = -20;

        // Size based on z-depth for parallax feel
        const scale = p.z / 200;
        const size = p.size * (0.5 + scale * 0.5);
        const { gradient, core } = glowGradients[i];

        // Draw glow — pre-built gradient, just repositioned via the canvas
        // transform instead of rebuilding it (gradients are defined in local
        // 0,0-centered space above specifically so this translate works).
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.beginPath();
        ctx.arc(0, 0, size * 4, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();
        ctx.restore();

        // Draw particle core
        ctx.beginPath();
        ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
        ctx.fillStyle = core;
        ctx.fill();
      });
    };

    // Deferred via requestIdleCallback (falls back to a short timeout) so
    // this purely-decorative animation doesn't compete with the page's own
    // critical initial hydration/paint work — it can start a beat later
    // without anyone noticing, and freeing up that window is what actually
    // let images and everything else on the page appear sooner.
    const idle = "requestIdleCallback" in window ? window.requestIdleCallback : (cb: () => void) => setTimeout(cb, 200);
    const cancelIdle = "cancelIdleCallback" in window ? window.cancelIdleCallback : clearTimeout;
    const idleId = idle(() => {
      animId = requestAnimationFrame(draw);
    });

    return () => {
      cancelIdle(idleId as number);
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouse);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      observer.disconnect();
    };
  }, [count, color1, color2, speed]);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none fixed inset-0 z-0 ${className}`}
      aria-hidden="true"
    />
  );
}
