/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F1F0EC",
        ink: "#1F2A24",
        surface: "#FFFFFF",
        border: "#DEDBD2",
        brand: {
          DEFAULT: "#2F3E77",
          light: "#4C5C9E",
        },
        progress: "#1F7A5C",
        warn: "#C97A2B",
        danger: "#B23A2E",
      },
      fontFamily: {
        display: ["'Space Grotesk'", "sans-serif"],
        body: ["'Inter'", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"],
      },
    },
  },
  plugins: [],
};
