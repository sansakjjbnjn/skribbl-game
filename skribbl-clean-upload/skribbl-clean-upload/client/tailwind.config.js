/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        skribbl: {
          blue: '#1e40af',
          sky: '#38bdf8',
          bg: '#0f172a',
          card: '#1e293b',
          border: '#334155',
          chat: '#111827',
          yellow: '#facc15',
          green: '#22c55e',
          red: '#ef4444'
        }
      },
      keyframes: {
        pulseFast: {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.08)' },
        }
      },
      animation: {
        'pulse-fast': 'pulseFast 0.8s ease-in-out infinite',
      }
    },
  },
  plugins: [],
}
