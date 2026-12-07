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
          lime: "#5FB13A",
          accent: "#0D9488",
          "accent-light": "#F0FDFA",
          navy: "#0F172A",
          "navy-card": "#1E293B",
          "navy-light": "#334155",
        },
        scope: {
          one: "#059669",
          two: "#0284C7",
          three: "#FF2222",
          tree: "#16A34A",
          absorption: "#198754",
          warn: "#D97706",
          danger: "#E11D48",
        },
        admin: {
          green: "#5CB246",
          "green-dark": "#57B447",
          "green-accent": "#3B8A2A",
          "green-btn": "#1D8A58",
          topbar: "#EDEDED",
          bg: "#F7F7F7",
          border: "#E6E9ED",
          divider: "#D9DEE4",
          ink: "#73879C",
          info: "#5BC0DE",
          primary: "#337AB7",
          "primary-hover": "#286090",
          danger: "#D9534F",
          "danger-hover": "#C9302C",
          pager: "#F0F0F0",
          "pager-active": "#DDDDDD",
          "login-bg": "#121726",
          "login-title": "#4DB3A5",
          "login-input": "#DDE3EC",
          "login-footer": "#1F2937",
          "footer-hover": "#4A5F78",
          "footer-icon": "#172D44",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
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
