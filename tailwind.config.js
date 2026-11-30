/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: {
          DEFAULT: '#EFE6DD',
          card: '#F7F1EB',
          recessed: '#E3D7CC',
        },
        tan: {
          border: '#D5C7BC',
          deep: '#BEA99A',
        },
        crimson: {
          DEFAULT: '#8C3B3B',
          hover: '#A64646',
          active: '#732E2E',
          dark: '#5E2424',
        },
        espresso: {
          DEFAULT: '#231919',
          hover: '#362828',
          muted: '#6E5A53',
        },
        parchment: '#FAF5F0',
        void: '#0A0A0A',
      },
      fontFamily: {
        gothic: ['"Cinzel"', 'Georgia', 'serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'Consolas', '"Courier New"', 'monospace'],
        pixel: ['"VT323"', '"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
