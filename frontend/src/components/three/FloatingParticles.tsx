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
        if (!animId) draw();
      } else {
        cancelAnimationFrame(animId);
        animId = 0;
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0].isIntersecting;
        if (isVisible && isActiveTab) {
          if (!animId) draw();
        } else {
          cancelAnimationFrame(animId);
          animId = 0;
        }
      },
      { threshold: 0 }
    );
    observer.observe(canvas);

    const draw = () => {
      if (!canvas || !isVisible || !isActiveTab) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      particles.forEach((p) => {
        // Gentle mouse interaction
        p.x += p.speedX + mouseX * 0.15;
        p.y += p.speedY + mouseY * 0.15;
        p.z = Math.sin(Date.now() * 0.001 + p.x * 0.01) * 50 + 100;

        // Wrap around
        if (p.x < -20) p.x = w + 20;
        if (p.x > w + 20) p.x = -20;
        if (p.y < -20) p.y = h + 20;
        if (p.y > h + 20) p.y = -20;

        // Interpolate color
        const r = Math.round(c1.r + (c2.r - c1.r) * p.hue);
        const g = Math.round(c1.g + (c2.g - c1.g) * p.hue);
        const b = Math.round(c1.b + (c2.b - c1.b) * p.hue);

        // Size based on z-depth for parallax feel
        const scale = p.z / 200;
        const size = p.size * (0.5 + scale * 0.5);

        // Draw glow
        const gradient = ctx.createRadialGradient(
          p.x, p.y, 0,
          p.x, p.y, size * 4
        );
        gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${p.opacity * 0.6})`);
        gradient.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${p.opacity * 0.2})`);
        gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

        ctx.beginPath();
        ctx.arc(p.x, p.y, size * 4, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();

        // Draw particle core
        ctx.beginPath();
        ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${p.opacity})`;
        ctx.fill();
      });

      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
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
