import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: "#0f0f0f",
          2: "#161616",
          3: "#1e1e1e",
          4: "#252525",
        },
        accent: {
          DEFAULT: "#c8a96e",
          2: "#e8c98e",
        },
        text: {
          DEFAULT: "#f0ede8",
          2: "#9e9b96",
          3: "#5e5c58",
        },
        brand: {
          blue: "#4a9eff",
          green: "#4ecf8a",
          red: "#ff6b6b",
          orange: "#ffaa55",
          purple: "#a78bfa",
          pink: "#f472b6",
        },
      },
      fontFamily: {
        sans: ["DM Sans", "system-ui", "sans-serif"],
        serif: ["DM Serif Display", "Georgia", "serif"],
      },
      borderColor: {
        DEFAULT: "rgba(255,255,255,0.07)",
        2: "rgba(255,255,255,0.13)",
      },
    },
  },
  plugins: [],
};
export default config;
