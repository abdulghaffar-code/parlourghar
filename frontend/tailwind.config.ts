import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // ── Rose Quartz Luxe ──────────────────────────────────────────────
        // Deeper rose accent (was flat rose-gold #B76E79), warm plum ink,
        // ivory-pink ground, and a new gold for premium highlights.
        brand: {
          // Rose accent (#B8536B) — primary buttons, links, icons
          purple: {
            DEFAULT: "#B8536B",
            50:  "#FBF1F3",
            100: "#F6E1E6",
            200: "#EBC0CB",
            300: "#DB96A7",
            400: "#C66F85",
            500: "#B8536B",
            600: "#9C425A",
            700: "#803349",
            800: "#642638",
            900: "#481A28",
          },
          // Blush (#E8A5AE) — secondary surfaces, soft backgrounds
          magenta: {
            DEFAULT: "#E8A5AE",
            50:  "#FEF7F7",
            100: "#FCEBEA",
            200: "#F6D6DB",
            300: "#F1B3B6",
            400: "#E68F98",
            500: "#D66E7C",
            600: "#B85566",
            700: "#954258",
            800: "#723347",
            900: "#4F2434",
          },
          // Warm plum-black ink (was neutral charcoal #2C2C2C)
          dark: {
            DEFAULT: "#2B1E20",
            50:  "#F4F1F1",
            100: "#E8E2E3",
            200: "#CFC3C5",
            300: "#A99699",
            400: "#7A6265",
            500: "#5C4548",
            600: "#473436",
            700: "#382A2C",
            800: "#2B1E20",
            900: "#1D1315",
          },
          // Ivory-pink ground (was neutral cream #FAF7F2)
          cream: {
            DEFAULT: "#FBF4F1",
            50:  "#FFFDFC",
            100: "#FEFAF8",
            200: "#FBF4F1",
            300: "#F5E8E2",
            400: "#EDD9CF",
          },
          // Gold (#C9A26A) — new: premium highlights, CTA shimmer, badges
          gold: {
            DEFAULT: "#C9A26A",
            50:  "#FBF7EF",
            100: "#F6EDDA",
            200: "#ECD9AF",
            300: "#DFC084",
            400: "#D2A96A",
            500: "#C9A26A",
            600: "#AD8752",
            700: "#8C6B3F",
            800: "#6B502F",
            900: "#4A3720",
          },
        },
        // shadcn/ui semantic tokens
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(184, 83, 107, 0.08)',
        'soft': '0 10px 40px -10px rgba(0,0,0,0.08)',
        'glow': '0 0 20px rgba(184, 83, 107, 0.3)',
        'rose-glow': '0 0 30px rgba(184, 83, 107, 0.25)',
        'warm-glow': '0 0 30px rgba(246, 214, 219, 0.3)',
        'dark-lg': '0 20px 60px -15px rgba(43, 30, 32, 0.3)',
        'cream': '0 4px 20px rgba(251, 244, 241, 0.5)',
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in-up": {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in-scale": {
          "0%": { opacity: "0", transform: "scale(0.95)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        "float-slow": {
          "0%, 100%": { transform: "translateY(0) rotate(0deg)" },
          "25%": { transform: "translateY(-12px) rotate(1.5deg)" },
          "75%": { transform: "translateY(6px) rotate(-1deg)" },
        },
        "shimmer": {
          "0%": { backgroundPosition: "0% center" },
          "100%": { backgroundPosition: "200% center" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "0.5" },
          "50%": { opacity: "1" },
        },
        "spin-slow": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        "wiggle": {
          "0%, 100%": { transform: "rotate(0deg)" },
          "25%": { transform: "rotate(-3deg)" },
          "75%": { transform: "rotate(3deg)" },
        },
        "scale-pulse": {
          "0%, 100%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.05)" },
        },
        "slide-in-right": {
          "0%": { opacity: "0", transform: "translateX(40px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        "slide-in-left": {
          "0%": { opacity: "0", transform: "translateX(-40px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        "ken-burns": {
          "0%": { transform: "scale(1) translate(0, 0)" },
          "100%": { transform: "scale(1.1) translate(-10px, -5px)" },
        },
        "count-up": {
          "from": { opacity: "0" },
          "to": { opacity: "1" },
        },
        "gradient-xy": {
          "0%, 100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
        "morph": {
          "0%, 100%": { borderRadius: "60% 40% 30% 70%/60% 30% 70% 40%" },
          "50%": { borderRadius: "30% 60% 70% 40%/50% 60% 30% 60%" },
        },
        "glow-pulse": {
          "0%, 100%": { boxShadow: "0 0 20px rgba(184, 83, 107, 0.3)" },
          "50%": { boxShadow: "0 0 40px rgba(184, 83, 107, 0.6)" },
        },
        // Hero visual — pure-CSS replacements for what used to be
        // Framer-Motion-driven infinite loops (see HeroSearch.tsx). Each
        // animates `transform`/`opacity` only (compositor-only properties,
        // no layout/paint), and runs off the main thread, so it stays
        // smooth even while React/Framer Motion is busy elsewhere.
        "hero-card-float": {
          "0%, 100%": { transform: "translate3d(0, 0, 0)" },
          "50%": { transform: "translate3d(0, -10px, 0)" },
        },
        "hero-chip-float": {
          "0%, 100%": { transform: "translate3d(0, 0, 0)" },
          "50%": { transform: "translate3d(0, -10px, 0)" },
        },
        "hero-sparkle-float": {
          "0%, 100%": { transform: "translate3d(0, 0, 0)", opacity: "0.25" },
          "50%": { transform: "translate3d(8px, -14px, 0)", opacity: "0.9" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in-up": "fade-in-up 0.6s ease-out forwards",
        "fade-in-scale": "fade-in-scale 0.5s ease-out forwards",
        "float-slow": "float-slow 6s ease-in-out infinite",
        "shimmer": "shimmer 3s linear infinite",
        "pulse-soft": "pulse-soft 3s ease-in-out infinite",
        "spin-slow": "spin-slow 20s linear infinite",
        "wiggle": "wiggle 1s ease-in-out infinite",
        "scale-pulse": "scale-pulse 2s ease-in-out infinite",
        "slide-in-right": "slide-in-right 0.6s ease-out forwards",
        "slide-in-left": "slide-in-left 0.6s ease-out forwards",
        "ken-burns": "ken-burns 20s ease-out forwards",
        "gradient-xy": "gradient-xy 4s ease infinite",
        "morph": "morph 8s ease-in-out infinite",
        "glow-pulse": "glow-pulse 2s ease-in-out infinite",
        "hero-card-float": "hero-card-float 6s ease-in-out infinite",
        "hero-chip-float": "hero-chip-float 4s ease-in-out infinite",
        "hero-sparkle-float": "hero-sparkle-float var(--sparkle-duration, 5s) ease-in-out infinite",
      },
    },
  },
  plugins: [animate],
};

export default config;
