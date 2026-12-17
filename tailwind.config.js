/**
 * Tailwind CSS configuration for the Baby-Menil application.
 * Uses the Warm Graphite tabletop palette with Instrument Sans and IBM Plex Mono typography.
 *
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      colors: {
        graphite: {
          deep: '#12110f',
          page: '#161513',
          card: '#1c1a18',
          raised: '#262421',
        },
        ink: {
          primary: '#efe9de',
          secondary: '#aaa398',
          muted: '#8a847a',
        },
        felt: {
          DEFAULT: '#4cc38a',
          dark: '#399e6e',
        },
        terracotta: {
          DEFAULT: '#e05a4f',
        },
        brass: {
          DEFAULT: '#d4a24c',
        },
      },
      transitionTimingFunction: {
        craft: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      animation: {
        enter: 'enterFadeUp 320ms cubic-bezier(0.22, 1, 0.36, 1) both',
      },
      keyframes: {
        enterFadeUp: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}
