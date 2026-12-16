/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        terminal: {
          bg: '#0b0e14',
          panel: '#111622',
          card: '#161d2b',
          border: '#1f293d',
          hover: '#1c2436',
        },
      },
    },
  },
  plugins: [],
};
