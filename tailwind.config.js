/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Redesign tokens (see the design canvas): one ground, one violet accent.
        bg: '#0B0D12',
        side: '#0E1016',
        panel: '#12151C',
        raise: '#171A22',
        hover: '#151922',
        line: '#20242F',
        line2: '#1A1E27',
        ink: '#E7E9EE',
        soft: '#C5CAD6',
        mute: '#8B91A3',
        accent: { DEFAULT: '#6550E6', hi: '#8B7CF6', ink: '#B4A9FF', bg: '#1D1A36', hover: '#5843D8' },
        ok: { DEFAULT: '#4ADE9A', bg: '#0F2A1F' },
        warn: { DEFAULT: '#F5B544', bg: '#2D2210' },
        bad: { DEFAULT: '#F87171', bg: '#2E1416' },
        // Legacy palette, remapped so the older modals blend with the redesign.
        brand: {
          dark: '#0B0D12',
          surface: '#12151C',
          card: '#171A22',
          border: '#2A2F3C',
          purple: '#8B7CF6',
          violet: '#6550E6',
          magenta: '#8B5CF6',
          pink: '#F43F5E',
          cyan: '#06B6D4',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'glow-purple': 'none',
        'glow-magenta': 'none',
        'glow-combined': 'none',
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #6550E6 0%, #7C5CF0 100%)',
        'brand-gradient-hover': 'linear-gradient(135deg, #5843D8 0%, #6B4FE6 100%)',
        'glass-card': 'linear-gradient(180deg, #12151C 0%, #12151C 100%)',
      }
    },
  },
  plugins: [],
}
