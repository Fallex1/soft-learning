import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F2F4F3",
        panel: "#FFFFFF",
        ink: "#1B2A41",
        "ink-soft": "#4B5A6E",
        teal: {
          DEFAULT: "#3D6B63",
          dark: "#2C4E48",
        },
        amber: "#C9973E",
        coral: "#B8493D",
        line: "#D8DCDA",
      },
      fontFamily: {
        serif: ["'Source Serif 4'", "Georgia", "serif"],
        sans: ["'IBM Plex Sans'", "system-ui", "sans-serif"],
      },
      borderRadius: {
        sm: "3px",
        DEFAULT: "4px",
        md: "6px",
        lg: "8px",
      },
    },
  },
  plugins: [],
} satisfies Config;
