/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: {
          50: '#F5EFE6',   // Deeper warm cream background
          100: '#E8DFD1',  // Softer card background
          200: '#D6C7B2',  // Borders & Dividers
          800: '#5C5245',  // Secondary body text
          900: '#2E271F',  // Heading text
        },
        sage: {
          100: '#E2ECE9',
          500: '#5B7B6A',  // Calming sage green button/accent
          600: '#486355',
        },
        terracotta: {
          100: '#F3E5E1',
          500: '#B86B53',
        }
      },
    },
  },
  plugins: [],
}