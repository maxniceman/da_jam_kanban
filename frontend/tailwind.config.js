/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        // Distinctive but restrained pairing (loaded in index.html).
        display: ['"Outfit"', "system-ui", "sans-serif"],
        sans: ['"IBM Plex Sans"', "system-ui", "sans-serif"],
      },
      colors: {
        // Warm-tinted dark slate with an amber accent.
        slate: {
          950: "#0d0f14",
        },
        accent: {
          DEFAULT: "#f59e0b",
          soft: "#fbbf24",
        },
      },
    },
  },
  plugins: [],
};
