/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Bhutan Animal Biosecurity Assessment System Design System Colors
        ink: '#0B1F1A',
        forest: '#10463A',
        'forest-2': '#1A6B58',
        saffron: '#C2410C',
        sage: '#E7EFE9',
        cream: '#FBFAF6',
      },
      fontFamily: {
        'sans': ['Manrope', 'system-ui', 'sans-serif'],
        'mono': ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
}
