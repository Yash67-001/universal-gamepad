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
          card: '#191D28',
          border: '#242936',
          accent: '#38BDF8',
          accentGlow: 'rgba(56, 189, 248, 0.25)',
          purple: '#6366F1',
          danger: '#F43F5E',
          success: '#22C55E',
          warning: '#F59E0B',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      }
    },
  },
  plugins: [],
}
