import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "1.35" }],
        "display-sm": ["1.5rem", { lineHeight: "1.15", letterSpacing: "-0.025em" }],
        "display-md": ["1.8125rem", { lineHeight: "1.15", letterSpacing: "-0.025em" }],
        "display-lg": ["2.625rem", { lineHeight: "1.15", letterSpacing: "-0.025em" }],
        "display-xl": ["3rem", { lineHeight: "1.15", letterSpacing: "-0.025em" }],
      },
      lineHeight: {
        display: "1.15",
      },
      colors: {
        /* Backgrounds & Surfaces */
        paper: "rgb(var(--rgb-paper) / <alpha-value>)",
        studio: "rgb(var(--rgb-studio) / <alpha-value>)",
        "paper-2": "rgb(var(--rgb-paper-2) / <alpha-value>)",
        "paper-3": "rgb(var(--rgb-paper-3) / <alpha-value>)",
        plate: "rgb(var(--rgb-plate) / <alpha-value>)",
        scrim: "rgb(var(--rgb-scrim) / <alpha-value>)",
        /* Text Hierarchy */
        ink: "rgb(var(--rgb-ink) / <alpha-value>)",
        "ink-2": "rgb(var(--rgb-ink-2) / <alpha-value>)",
        muted: "rgb(var(--rgb-muted) / <alpha-value>)",
        /* Borders */
        rule: "rgb(var(--rgb-rule) / <alpha-value>)",
        "control-border": "rgb(var(--rgb-control-border) / <alpha-value>)",
        /* Primary Accent */
        rust: "rgb(var(--rgb-accent) / <alpha-value>)",
        "rust-soft": "rgb(var(--rgb-accent-soft) / <alpha-value>)",
        "rust-ink": "rgb(var(--rgb-accent-ink) / <alpha-value>)",
        /* Semantic Status (Warm Mineral Tuned) */
        success: "rgb(var(--rgb-success) / <alpha-value>)",
        "success-soft": "rgb(var(--rgb-success-soft) / <alpha-value>)",
        "success-border": "rgb(var(--rgb-success-border) / <alpha-value>)",
        warning: "rgb(var(--rgb-warning) / <alpha-value>)",
        "warning-soft": "rgb(var(--rgb-warning-soft) / <alpha-value>)",
        "warning-border": "rgb(var(--rgb-warning-border) / <alpha-value>)",
        danger: "rgb(var(--rgb-danger) / <alpha-value>)",
        "danger-soft": "rgb(var(--rgb-danger-soft) / <alpha-value>)",
        "danger-border": "rgb(var(--rgb-danger-border) / <alpha-value>)",
      },
      boxShadow: {
        card: "var(--shadow-card)",
        "card-hover": "var(--shadow-card-hover)",
        elevated: "var(--shadow-elevated)",
        focal: "var(--shadow-focal)",
        "side-card": "var(--shadow-side-card)",
        rail: "var(--shadow-rail)",
        cta: "var(--shadow-cta)",
        btt: "var(--shadow-btt)",
        "btt-hover": "var(--shadow-btt-hover)",
        "tile-hover": "var(--shadow-tile-hover)",
        popover: "var(--shadow-popover)",
        modal: "var(--shadow-modal)",
      },
    },
  },
  plugins: [],
};
export default config;
