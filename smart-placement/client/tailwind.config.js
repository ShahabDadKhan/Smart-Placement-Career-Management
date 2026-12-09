/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#1c241f',
        paper: '#f4f0e6',
        card: '#fffdf8',
        line: '#e4dccb',
        pine: '#1d6558',
        'pine-dark': '#123f36',
        clay: '#b55233',
        moss: '#5c6a45',
      },
      fontFamily: {
        sans: ['"Source Sans 3"', 'Segoe UI', 'sans-serif'],
        display: ['Fraunces', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
}
