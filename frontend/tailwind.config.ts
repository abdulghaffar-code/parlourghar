import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Rose Gold (#B76E79) — primary accent
        brand: {
          purple: {
            DEFAULT: "#B76E79",
            50:  "#FDF2F4",
            100: "#FCE7EA",
            200: "#F9D0D6",
            300: "#F4A9B4",
            400: "#E88292",
            500: "#B76E79",
            600: "#A05A65",
            700: "#8A4751",
            800: "#73353E",
            900: "#5D242C",
          },
          // Warm Beige/Champagne (#F4E1D2) — secondary
          magenta: {
            DEFAULT: "#F4E1D2",
            50:  "#FEFBF8",
            100: "#FDF7F1",
            200: "#FAF0E6",
            300: "#F4E1D2",
            400: "#E8C9B2",
            500: "#E88292",
            600: "#C08A68",
            700: "#A87050",
            800: "#8C6743",
            900: "#6E4F32",
          },
          // Dark Charcoal (#2C2C2C)
          dark: {
            DEFAULT: "#2C2C2C",
            50:  "#F2F2F2",
            100: "#E6E6E6",
            200: "#CCCCCC",
            300: "#B3B3B3",
            400: "#808080",
            500: "#666666",
            600: "#4D4D4D",
            700: "#333333",
            800: "#2C2C2C",
            900: "#1A1A1A",
          },
          // Cream (#FAF7F2)
          cream: {
            DEFAULT: "#FAF7F2",
            50:  "#FEFDFB",
            100: "#FCFAF6",
            200: "#FAF7F2",
            300: "#F5EFE5",
            400: "#EDE3D3",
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
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(183, 110, 121, 0.08)',
        'soft': '0 10px 40px -10px rgba(0,0,0,0.08)',
        'glow': '0 0 20px rgba(183, 110, 121, 0.3)',
        'rose-glow': '0 0 30px rgba(183, 110, 121, 0.25)',
        'warm-glow': '0 0 30px rgba(244, 225, 210, 0.3)',
        'dark-lg': '0 20px 60px -15px rgba(44, 44, 44, 0.3)',
        'cream': '0 4px 20px rgba(250, 247, 242, 0.5)',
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
          "0%, 100%": { boxShadow: "0 0 20px rgba(183, 110, 121, 0.3)" },
          "50%": { boxShadow: "0 0 40px rgba(183, 110, 121, 0.6)" },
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
      },
    },
  },
  plugins: [animate],
};

export default config;
