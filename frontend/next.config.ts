import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "http", hostname: "localhost" },
    ],
  },

  /**
   * Prevent ChunkLoadError (timeout) in dev mode.
   * Sets a longer chunk load timeout so browser doesn't give up
   * while webpack is still compiling the layout/bundle for the first time.
   */
  webpack: (config, { dev }) => {
    if (dev) {
      // Increase timeout from default 120s → 300s so the browser
      // doesn't give up while webpack finishes compiling cold chunks.
      config.output = { ...config.output, chunkLoadTimeout: 300_000 };
    }
    return config;
  },

  // Silence Turbopack warning when custom webpack config is present
  turbopack: {},

  // Allow testing from local network IP
  allowedDevOrigins: ["192.168.81.2"],

  // Speed up dev compilation by limiting what gets parsed
  serverExternalPackages: ["sharp", "three"],

  // Reduce memory pressure on incremental builds
  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "@radix-ui/react-dialog",
      "@radix-ui/react-select",
      "@radix-ui/react-tabs",
    ],
  },
};

export default nextConfig;
