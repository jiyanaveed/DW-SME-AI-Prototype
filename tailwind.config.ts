import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  /** Scan all source files so utilities are never dropped when classes live outside app/components */
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-geist-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        background: "var(--background)",
        foreground: "var(--foreground)",
        primary: {
          DEFAULT: "var(--primary)",
          foreground: "var(--primary-foreground)",
        },
        secondary: {
          DEFAULT: "var(--secondary)",
          foreground: "var(--secondary-foreground)",
        },
        destructive: {
          DEFAULT: "var(--destructive)",
          foreground: "var(--destructive-foreground)",
        },
        muted: {
          DEFAULT: "var(--muted)",
          foreground: "var(--muted-foreground)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          foreground: "var(--accent-foreground)",
        },
        popover: {
          DEFAULT: "var(--popover)",
          foreground: "var(--popover-foreground)",
        },
        card: {
          DEFAULT: "var(--card)",
          foreground: "var(--card-foreground)",
        },
        sidebar: {
          DEFAULT: "var(--sidebar)",
          foreground: "var(--sidebar-foreground)",
          primary: "var(--sidebar-primary)",
          "primary-foreground": "var(--sidebar-primary-foreground)",
          accent: "var(--sidebar-accent)",
          "accent-foreground": "var(--sidebar-accent-foreground)",
          border: "var(--sidebar-border)",
          ring: "var(--sidebar-ring)",
        },
        chart: {
          1: "var(--chart-1)",
          2: "var(--chart-2)",
          3: "var(--chart-3)",
          4: "var(--chart-4)",
          5: "var(--chart-5)",
        },
        deck: {
          gold: "var(--deck-gold)",
          cyan: "var(--deck-cyan)",
          glass: "var(--deck-glass)",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "deck-pulse": {
          "0%, 100%": { opacity: "0.55", transform: "scale(1)" },
          "50%": { opacity: "1", transform: "scale(1.08)" },
        },
        "deck-glow": {
          "0%, 100%": { opacity: "0.35" },
          "50%": { opacity: "0.55" },
        },
        "orb-breathe": {
          "0%, 100%": { opacity: "0.55", transform: "scale(1)" },
          "50%": { opacity: "0.95", transform: "scale(1.05)" },
        },
        "orb-alert": {
          "0%, 100%": { opacity: "0.55" },
          "50%": { opacity: "1" },
        },
        "ring-spin": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        "ring-spin-reverse": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(-360deg)" },
        },
        "orbit-drift": {
          "0%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-3px)" },
          "100%": { transform: "translateY(0)" },
        },
        "pulse-line": {
          "0%": { strokeDashoffset: "0" },
          "100%": { strokeDashoffset: "-36" },
        },
        "spotlight": {
          "0%": {
            opacity: "0",
            transform: "translate(-72%, -62%) scale(0.5)",
          },
          "100%": {
            opacity: "1",
            transform: "translate(-50%,-40%) scale(1)",
          },
        },
        /** Holographic tutor — idle only: small translate/scale/opacity, no filters (compositor-friendly). */
        "holo-tutor-float": {
          "0%, 100%": { transform: "translate3d(0, 0, 0)" },
          "50%": { transform: "translate3d(0, -2px, 0)" },
        },
        "holo-tutor-lumen": {
          "0%, 100%": { opacity: "0.82" },
          "50%": { opacity: "1" },
        },
        "holo-tutor-breathe": {
          "0%, 100%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.014)" },
        },
        "holo-tutor-scan-flicker": {
          "0%, 100%": { opacity: "0.08" },
          "50%": { opacity: "0.14" },
        },
        /** Living Knowledge Monolith — idle float on wrapper only (tilt ref applies rotate on child). */
        "monolith-float": {
          "0%, 100%": { transform: "translate3d(0, 0, 0)" },
          "50%": { transform: "translate3d(0, -3px, 0)" },
        },
        "monolith-sheen": {
          "0%, 100%": { opacity: "0.038" },
          "50%": { opacity: "0.078" },
        },
      },
      animation: {
        "deck-pulse": "deck-pulse 2.4s ease-in-out infinite",
        "deck-glow": "deck-glow 10s ease-in-out infinite",
        "orb-breathe": "orb-breathe 3.2s ease-in-out infinite",
        "orb-alert": "orb-alert 1.8s ease-in-out infinite",
        "ring-spin": "ring-spin 24s linear infinite",
        "ring-spin-reverse": "ring-spin-reverse 28s linear infinite",
        "orbit-drift": "orbit-drift 12s ease-in-out infinite",
        "pulse-line": "pulse-line 3.2s linear infinite",
        "spotlight": "spotlight 2s ease .75s 1 forwards",
        "holo-tutor-float": "holo-tutor-float 8s ease-in-out infinite",
        "holo-tutor-lumen": "holo-tutor-lumen 5.5s ease-in-out infinite",
        "holo-tutor-lumen-slow": "holo-tutor-lumen 6.8s ease-in-out infinite",
        "holo-tutor-breathe": "holo-tutor-breathe 6.2s ease-in-out infinite",
        "holo-tutor-scan-flicker": "holo-tutor-scan-flicker 7.5s ease-in-out infinite",
        "monolith-float": "monolith-float 11s ease-in-out infinite",
        "monolith-sheen": "monolith-sheen 14s ease-in-out infinite",
      },
    },
  },
  plugins: [],
} satisfies Config;
