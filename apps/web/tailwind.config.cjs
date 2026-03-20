/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Outfit", "sans-serif"]
      },
      colors: {
        primary: "#01A653",
        "primary-dark": "#028d46"
      },
      screens: {
        xs: "300px",
        ms: "500px",
        sm: "540px",
        md: "768px",
        lg: "1024px",
        xl: "1280px",
        "2xl": "1536px"
      }
    }
  },
  plugins: [require("tailwindcss-animate"), require("@tailwindcss/container-queries")]
};
