import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: "#059669",
          "primary-hover": "#047857",
          "primary-light": "#ECFDF5",
          accent: "#0D9488",
          "accent-light": "#F0FDFA",
          navy: "#0F172A",
          "navy-card": "#1E293B",
          "navy-light": "#334155",
        },
        scope: {
          one: "#059669",
          two: "#0284C7",
          tree: "#16A34A",
          warn: "#D97706",
          danger: "#E11D48",
        },
      },
      fontFamily: {
        sans: ["var(--font-roboto)", "system-ui", "sans-serif"],
      },
      fontSize: {
        "display-hero": [
          "clamp(1.75rem, 3.2vw + 1rem, 2.75rem)",
          { lineHeight: "1.34", fontWeight: "900" },
        ],
        "heading-section": [
          "clamp(1.5rem, 2.2vw + 0.85rem, 2rem)",
          { lineHeight: "1.34", fontWeight: "900" },
        ],
        "heading-card": [
          "clamp(1.1875rem, 1.2vw + 0.9rem, 1.375rem)",
          { lineHeight: "1.38", fontWeight: "700" },
        ],
        "title-card": ["1.0625rem", { lineHeight: "1.45", fontWeight: "700" }],
        "body-lead": ["1.125rem", { lineHeight: "1.68" }],
        "body-std": ["1rem", { lineHeight: "1.75" }],
        "body-sub": ["0.875rem", { lineHeight: "1.65" }],
        "caption-pill": ["0.8125rem", { lineHeight: "1.4" }],
        "caption-min": ["0.75rem", { lineHeight: "1.4" }],
      },
    },
  },
  plugins: [],
};

export default config;
