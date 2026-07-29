/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        brand: {
          50: "#fff7ed",
          100: "#ffedd5",
          200: "#fed7aa",
          300: "#fdba74",
          400: "#fb923c",
          500: "#f97316",
          600: "#ea580c",
          700: "#c2410c",
          800: "#9a3412",
          900: "#7c2d12",
        },
        sand: {
          50: "#fdfbf7",
          100: "#f8f2e9",
          200: "#eee2d0",
          300: "#ddccb0",
          400: "#b8a488",
          500: "#948163",
          600: "#73624a",
          700: "#584a38",
          800: "#3d3327",
          900: "#241e17",
        },
        success: { 50: "#f1f6ea", 100: "#e0ecd0", 600: "#5f7a3d", 700: "#4c6231", 800: "#3a4b26" },
        warning: { 50: "#fdf3e0", 100: "#fae3b8", 600: "#b9770e", 700: "#9c6209", 800: "#7a4d08" },
        danger: { 50: "#fdf1ed", 100: "#f9ddd0", 600: "#c1502e", 700: "#a13f22", 800: "#7c311a" },
      },
      borderRadius: {
        card: "22px",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(36,30,23,0.06), 0 2px 8px rgba(36,30,23,0.06)",
        card: "0 2px 6px rgba(36,30,23,0.05), 0 8px 24px rgba(36,30,23,0.08)",
        lifted: "0 12px 32px rgba(36,30,23,0.16)",
      },
      minHeight: {
        tap: "48px",
      },
      minWidth: {
        tap: "48px",
      },
    },
  },
  plugins: [],
};
