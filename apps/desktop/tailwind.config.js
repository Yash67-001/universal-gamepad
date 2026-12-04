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
          bg: '#121417',
          surface: '#1A1D21',
          card: '#1E2227',
          border: '#3A3F45',
          accent: '#9AA8B6',
          accentGlow: 'rgba(154, 168, 182, 0.14)',
          sakura: '#D4A5A5',
          text: '#E6E2DC',
          muted: '#8E949C',
          danger: '#E07A82',
          success: '#8DB596',
          warning: '#D4B483',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Cormorant Garamond"', '"Palatino Linotype"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      }
    },
  },
  plugins: [],
}
