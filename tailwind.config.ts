import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class", '[data-theme="dark"]'],
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/services/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "rgb(var(--bg-canvas-rgb) / <alpha-value>)",
        page: "rgb(var(--bg-page-rgb) / <alpha-value>)",
        card: "rgb(var(--bg-card-rgb) / <alpha-value>)",
        elevated: "rgb(var(--bg-elevated-rgb) / <alpha-value>)",
        sunken: "rgb(var(--bg-sunken-rgb) / <alpha-value>)",
        primary: {
          DEFAULT: "rgb(var(--brand-primary-rgb) / <alpha-value>)",
          hover: "var(--brand-primary-hover)",
          soft: "var(--brand-primary-soft)",
        },
        accent: {
          DEFAULT: "rgb(var(--brand-accent-rgb) / <alpha-value>)",
          hover: "var(--brand-accent-hover)",
          soft: "var(--brand-accent-soft)",
          text: "var(--brand-accent-text)",
        },
        ink: {
          primary: "rgb(var(--text-primary-rgb) / <alpha-value>)",
          secondary: "var(--text-secondary)",
          muted: "var(--text-muted)",
          inverse: "var(--text-inverse)",
        },
        line: {
          subtle: "var(--border-subtle)",
          DEFAULT: "var(--border-default)",
          strong: "var(--border-strong)",
          focus: "var(--border-focus)",
        },
        positive: {
          DEFAULT: "var(--positive)",
          bg: "var(--positive-bg)",
          border: "var(--positive-border)",
        },
        info: {
          DEFAULT: "var(--info)",
          bg: "var(--info-bg)",
          border: "var(--info-border)",
        },
        warning: {
          DEFAULT: "var(--warning)",
          bg: "var(--warning-bg)",
          border: "var(--warning-border)",
        },
        danger: {
          DEFAULT: "var(--error)",
          bg: "var(--error-bg)",
          border: "var(--error-border)",
        },
      },
      fontFamily: {
        editorial: ["var(--font-lora)", "Georgia", "Times New Roman", "serif"],
        display: [
          "var(--font-jakarta)",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "sans-serif",
        ],
        body: [
          "var(--font-inter)",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "var(--shadow-card)",
        "card-hover": "var(--shadow-card-hover)",
        search: "var(--shadow-search)",
        popover: "var(--shadow-popover)",
        modal: "var(--shadow-modal)",
        pin: "var(--shadow-pin)",
        "pin-active": "var(--shadow-pin-active)",
      },
    },
  },
  plugins: [],
};

export default config;
