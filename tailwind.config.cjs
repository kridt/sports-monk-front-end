/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0B1220",
        surface: "#0E1626",
        line: "#223045",
        text: "#E6ECF1",
        subtext: "#9FB0C2",
        accent: "#11B5E4",
        accent2: "#7AE7C7",
      },
      boxShadow: {
        soft: "0 6px 20px rgba(0,0,0,.25)",
        ring: "0 0 0 1px rgba(17,181,228,.25), 0 4px 18px rgba(17,181,228,.12)",
      },
    },
  },
  plugins: [],
};
