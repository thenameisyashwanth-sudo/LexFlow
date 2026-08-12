/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      colors: {
        legal: {
          50: '#f4f6fb',
          100: '#e6ebf5',
          200: '#c8d4ea',
          300: '#9bb1db',
          400: '#6888c8',
          500: '#4666b2',
          600: '#344e95',
          700: '#2c3e7a',
          800: '#273565',
          900: '#232e54',
          950: '#0b0f19',
        },
        gold: {
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
        }
      }
    },
  },
  plugins: [],
}
