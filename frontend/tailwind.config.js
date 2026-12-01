/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx}", "./public/index.html"],
  // Existing pages still use CSS modules + index.css reset,
  // so Tailwind preflight stays off to protect Home.jsx and incremental migration.
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        ivory: "#F7F5EF",
        cream: "#FAF8F4",
        sand: "#EFECE4",
        stone: "#E8E7E1",
        charcoal: {
          DEFAULT: "#252A2D",
          muted: "#5C6266",
          soft: "#7E858A",
        },
        oak: {
          DEFAULT: "#C7A77E",
          dark: "#A8875E",
          light: "#F5EFE6",
        },
        slatewarm: {
          DEFAULT: "#7896A8",
          dark: "#5A7D94",
          light: "#EEF3F6",
        },
        sage: {
          DEFAULT: "#9EADA0",
          dark: "#4F705B",
          light: "#EDF3EE",
        },
        terracotta: {
          DEFAULT: "#B85038",
          dark: "#943A26",
          light: "#FCEEEB",
        },
        ochre: {
          DEFAULT: "#C27A2C",
          dark: "#9A5C18",
          light: "#FDF4E7",
        },
        // Legacy aliases preserved for compatibility
        ink: {
          950: "#05070a",
          900: "#080a0e",
          800: "#0d1117",
          700: "#141a23",
          600: "#1c2430",
        },
        brand: {
          DEFAULT: "#C7A77E",
          soft: "rgba(199,167,126,0.16)",
        },
        accent: {
          DEFAULT: "#7896A8",
          soft: "rgba(120,150,168,0.16)",
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ['"Inter"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      boxShadow: {
        editorial: "0 1px 2px rgba(37,42,45,0.04), 0 14px 36px -14px rgba(37,42,45,0.09)",
        "editorial-lg": "0 4px 12px rgba(37,42,45,0.05), 0 24px 56px -16px rgba(37,42,45,0.14)",
        glow: "0 12px 32px -10px rgba(199,167,126,0.35)",
        "glow-accent": "0 12px 32px -10px rgba(120,150,168,0.35)",
      },
      keyframes: {
        aurora: {
          "0%, 100%": { transform: "translate3d(0,0,0) scale(1)" },
          "50%": { transform: "translate3d(4%, -6%, 0) scale(1.12)" },
        },
        marquee: {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(-50%)" },
        },
        shimmer: {
          from: { backgroundPosition: "200% 0" },
          to: { backgroundPosition: "-200% 0" },
        },
        "pulse-dot": {
          "0%, 100%": { opacity: 1, transform: "scale(1)" },
          "50%": { opacity: 0.45, transform: "scale(0.8)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        scan: {
          "0%": { top: "0%" },
          "100%": { top: "100%" },
        },
      },
      animation: {
        aurora: "aurora 14s ease-in-out infinite",
        "aurora-slow": "aurora 22s ease-in-out infinite reverse",
        marquee: "marquee 38s linear infinite",
        shimmer: "shimmer 3.5s linear infinite",
        "pulse-dot": "pulse-dot 1.6s ease-in-out infinite",
        float: "float 6s ease-in-out infinite",
        scan: "scan 3.2s linear infinite",
      },
    },
  },
  plugins: [],
};
