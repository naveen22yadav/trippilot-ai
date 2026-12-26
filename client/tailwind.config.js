/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Primary editorial ink palette (charcoal/graphite — crisp, timeless, non-generic)
        navy: {
          50: '#F5F5F3',
          100: '#EAEAE6',
          200: '#D4D3CE',
          500: '#5C5B55',
          700: '#353531',
          800: '#232320',
          900: '#141413',
          950: '#0C0C0B',
        },
        // Restrained deep forest pine accent for actions & data highlights
        tealbrand: {
          50: '#F1F6F4',
          100: '#DFEAE5',
          200: '#C3D7CE',
          500: '#2C6B5B',
          600: '#1E4F42',
          700: '#173E34',
          800: '#123129',
        },
        // Warm architectural neutrals
        sand: {
          50: '#FAF9F7',
          100: '#F2F1ED',
          200: '#E3E1DC',
        },
        // Optional editorial terracotta for subtle warnings/accents
        terra: {
          50: '#FBF4F1',
          100: '#F4E3DC',
          600: '#A64B2F',
          700: '#8A3C24',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Newsreader"', 'Georgia', 'serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(20, 20, 19, 0.04)',
        card: '0 4px 16px rgba(20, 20, 19, 0.045)',
        elevated: '0 12px 32px rgba(20, 20, 19, 0.09)',
      },
      borderRadius: {
        '2xl': '0.875rem',
        '3xl': '1rem',
      },
    },
  },
  plugins: [],
};
