import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      // Local backend's uploads/ fallback (used when Cloudinary isn't
      // configured). A remotePattern with no `port` only matches the
      // protocol's default port (80) — since the API runs on 3004, every
      // salon photo uploaded locally was silently rejected by the image
      // optimizer (400) and fell back to the browser's broken-image icon.
      { protocol: "http", hostname: "localhost", port: "3004" },
      // Cloudinary — where uploads actually live once CLOUDINARY_* env vars
      // are set (real deployments). Missing this meant every real salon
      // photo on the live site would 400 the same way.
      { protocol: "https", hostname: "res.cloudinary.com" },
      // Google account profile photos, used as the default avatarUrl for
      // users who sign in with "Continue with Google". Missing this meant
      // next/image 400'd the picture and the browser fell back to showing
      // the <Image> alt text (the user's name) instead of their photo.
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
    // Next 16 added SSRF protection that 400s any remote image URL
    // resolving to a private/loopback IP — "localhost" is one — regardless
    // of remotePatterns. Only matters for the local-disk uploads fallback
    // above (dev only, when Cloudinary isn't configured); production
    // images come from Cloudinary's public CDN and are unaffected either way.
    dangerouslyAllowLocalIP: true,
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

  turbopack: {
    // Pin the workspace root to this folder. Without this, Turbopack
    // auto-detects the root by walking up for a lockfile — and since the
    // new root-level `npm run dev` script added a package-lock.json one
    // level up, it was picking THAT as the root instead of frontend/.
    // That put the entire monorepo (including backend/node_modules and
    // backend/uploads, ~500MB+ of unrelated files) inside Turbopack's
    // watch/resolve scope, which is what was making dev compiles so slow.
    root: __dirname,
  },

  // Allow testing from local network IP (this machine's current LAN address —
  // update if it changes, e.g. after a reconnect/DHCP renewal)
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

  // /about and /support were renamed to /how-to-use and /contact-us — keep
  // any old bookmarks/shared links/search-engine results working.
  async redirects() {
    return [
      { source: "/about", destination: "/how-to-use", permanent: true },
      { source: "/support", destination: "/contact-us", permanent: true },
    ];
  },

  // Proxies /api/* to the real backend (a different domain in production —
  // NEXT_PUBLIC_API_URL) so the browser sees every API call as same-origin.
  // The direct cross-domain call this replaces requires SameSite=None auth
  // cookies, which some mobile browsers (Safari with cross-site tracking
  // protection on, or an in-app browser like WhatsApp's/Instagram's) will
  // silently refuse to store — an OTP verification or login "succeeds" and
  // the very next request already looks logged out. See api-client.ts's
  // resolveApiUrl() (uses this path in the browser) and the backend's
  // lib/cookies.ts (now sets SameSite=Lax, matching this being same-site).
  // No-op when NEXT_PUBLIC_API_URL isn't set (local dev — the API already
  // shares this page's host there, so it's same-site without a proxy).
  async rewrites() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) return [];
    return [{ source: "/api/:path*", destination: `${apiUrl}/:path*` }];
  },
};

export default nextConfig;
