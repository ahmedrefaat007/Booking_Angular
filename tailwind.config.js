/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{html,ts}"],
  theme: {
    extend: {
      colors: {
        primary: "#0f766e",
        secondary: "#0891b2",
        success: "#16a34a",
        danger: "#dc2626"
      }
    }
  },
  plugins: []
}

