/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        gamepad: {
          bg: '#0B0D11',
          surface: '#14171F',
          border: '#252A36',
          accent: '#38BDF8',
          accentHover: '#7DD3FC',
          indigo: '#6366F1',
          danger: '#F43F5E',
          success: '#22C55E',
          warning: '#F59E0B',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
